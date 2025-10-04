import express from 'express';
import jwt from 'jsonwebtoken';
import Joi from 'joi';
import User from '../models/User.js';

const router = express.Router();

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
};

// Validation schemas
const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  confirmPassword: Joi.string().valid(Joi.ref('password')).required(),
  userType: Joi.string().valid('student', 'vendor', 'staff', 'ta', 'professor').required(),
  firstName: Joi.string().when('userType', {
    is: Joi.valid('student', 'staff', 'ta', 'professor'),
    then: Joi.required(),
    otherwise: Joi.optional()
  }),
  lastName: Joi.string().when('userType', {
    is: Joi.valid('student', 'staff', 'ta', 'professor'),
    then: Joi.required(),
    otherwise: Joi.optional()
  }),
  studentId: Joi.string().when('userType', {
    is: 'student',
    then: Joi.required(),
    otherwise: Joi.optional()
  }),
  companyName: Joi.string().when('userType', {
    is: 'vendor',
    then: Joi.required(),
    otherwise: Joi.optional()
  })
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', async (req, res) => {
  try {
    // Validate request body
    const { error } = registerSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const { email, password, userType, firstName, lastName, studentId, companyName } = req.body;

    // Email validation based on userType
    if (userType === 'student' && !email.endsWith('@student.guc.edu.eg')) {
      return res.status(400).json({ error: 'Students must use @student.guc.edu.eg email' });
    }

    if (['staff', 'ta', 'professor'].includes(userType) && !email.endsWith('@guc.edu.eg')) {
      return res.status(400).json({ error: 'Staff, TAs, and Professors must use @guc.edu.eg email' });
    }

    // Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ error: 'User already exists with this email' });
    }

    // Create user
    const userData = {
      email,
      password,
      userType,
      firstName: firstName || null,
      lastName: lastName || null,
      studentId: studentId || null,
      companyName: companyName || null,
      verified: userType === 'student' || userType === 'vendor',
      roleApproved: userType === 'student' || userType === 'vendor'
    };

    const user = await User.create(userData);

    res.status(201).json({
      success: true,
      message: userType === 'student' || userType === 'vendor' 
        ? 'Registration successful! You can now login.' 
        : 'Registration successful! Your account is pending approval.',
      userId: user._id
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: error.message || 'Registration failed' });
  }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', async (req, res) => {
  try {
    // Validate request body
    const { error } = loginSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const { email, password } = req.body;

    // Find user by email
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Check if user is verified
    if (!user.verified) {
      return res.status(401).json({ error: 'Your account is not verified yet' });
    }

    // Check if role is approved (for staff, ta, professor)
    if (['staff', 'ta', 'professor'].includes(user.userType) && !user.roleApproved) {
      return res.status(401).json({ error: 'Your account is pending approval' });
    }

    // Check if user is blocked
    if (user.status === 'blocked') {
      return res.status(401).json({ error: 'Your account has been blocked' });
    }

    // Check password
    const isPasswordValid = await user.matchPassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Generate token
    const token = generateToken(user._id);

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        email: user.email,
        userType: user.userType,
        firstName: user.firstName,
        lastName: user.lastName,
        studentId: user.studentId,
        companyName: user.companyName,
        verified: user.verified,
        roleApproved: user.roleApproved,
        status: user.status
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: error.message || 'Login failed' });
  }
});

export default router;
