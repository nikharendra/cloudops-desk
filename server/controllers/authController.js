const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getTokenSettings() {
  const secret = process.env.JWT_SECRET;
  const expiresIn = process.env.JWT_EXPIRES_IN;

  if (!secret || secret.length < 32 || !expiresIn) {
    const error = new Error(
      'JWT_SECRET (at least 32 characters) and JWT_EXPIRES_IN must be configured.',
    );
    error.statusCode = 500;
    throw error;
  }

  return { secret, expiresIn };
}

function safeUser(user) {
  const userObject = user.toObject ? user.toObject() : { ...user };
  delete userObject.password;
  return userObject;
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== 'string' ||
      !EMAIL_PATTERN.test(email.trim()) ||
      typeof password !== 'string' ||
      password.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'A valid email and password are required.',
      });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
      '+password',
    );

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const { secret, expiresIn } = getTokenSettings();
    const token = jwt.sign({ sub: user.id }, secret, { expiresIn });

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: {
        token,
        user: safeUser(user),
      },
    });
  } catch (error) {
    return next(error);
  }
}

function getProfile(req, res) {
  return res.status(200).json({
    success: true,
    data: {
      user: safeUser(req.user),
    },
  });
}

module.exports = { login, getProfile };
