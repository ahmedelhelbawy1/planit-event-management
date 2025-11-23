import Comment from '../models/Comment.js';
import User from '../models/User.js';
import emailService from '../services/emailService.js';

// Delete a comment and send warning email to the author
export const deleteComment = async (req, res) => {
  try {
    const { id } = req.params;

    // Only Admin can delete comments
    if (req.user.userType !== 'Admin') {
      return res.status(403).json({ success: false, message: 'Forbidden: Admins only' });
    }

    const comment = await Comment.findById(id).populate('author');
    if (!comment) {
      return res.status(404).json({ success: false, message: 'Comment not found' });
    }

    // Mark comment as inappropriate/deleted
    comment.status = 'inappropriate';
    comment.deletedAt = new Date();
    await comment.save();

    // Send warning email to comment author
    if (comment.author) {
      const authorName = comment.author.getDisplayName();
      const emailText = `Hello ${authorName},\n\nYour comment was removed for being inappropriate. Please adhere to platform rules.\n\nRegards,\nPlanit Team`;

      await emailService.sendVerificationEmail(
        comment.author,
        'Your comment has been removed', // You can adapt the email template
      );
    }

    res.json({ success: true, message: 'Comment deleted and author notified.' });

  } catch (error) {
    console.error('Error deleting comment:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};
