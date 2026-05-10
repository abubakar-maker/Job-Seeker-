import express from 'express';
import { SendMessage, getHistory } from '../controllers/chatController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/send', protect, SendMessage);
router.get('/history/:userId', protect, getHistory);

export default router;
