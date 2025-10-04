const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d'
  });
};

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', async (req, res) => {
  try {
    const { userType, email, password, firstName, lastName, studentId, companyName } = req.body;

    // Email validation based on requirements
    if (userType === 'student') {
      if (!email.endsWith('@student.guc.edu.eg')) {
        return res.status(400).json({ 
          error: 'Students must use @student.guc.edu.eg email address' 
        });
      }
    } else if (['staff', 'ta', 'professor'].includes(userType)) {
      if (!email.endsWith('@guc.edu.eg')) {
        return res.status(400).json({ 
          error: 'Staff, TAs, and Professors must use @guc.edu.eg email address' 
        });
      }
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    // Create user document based on type
    const userData = {
      email,
      password,
      userType,
      verified: userType === 'student', // Students auto-verify
      status: 'active'
    };

    if (userType === 'vendor') {
      userData.companyName = companyName;
    } else {
      userData.firstName = firstName;
      userData.lastName = lastName;
      if (studentId) {
        userData.studentId = studentId;
      }
      // For staff/TA/professor, set verified to false - admin needs to verify
      if (['staff', 'ta', 'professor'].includes(userType)) {
        userData.verified = false;
        userData.roleApproved = false;
      }
    }

    const user = await User.create(userData);

    res.status(201).json({
      success: true,
      userId: user._id,
      message: userType === 'student' 
        ? 'Registration successful! You can now login.' 
        : ['staff', 'ta', 'professor'].includes(userType)
        ? 'Registration submitted. Please wait for admin approval.'
        : 'Registration successful! You can now login.'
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
    const { email, password } = req.body;

    // Find user
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Check password
    const isMatch = await user.matchPassword(password);
    
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Check if user is verified
    if (!user.verified) {
      return res.status(403).json({ 
        error: 'Account not verified. Please wait for admin approval.' 
      });
    }

    // Check if user is blocked
    if (user.status === 'blocked') {
      return res.status(403).json({ error: 'Account has been blocked' });
    }

    // Generate token
    const token = generateToken(user._id);

    // Return user data (excluding password)
    const userData = {
      _id: user._id,
      email: user.email,
      userType: user.userType,
      firstName: user.firstName,
      lastName: user.lastName,
      studentId: user.studentId,
      companyName: user.companyName,
      verified: user.verified,
      status: user.status
    };

    res.json({
      success: true,
      token,
      user: userData
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: error.message || 'Login failed' });
  }
});

module.exports = router;
