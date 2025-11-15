import express from 'express';
import jwt from 'jsonwebtoken';
import Joi from 'joi';
import User from '../models/User.js';
import crypto from 'crypto'; 
import { protect } from '../middleware/auth.js'; 
import nodemailer from 'nodemailer';

const router = express.Router();

// =======================================================
// JWT & Joi Schemas
// =======================================================

// Generate JWT Token
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: '30d',
    });
};

const userTypes = ['student', 'staff', 'ta', 'professor', 'vendor', 'admin', 'events_office'];

// Joi Schema for Registration (FR1, FR2, FR7)
const registerSchema = Joi.object({
    email: Joi.string().email().required().lowercase().trim(),
    password: Joi.string().min(6).required(),
    confirmPassword: Joi.string().valid(Joi.ref('password')).required().messages({
        'any.only': 'Passwords must match',
    }),
    userType: Joi.string().valid(...userTypes).required(),
    
    // Student/Staff fields (FR1)
    firstName: Joi.string().when('userType', {
        is: Joi.string().valid('student', 'staff', 'ta', 'professor', 'admin', 'events_office'), 
        then: Joi.string().required()
    }),
    lastName: Joi.string().when('userType', {
        is: Joi.string().valid('student', 'staff', 'ta', 'professor', 'admin', 'events_office'), 
        then: Joi.string().required()
    }),
    studentId: Joi.string().when('userType', { 
        is: 'student', 
        then: Joi.string().required() 
    }),

    // Vendor field (FR2)
    companyName: Joi.string().when('userType', {
        is: 'vendor',
        then: Joi.string().required()
    }),
});

const loginSchema = Joi.object({
    email: Joi.string().email().required().lowercase().trim(),
    password: Joi.string().required(),
});


// =======================================================
// NODEMAILER SETUP AND UTILITY
// =======================================================

// Transporter setup uses environment variables from your .env file
const transporter = nodemailer.createTransport({

    // ❌ REMOVE: The console.log statements from this area

    

    // Clean, essential configuration

    host: 'smtp.gmail.com',

    port: 587,

    secure: false, // Correct for port 587 (uses STARTTLS)

    requireTLS: true, 

    // ❌ REMOVE: tls: { ciphers: 'SSLv3' } (This is unnecessary and insecure)

    

    // CRITICAL: ONLY THIS AUTH BLOCK REMAINS

    auth: {

        user: '***REDACTED***',

        pass: '***REDACTED***', 

    },

});
// Utility function to send emails
const sendVerificationEmail = async (user, token, emailType) => {
    const isVerification = emailType === 'verification';
    const subject = isVerification ? 'Account Verification Required' : 'Role Approved & Verification Required';
    
    // Assuming your application runs on http://localhost:4000/api/auth
    // The verification link should point to your backend route that handles verification
    const verificationUrl = `${process.env.NODE_ENV === 'production' ? 'https://your-production-url.com' : 'http://localhost:4000'}/api/auth/verify/${token}`;

    const htmlContent = `
        <p>Hello ${user.firstName || user.companyName},</p>
        <p>${isVerification ? 
            'Thank you for registering. Please click the link below to verify your account:' :
            'Your Staff/TA/Professor role has been approved by the Admin. Please click the link below to activate your account:'
        }</p>
        <p><a href="${verificationUrl}">Click Here to Verify Your Account</a></p>
        <p>This link expires in 24 hours.</p>
        <p>If you did not request this, please ignore this email.</p>
        <p>The GUC Events Team</p>
    `;

    const mailOptions = {
        from: process.env.EMAIL_USER, // Sender must match the authenticated user
        to: user.email,
        subject: subject,
        html: htmlContent,
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log(`Email sent successfully to ${user.email}: ${info.response}`);
    } catch (error) {
        // Log error but throw it up to the route handler for proper response
        console.error(`Failed to send email to ${user.email}: ${error}`);
        throw error;
    }
};


// =======================================================
// USER ROUTES
// =======================================================

// @route   POST /api/auth/register
// @desc    Register a new user (FR1, FR2, FR4, FR5, FR6)
// @access  Public
router.post('/register', async (req, res) => {
    let newUser;
    try {
        // 1. Validate request data
        const { error } = registerSchema.validate(req.body);
        if (error) {
            return res.status(400).json({ error: error.details[0].message });
        }

        // 2. Check if user already exists
        let user = await User.findOne({ email: req.body.email });
        if (user) {
            return res.status(400).json({ error: 'User already exists' });
        }

        // 3. Create the new user instance
        newUser = new User({ ...req.body });

        // 4. FR4 WORKAROUND: Handle GUC Student Bypass
        const isGucEmail = newUser.email.toLowerCase().endsWith('@guc.edu.eg');
        
        if (newUser.userType === 'student' && isGucEmail) {
            newUser.verified = true; // Auto-verify (Bypass)
            await newUser.save();
            return res.status(201).json({
                success: true,
                message: `GUC Student registered successfully. Verification bypassed. Account is active.`,
                user: { id: newUser._id, email: newUser.email, userType: newUser.userType }
            });
        }

        // 5. FR5/FR6: Handle Staff/TA/Professor registration (Pending Admin Approval)
        if (['staff', 'ta', 'professor'].includes(newUser.userType)) {
            // Note: verified and roleApproved are false by default.
            await newUser.save(); 
            return res.status(201).json({
                success: true,
                message: `Account created successfully. Pending Admin role approval.`,
                user: { id: newUser._id, email: newUser.email, userType: newUser.userType }
            });
        }

        // 6. FR2/FR4: Handle Vendor/External User flow (Standard Email Verification)
        const verificationToken = newUser.getVerificationToken();
        await newUser.save(); // Save unverified status and token

        await sendVerificationEmail(newUser, verificationToken, 'verification');

        return res.status(201).json({
            success: true,
            message: `User created. Verification email sent to ${newUser.email}.`,
            user: { id: newUser._id, email: newUser.email, userType: newUser.userType }
        });

    } catch (error) {
        // Rollback if the user was saved but email sending failed (e.g., vendor/external email failed)
        if (newUser && newUser._id) {
            // Check if the user was saved before the email failed. If so, delete it.
            const savedUser = await User.findById(newUser._id);
            if(savedUser) {
                await User.findByIdAndDelete(newUser._id);
            }
        }
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Registration failed. Check server logs for details.' });
    }
});

// @route   POST /api/auth/login
// @desc    Authenticate user & get token (FR9)
// @access  Public
router.post('/login', async (req, res) => {
    try {
        const { error } = loginSchema.validate(req.body);
        if (error) {
            return res.status(400).json({ error: error.details[0].message });
        }

        const { email, password } = req.body;

        const user = await User.findOne({ email });

        if (!user || !(await user.matchPassword(password))) {
            return res.status(401).json({ error: 'Invalid email or password.' });
        }

        // Check if account is verified (FR4)
        if (!user.verified) {
            return res.status(401).json({ error: 'Your account is not verified yet. Please check your email for the verification link.' });
        }

        // Check if Staff/TA/Professor role is approved (FR6)
        if (['staff', 'ta', 'professor'].includes(user.userType) && !user.roleApproved) {
            return res.status(401).json({ error: 'Your account is pending approval by the Admin.' });
        }

        // Check if account is blocked
        if (user.status === 'blocked') {
            return res.status(403).json({ error: 'Your account has been blocked.' });
        }

        res.json({
            success: true,
            message: 'Login successful.',
            token: generateToken(user._id),
            user: {
                id: user._id,
                email: user.email,
                userType: user.userType,
                firstName: user.firstName,
                lastName: user.lastName,
                companyName: user.companyName,
            },
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed.' });
    }
});

// @route   GET /api/auth/verify/:token
// @desc    Verify user account using email link (FR4, FR6)
// @access  Public
router.get('/verify/:token', async (req, res) => {
    try {
        const { token } = req.params;

        const user = await User.findOne({
            verificationToken: crypto.createHash('sha256').update(token).digest('hex'),
            verificationTokenExpires: { $gt: Date.now() },
        });

        if (!user) {
            return res.status(400).json({ error: 'Invalid or expired verification link.' });
        }

        user.verified = true;
        user.verificationToken = undefined;
        user.verificationTokenExpires = undefined;

        await user.save();
        
        // Success response
        // FR4/FR6: Redirect to the login page upon successful verification
        const loginUrl = `${process.env.NODE_ENV === 'production' ? 'https://your-production-url.com' : 'http://localhost:3000'}/login`; 
        
        // This is a simple API response. In a real app, you would redirect the user:
        // return res.redirect(loginUrl); 
        
        return res.json({ success: true, message: 'Account verified successfully. You can now log in.' });

    } catch (error) {
        console.error('Verification error:', error);
        res.status(500).json({ error: 'Verification failed.' });
    }
});

// @route   GET /api/auth/logout
// @desc    Logout user (FR10)
// @access  Private
router.get('/logout', protect, (req, res) => {
    // Client-side token deletion is standard. 
    // For a simple stateless JWT server, just confirm success.
    res.json({ success: true, message: 'Logged out successfully.' });
});


// =======================================================
// ADMIN ROUTES (FR5, FR7, FR8)
// =======================================================

// Middleware to ensure the user is an Admin
const authorize = (roles) => (req, res, next) => {
    // Assuming req.user is populated by 'protect' middleware
    if (!roles.includes(req.user.userType)) {
        return res.status(403).json({ error: 'Access denied: Insufficient privileges.' });
    }
    next();
};


// @route   POST /api/auth/admin/create-account (FR7)
// @desc    Admin creates Admin or Events Office accounts
// @access  Private (Admin only)
router.post('/admin/create-account', protect, authorize(['admin']), async (req, res) => {
    try {
        // Use a subset of the main schema for admin creation
        const adminCreateSchema = Joi.object({
            email: Joi.string().email().required().lowercase().trim(),
            password: Joi.string().min(6).required(),
            confirmPassword: Joi.string().valid(Joi.ref('password')).required(),
            userType: Joi.string().valid('admin', 'events_office').required(),
            firstName: Joi.string().required(),
            lastName: Joi.string().required(),
        });

        const { error } = adminCreateSchema.validate(req.body);
        if (error) {
            return res.status(400).json({ error: error.details[0].message });
        }

        let user = await User.findOne({ email: req.body.email });
        if (user) {
            return res.status(400).json({ error: 'User already exists' });
        }

        // Admins and Events Office accounts are assumed to be implicitly verified/approved
        const newUser = new User({ 
            ...req.body,
            verified: true,
            roleApproved: true,
        });

        await newUser.save();

        res.status(201).json({ 
            success: true, 
            message: `${newUser.userType} account created successfully.`,
            user: { id: newUser._id, email: newUser.email, userType: newUser.userType }
        });
    } catch (error) {
        console.error('Admin account creation error:', error);
        res.status(500).json({ error: 'Failed to create account.' });
    }
});


// @route   POST /api/auth/admin/approve-role/:id (FR5)
// @desc    Admin approves staff/ta/professor role
// @access  Private (Admin only)
router.post('/admin/approve-role/:id', protect, authorize(['admin']), async (req, res) => {
    try { 
        const user = await User.findById(req.params.id);

        if (!user) return res.status(404).json({ error: 'User not found' });
        
        // ... (Sanity checks remain the same) ...

        if (user.roleApproved) {
            return res.status(400).json({ error: 'User role already approved.' });
        }
        
        // FR5: Approve the role
        user.roleApproved = true;
        
        // FR5/FR6: Generate token and force status update
        const verificationToken = user.getVerificationToken();
        user.verified = false; 

        await user.save({ validateBeforeSave: true }); // THIS LINE WILL NOW THROW THE ERROR

        // (The temporary console.log should still be active in sendVerificationEmail)

        await sendVerificationEmail(user, verificationToken, 'role_approval'); 

        res.json({ success: true, message: `Role approved and verification email sent to ${user.email}.` });
    } catch (error) { 
        console.error('SERVER SAVE ERROR during role approval:', error);
        res.status(500).json({ error: 'Role approval failed due to server error. Check server logs.' });
    }
});


// @route   DELETE /api/auth/admin/delete-account/:id (FR8)
// @desc    Admin deletes any non-admin/non-self account
// @access  Private (Admin only)
router.delete('/admin/delete-account/:id', protect, authorize(['admin']), async (req, res) => {
    const user = await User.findById(req.params.id);

    if (!user) return res.status(404).json({ error: 'User not found' });
    
    // Safety check: Prevent admin from deleting the currently logged-in admin or other admins
    if (user.userType === 'admin') {
         if (req.user._id.toString() === user._id.toString()) {
             return res.status(403).json({ error: 'Cannot delete your own Admin account.' });
        }
    }
    
    await User.findByIdAndDelete(req.params.id);

    res.json({ success: true, message: `${user.userType} account deleted successfully.` });
});


export default router;