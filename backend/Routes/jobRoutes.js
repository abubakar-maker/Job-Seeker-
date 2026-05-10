import express from 'express';
import { createJob, deleteJob, getAllJobs, getMyJobs } from '../controllers/jobController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// We put 'protect' BEFORE 'createJob' to guard the route
router.post('/', protect, createJob);
router.get('/',getAllJobs)
router.get('/my', protect, getMyJobs);

router.delete('/:id', protect, deleteJob);

export default router;