const jwt = require('jsonwebtoken');
const env = require('../config/env');
const userModel = require('../models/userModel');
const { hashPassword, verifyPassword } = require('../utils/hash');
const { isValidEmail, createHttpError, requireFields } = require('../utils/validators');

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

/**
 * POST /api/auth/register
 */
async function register(req, res, next) {
  try {
    requireFields(req.body, ['name', 'email', 'password']);
    const { name, email, password } = req.body;

    if (!isValidEmail(email)) {
      throw createHttpError(400, 'Please provide a valid email address');
    }
    if (String(password).length < 6) {
      throw createHttpError(400, 'Password must be at least 6 characters long');
    }

    const existing = await userModel.findByEmail(email);
    if (existing) {
      throw createHttpError(409, 'An account with this email already exists');
    }

    const passwordHash = hashPassword(password);
    const user = await userModel.createUser({ name, email, passwordHash });
    const token = signToken(user);

    res.status(201).json({ user, token });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/login
 */
async function login(req, res, next) {
  try {
    requireFields(req.body, ['email', 'password']);
    const { email, password } = req.body;

    const userRecord = await userModel.findByEmail(email);
    if (!userRecord || !verifyPassword(password, userRecord.password_hash)) {
      throw createHttpError(401, 'Invalid email or password');
    }

    const user = {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      created_at: userRecord.created_at,
    };
    const token = signToken(user);

    res.json({ user, token });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/auth/me
 */
async function me(req, res, next) {
  try {
    const user = await userModel.findById(req.user.id);
    if (!user) {
      throw createHttpError(404, 'User account not found');
    }
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  me,
};
