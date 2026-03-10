const User = require('../models/User');
const generateAccessToken = require('../utils/generateAccessToken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

const OTP_VALIDITY_MINUTES = Number(process.env.RESET_OTP_VALIDITY_MINUTES || 10);
const OTP_PEPPER = process.env.RESET_OTP_PEPPER || 'varta-reset-otp';

function isPlaceholderValue(value) {
  if (!value) return true;
  const normalized = String(value).trim().toLowerCase();
  return (
    normalized === 'your-email@example.com' ||
    normalized === 'your-app-password' ||
    normalized.includes('<smtp-username>') ||
    normalized.includes('<smtp-password-or-app-password>')
  );
}

function generateOtp() {
  return String(crypto.randomInt(0, 1000000)).padStart(6, '0');
}

function hashOtp(otp) {
  return crypto.createHash('sha256').update(`${otp}.${OTP_PEPPER}`).digest('hex');
}

function createEmailTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass || isPlaceholderValue(user) || isPlaceholderValue(pass)) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
  });
}

async function sendResetOtpEmail({ email, otp }) {
  const transporter = createEmailTransporter();

  if (!transporter) {
    console.log(`[DEV] Password reset OTP for ${email}: ${otp}`);
    return;
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: email,
    subject: 'Your Varta password reset OTP',
    text: `Your OTP is ${otp}. It will expire in ${OTP_VALIDITY_MINUTES} minutes.`,
  });
}

function sanitizeUser(userDoc) {
  return {
    id: userDoc._id,
    fullName: userDoc.fullName,
    email: userDoc.email,
    createdAt: userDoc.createdAt,
  };
}

async function signup(req, res) {
  try {
    const { fullName, email, password } = req.body;

    if (!fullName || !email || !password) {
      res.status(400).json({ message: 'fullName, email, and password are required.' });
      return;
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      res.status(409).json({ message: 'User already exists with this email.' });
      return;
    }

    const user = await User.create({ fullName, email, password });

    const accessToken = generateAccessToken({ userId: user._id });

    res.status(201).json({
      message: 'Signup successful.',
      accessToken,
      user: sanitizeUser(user),
    });
  } catch (error) {
    console.debug("error:",error)
    res.status(500).json({ message: 'Failed to signup user.' });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ message: 'email and password are required.' });
      return;
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user) {
      res.status(401).json({ message: 'Invalid email or password.' });
      return;
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      res.status(401).json({ message: 'Invalid email or password.' });
      return;
    }

    const accessToken = generateAccessToken({ userId: user._id });

    res.status(200).json({
      message: 'Login successful.',
      accessToken,
      user: sanitizeUser(user),
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to login user.' });
  }
}

async function me(req, res) {
  res.status(200).json({ user: req.user });
}

async function logout(req, res) {
  res.status(200).json({ message: 'Logout successful.' });
}

async function forgotPassword(req, res) {
  try {
    const { email } = req.body;

    if (!email) {
      res.status(400).json({ message: 'email is required.' });
      return;
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select(
      '+resetPasswordOtpHash +resetPasswordOtpExpiresAt',
    );

    if (!user) {
      // Avoid user-enumeration by returning a generic response.
      res.status(200).json({ message: 'If this email exists, an OTP has been sent.' });
      return;
    }

    const otp = generateOtp();
    user.resetPasswordOtpHash = hashOtp(otp);
    user.resetPasswordOtpExpiresAt = new Date(Date.now() + OTP_VALIDITY_MINUTES * 60 * 1000);
    await user.save();

    try {
      await sendResetOtpEmail({ email: user.email, otp });
    } catch (mailError) {
      if (process.env.NODE_ENV === 'production') {
        throw mailError;
      }
      console.warn('OTP email send failed in non-production. Falling back to console OTP.', mailError.message);
      console.log(`[DEV] Password reset OTP for ${user.email}: ${otp}`);
    }

    const response = { message: 'If this email exists, an OTP has been sent.' };
    if (process.env.NODE_ENV !== 'production') {
      response.devOtp = otp;
    }

    res.status(200).json(response);
  } catch (error) {
    console.error('forgotPassword error:', error);
    res.status(500).json({ message: 'Failed to process forgot password request.' });
  }
}

async function resetPasswordWithOtp(req, res) {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      res.status(400).json({ message: 'email, otp, and newPassword are required.' });
      return;
    }

    if (String(newPassword).length < 6) {
      res.status(400).json({ message: 'Password must be at least 6 characters.' });
      return;
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select(
      '+password +resetPasswordOtpHash +resetPasswordOtpExpiresAt',
    );

    if (!user || !user.resetPasswordOtpHash || !user.resetPasswordOtpExpiresAt) {
      res.status(400).json({ message: 'Invalid OTP or OTP expired.' });
      return;
    }

    if (user.resetPasswordOtpExpiresAt.getTime() < Date.now()) {
      user.resetPasswordOtpHash = null;
      user.resetPasswordOtpExpiresAt = null;
      await user.save();
      res.status(400).json({ message: 'OTP expired. Please request a new one.' });
      return;
    }

    const incomingOtpHash = hashOtp(String(otp).trim());
    if (incomingOtpHash !== user.resetPasswordOtpHash) {
      res.status(400).json({ message: 'Invalid OTP or OTP expired.' });
      return;
    }

    user.password = String(newPassword);
    user.resetPasswordOtpHash = null;
    user.resetPasswordOtpExpiresAt = null;
    await user.save();

    res.status(200).json({ message: 'Password updated successfully.' });
  } catch (error) {
    console.error('resetPasswordWithOtp error:', error);
    res.status(500).json({ message: 'Failed to reset password.' });
  }
}

module.exports = {
  signup,
  login,
  me,
  logout,
  forgotPassword,
  resetPasswordWithOtp,
};
