import express from 'express'
import { login, register, googleAuth, getProfile, updateProfile, getPublicProfile } from '../controllers/auth.js'
import { protect } from '../middleware/authMiddleware.js'

const router = express.Router()

router.post("/login", login)
router.post("/register", register)
router.post("/google", googleAuth)
router.get('/me', protect, getProfile)
router.patch('/profile', protect, updateProfile)
router.get('/user/:userId', protect, getPublicProfile)

export default router