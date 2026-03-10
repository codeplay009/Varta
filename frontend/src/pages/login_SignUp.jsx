import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'

function InputField({ id, label, type = 'text', placeholder, isDarkTheme, value, onChange, required = true }) {
  return (
    <label htmlFor={id} className="block space-y-2">
      <span className={`text-sm font-medium ${isDarkTheme ? 'text-slate-200' : 'text-slate-700'}`}>
        {label}
      </span>
      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        required={required}
        placeholder={placeholder}
        className={`w-full rounded-2xl border px-4 py-3 text-sm outline-none transition ${
          isDarkTheme
            ? 'border-slate-600 bg-slate-700/80 text-white placeholder:text-slate-400 focus:border-emerald-400'
            : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:border-amber-400'
        }`}
      />
    </label>
  )
}

function FeatureChip({ children, isDarkTheme }) {
  return (
    <span
      className={`rounded-full border px-3 py-1 text-xs font-medium ${
        isDarkTheme
          ? 'border-slate-500 bg-slate-700/70 text-slate-200'
          : 'border-amber-200 bg-amber-100 text-slate-700'
      }`}
    >
      {children}
    </span>
  )
}

export default function LoginSignUp({ isDarkTheme = true }) {
  const { login, signup, requestPasswordResetOtp, resetPasswordWithOtp } = useAuth()
  const [activeTab, setActiveTab] = useState('login')
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [authError, setAuthError] = useState('')
  const [isForgotPasswordFlow, setIsForgotPasswordFlow] = useState(false)
  const [forgotStep, setForgotStep] = useState('request')
  const [forgotData, setForgotData] = useState({
    email: '',
    otp: '',
    newPassword: '',
    confirmNewPassword: '',
  })
  const [forgotError, setForgotError] = useState('')
  const [forgotInfo, setForgotInfo] = useState('')
  const [isForgotSubmitting, setIsForgotSubmitting] = useState(false)
  const isLogin = activeTab === 'login'

  const handleFieldChange = (event) => {
    const { id, value } = event.target
    setFormData((current) => ({ ...current, [id]: value }))
  }

  const handleForgotFieldChange = (event) => {
    const { id, value } = event.target
    setForgotData((current) => ({ ...current, [id]: value }))
  }

  const openForgotPasswordFlow = () => {
    setIsForgotPasswordFlow(true)
    setForgotStep('request')
    setForgotError('')
    setForgotInfo('')
    setForgotData((current) => ({
      ...current,
      email: formData.email || current.email,
      otp: '',
      newPassword: '',
      confirmNewPassword: '',
    }))
  }

  const closeForgotPasswordFlow = () => {
    setIsForgotPasswordFlow(false)
    setForgotStep('request')
    setForgotError('')
    setForgotInfo('')
    setForgotData({
      email: '',
      otp: '',
      newPassword: '',
      confirmNewPassword: '',
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setAuthError('')

    if (!isLogin && formData.password !== formData.confirmPassword) {
      setAuthError('Passwords do not match.')
      return
    }

    try {
      setIsSubmitting(true)

      if (isLogin) {
        await login({
          email: formData.email.trim(),
          password: formData.password,
        })
      } else {
        await signup({
          fullName: formData.fullName.trim(),
          email: formData.email.trim(),
          password: formData.password,
        })
      }
    } catch (error) {
      setAuthError(error?.response?.data?.message || error.message || 'Authentication failed.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRequestOtp = async (event) => {
    event.preventDefault()
    setForgotError('')
    setForgotInfo('')

    if (!forgotData.email.trim()) {
      setForgotError('Please enter your email address.')
      return
    }

    try {
      setIsForgotSubmitting(true)
      const response = await requestPasswordResetOtp({ email: forgotData.email.trim() })
      setForgotStep('reset')
      setForgotInfo(
        response?.devOtp
          ? `OTP sent. Development OTP: ${response.devOtp}`
          : 'OTP sent to your email if the account exists.',
      )
    } catch (error) {
      setForgotError(error?.response?.data?.message || error.message || 'Failed to send OTP.')
    } finally {
      setIsForgotSubmitting(false)
    }
  }

  const handleResetPassword = async (event) => {
    event.preventDefault()
    setForgotError('')
    setForgotInfo('')

    if (!forgotData.otp.trim()) {
      setForgotError('Please enter the OTP sent to your email.')
      return
    }

    if (forgotData.newPassword !== forgotData.confirmNewPassword) {
      setForgotError('New passwords do not match.')
      return
    }

    try {
      setIsForgotSubmitting(true)
      await resetPasswordWithOtp({
        email: forgotData.email.trim(),
        otp: forgotData.otp.trim(),
        newPassword: forgotData.newPassword,
      })
      setForgotInfo('Password updated. Click "Back to sign in" and use your new password.')
      setActiveTab('login')
      setFormData((current) => ({
        ...current,
        email: forgotData.email.trim(),
        password: '',
      }))
      setForgotData((current) => ({
        ...current,
        otp: '',
        newPassword: '',
        confirmNewPassword: '',
      }))
    } catch (error) {
      setForgotError(error?.response?.data?.message || error.message || 'Failed to update password.')
    } finally {
      setIsForgotSubmitting(false)
    }
  }

  return (
    <section className="flex min-h-screen items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
      <div
        className={`grid w-full max-w-6xl overflow-hidden rounded-4xl border shadow-2xl transition-colors duration-300 lg:grid-cols-[1.1fr_0.9fr] ${
          isDarkTheme
            ? 'border-slate-700 bg-slate-800/95 text-white'
            : 'border-white/70 bg-white/85 text-slate-900'
        }`}
      >
        <div
          className={`relative flex flex-col justify-between p-8 sm:p-10 lg:p-12 ${
            isDarkTheme
              ? 'bg-linear-to-br from-slate-900 via-slate-800 to-emerald-950'
              : 'bg-linear-to-br from-amber-100 via-white to-emerald-100'
          }`}
        >
          <div className="space-y-5">
            <div
              className={`inline-flex w-fit items-center rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] ${
                isDarkTheme
                  ? 'border-slate-500 bg-slate-800/70 text-emerald-300'
                  : 'border-amber-200 bg-white/70 text-emerald-700'
              }`}
            >
              Varta Chat
            </div>
            <div className="space-y-4">
              <h1 className="max-w-xl text-4xl font-semibold leading-tight sm:text-5xl">
                Chat with your team in real time, without losing context.
              </h1>
              <p className={`max-w-lg text-sm leading-7 sm:text-base ${isDarkTheme ? 'text-slate-300' : 'text-slate-600'}`}>
                Varta keeps direct messages, group channels, and quick replies in one flow so updates stay clear and
                decisions happen faster.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <FeatureChip isDarkTheme={isDarkTheme}>Instant messaging</FeatureChip>
              <FeatureChip isDarkTheme={isDarkTheme}>Team channels</FeatureChip>
              <FeatureChip isDarkTheme={isDarkTheme}>Smart search</FeatureChip>
            </div>
          </div>

          <div
            className={`mt-10 rounded-[28px] border p-6 backdrop-blur-sm ${
              isDarkTheme ? 'border-slate-600 bg-slate-900/40' : 'border-white/80 bg-white/70'
            }`}
          >
            <p className={`text-sm ${isDarkTheme ? 'text-slate-300' : 'text-slate-600'}`}>Why teams choose Varta</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-2xl font-semibold">&lt; 1s</p>
                <p className={`mt-1 text-xs ${isDarkTheme ? 'text-slate-400' : 'text-slate-500'}`}>Typical reply lag</p>
              </div>
              <div>
                <p className="text-2xl font-semibold">12+</p>
                <p className={`mt-1 text-xs ${isDarkTheme ? 'text-slate-400' : 'text-slate-500'}`}>Channel categories</p>
              </div>
              <div>
                <p className="text-2xl font-semibold">99.9%</p>
                <p className={`mt-1 text-xs ${isDarkTheme ? 'text-slate-400' : 'text-slate-500'}`}>Message delivery</p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8 lg:p-10">
          <div className="mx-auto flex h-full w-full max-w-md flex-col justify-center">
            <div className="mb-8 flex items-center justify-between">
              <div>
                <p className={`text-sm ${isDarkTheme ? 'text-slate-400' : 'text-slate-500'}`}>Welcome back</p>
                <h2 className="mt-1 text-3xl font-semibold">
                  {isForgotPasswordFlow ? 'Reset password' : isLogin ? 'Sign in' : 'Create account'}
                </h2>
              </div>
              {!isForgotPasswordFlow && (
                <div
                  className={`rounded-full p-1 ${
                    isDarkTheme ? 'bg-slate-700/90 ring-1 ring-slate-600' : 'bg-slate-100 ring-1 ring-slate-200'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveTab('login')}
                    className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                      isLogin
                        ? 'bg-emerald-500 text-white shadow-sm'
                        : isDarkTheme
                          ? 'text-slate-300 hover:text-white'
                          : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('signup')}
                    className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                      !isLogin
                        ? isDarkTheme
                          ? 'bg-amber-300 text-slate-900 shadow-sm'
                          : 'bg-amber-200 text-slate-900 shadow-sm'
                        : isDarkTheme
                          ? 'text-slate-300 hover:text-white'
                          : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Sign Up
                  </button>
                </div>
              )}
            </div>

            {isForgotPasswordFlow ? (
              <form className="space-y-5" onSubmit={forgotStep === 'request' ? handleRequestOtp : handleResetPassword}>
                <InputField
                  id="email"
                  type="email"
                  label="Email address"
                  placeholder="name@company.com"
                  isDarkTheme={isDarkTheme}
                  value={forgotData.email}
                  onChange={handleForgotFieldChange}
                />

                {forgotStep === 'reset' && (
                  <>
                    <InputField
                      id="otp"
                      label="OTP code"
                      placeholder="Enter 6-digit OTP"
                      isDarkTheme={isDarkTheme}
                      value={forgotData.otp}
                      onChange={handleForgotFieldChange}
                    />
                    <InputField
                      id="newPassword"
                      type="password"
                      label="New password"
                      placeholder="Create your new password"
                      isDarkTheme={isDarkTheme}
                      value={forgotData.newPassword}
                      onChange={handleForgotFieldChange}
                    />
                    <InputField
                      id="confirmNewPassword"
                      type="password"
                      label="Confirm new password"
                      placeholder="Repeat your new password"
                      isDarkTheme={isDarkTheme}
                      value={forgotData.confirmNewPassword}
                      onChange={handleForgotFieldChange}
                    />
                  </>
                )}

                {forgotError && (
                  <p className="rounded-xl border border-red-300/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
                    {forgotError}
                  </p>
                )}

                {forgotInfo && (
                  <p className="rounded-xl border border-emerald-300/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">
                    {forgotInfo}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isForgotSubmitting}
                  className={`w-full rounded-2xl px-4 py-3 text-sm font-semibold text-white transition ${
                    isForgotSubmitting ? 'cursor-not-allowed opacity-70' : 'bg-emerald-500 hover:bg-emerald-400'
                  }`}
                >
                  {isForgotSubmitting ? 'Please wait...' : forgotStep === 'request' ? 'Send OTP' : 'Update password'}
                </button>

                <button
                  type="button"
                  onClick={closeForgotPasswordFlow}
                  className={`w-full rounded-2xl border px-4 py-3 text-sm font-semibold transition ${
                    isDarkTheme
                      ? 'border-slate-600 text-slate-200 hover:border-slate-500'
                      : 'border-slate-300 text-slate-700 hover:border-slate-400'
                  }`}
                >
                  Back to sign in
                </button>
              </form>
            ) : (
              <>
                <form className="space-y-5" onSubmit={handleSubmit}>
                  {!isLogin && (
                    <InputField
                      id="fullName"
                      label="Full name"
                      placeholder="Enter your full name"
                      isDarkTheme={isDarkTheme}
                      value={formData.fullName}
                      onChange={handleFieldChange}
                    />
                  )}

                  <InputField
                    id="email"
                    type="email"
                    label="Email address"
                    placeholder="name@company.com"
                    isDarkTheme={isDarkTheme}
                    value={formData.email}
                    onChange={handleFieldChange}
                  />

                  <InputField
                    id="password"
                    type="password"
                    label="Password"
                    placeholder={isLogin ? 'Enter your password' : 'Create a strong password'}
                    isDarkTheme={isDarkTheme}
                    value={formData.password}
                    onChange={handleFieldChange}
                  />

                  {!isLogin && (
                    <InputField
                      id="confirmPassword"
                      type="password"
                      label="Confirm password"
                      placeholder="Repeat your password"
                      isDarkTheme={isDarkTheme}
                      value={formData.confirmPassword}
                      onChange={handleFieldChange}
                    />
                  )}

                  {authError && (
                    <p className="rounded-xl border border-red-300/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
                      {authError}
                    </p>
                  )}

                  <div className="flex items-center justify-between text-sm">
                    <label className={`flex items-center gap-2 ${isDarkTheme ? 'text-slate-300' : 'text-slate-600'}`}>
                      <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-emerald-500" />
                      <span>{isLogin ? 'Remember me' : 'Agree to terms'}</span>
                    </label>
                    {isLogin && (
                      <button
                        type="button"
                        onClick={openForgotPasswordFlow}
                        className={`font-medium transition ${
                          isDarkTheme ? 'text-amber-300 hover:text-amber-200' : 'text-emerald-600 hover:text-emerald-500'
                        }`}
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`w-full rounded-2xl px-4 py-3 text-sm font-semibold text-white transition ${
                      isLogin ? 'bg-emerald-500 hover:bg-emerald-400' : 'bg-slate-900 hover:bg-slate-800'
                    } ${!isDarkTheme && !isLogin ? 'bg-amber-400 text-slate-900 hover:bg-amber-300' : ''} ${
                      isSubmitting ? 'cursor-not-allowed opacity-70' : ''
                    }`}
                  >
                    {isSubmitting ? 'Please wait...' : isLogin ? 'Continue to Varta' : 'Create your Varta account'}
                  </button>
                </form>

                <p className={`mt-6 text-center text-sm ${isDarkTheme ? 'text-slate-400' : 'text-slate-500'}`}>
                  {isLogin ? "Don't have an account?" : 'Already have an account?'}{' '}
                  <button
                    type="button"
                    onClick={() => setActiveTab(isLogin ? 'signup' : 'login')}
                    className={`font-semibold ${
                      isDarkTheme ? 'text-amber-300 hover:text-amber-200' : 'text-emerald-600 hover:text-emerald-500'
                    }`}
                  >
                    {isLogin ? 'Create one' : 'Sign in'}
                  </button>
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
