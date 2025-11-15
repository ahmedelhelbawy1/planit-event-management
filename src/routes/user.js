// In routes/user.js

import express from 'express';
import { protect } from '../middleware/auth.js'; // Assuming your middleware is here
import User from '../models/User.js';

const router = express.Router();

// @route   GET /api/users/me (FR10)
// @desc    Get current user profile (using token)
// @access  Private
router.get('/me', protect, async (req, res) => {
    try {
        // req.user is set by the 'protect' middleware after token verification
        // It should contain the user's ID
        const user = await User.findById(req.user.id).select('-password'); 

        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }
        
        // Return user data (excluding the hashed password)
        res.json(user);

    } catch (error) {
        console.error(error.message);
        res.status(500).send('Server Error');
    }
});

export default router;