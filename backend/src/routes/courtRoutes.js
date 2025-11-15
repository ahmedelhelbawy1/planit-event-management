import express from 'express';
import { getCourts, getCourtById } from '../controllers/courtController.js';

const router = express.Router();

// Public routes - students can view courts
router.get('/', getCourts);
router.get('/:id', getCourtById);

export default router;


