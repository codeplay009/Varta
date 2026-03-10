const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/ping', authMiddleware, (req, res) => {
  res.status(200).json({
    message: 'Protected route is working.',
    user: {
      id: req.user._id,
      email: req.user.email,
      fullName: req.user.fullName,
    },
  });
});

module.exports = router;
