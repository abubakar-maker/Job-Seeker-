import mongoose from "mongoose";
import UserAuth from "../models/UserAuth.js";
import validator from 'validator';
import bcrypt from 'bcryptjs';
import jwt from "jsonwebtoken";
import { OAuth2Client } from 'google-auth-library';

const TOKEN_EXPIRES_IN = '24h';
const JWT_SECRET = process.env.JWT_SECRET || 'JOB_SEEKER_121';

// Initialize Google Client (You will need to add your GOOGLE_CLIENT_ID to your .env file)
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID || process.env.GOOGLE_ID_TWO);

// --- 1. Local Registration ---
export async function register(req, res) {
    try {
        const { name, email, password, role } = req.body;

        if (!name || !email || !password || !role) {
            return res.status(400).json({ success: false, message: "All fields are required" });
        }

        if (!['job_seeker', 'employer'].includes(role)) {
            return res.status(400).json({ success: false, message: "Invalid role selected" });
        }

        if (!validator.isEmail(email)) {
            return res.status(400).json({ success: false, message: "Invalid Email" });
        }

        const exist = await UserAuth.findOne({ email }).lean();
        if (exist) return res.status(400).json({ success: false, message: "User already exists" });

        const newId = new mongoose.Types.ObjectId();
        const hashedPassword = await bcrypt.hash(password, 10);

        const user = new UserAuth({
            _id: newId,
            name,
            email,
            password: hashedPassword,
            role,
            authProvider: 'local'
        });

        await user.save();

        const token = jwt.sign({ id: user._id.toString(), role: user.role }, JWT_SECRET, { expiresIn: TOKEN_EXPIRES_IN });

        return res.status(201).json({
            success: true,
            message: "Account created successfully",
            token,
            user: { id: user._id.toString(), name: user.name, email: user.email, role: user.role }
        });

    } catch (err) {
        console.error("register error", err);
        return res.status(500).json({ success: false, message: "Server error" });
    }
}

// --- 2. Local Login ---
export async function login(req, res) {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ success: false, message: "All fields are required" });
        }

        const user = await UserAuth.findOne({ email });
        if (!user) {
            return res.status(400).json({ success: false, message: "Invalid email or password" });
        }

        // Prevent users who signed up with Google from trying to log in with a password
        if (user.authProvider === 'google') {
            return res.status(400).json({ success: false, message: "Please log in using Google" });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ success: false, message: "Invalid email or password" });
        }

        const token = jwt.sign({ id: user._id.toString(), role: user.role }, JWT_SECRET, { expiresIn: TOKEN_EXPIRES_IN });

        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: { id: user._id.toString(), name: user.name, email: user.email, role: user.role, bio: user.bio || '', avatarUrl: user.avatarUrl || '' }
        });

    } catch (err) {
        console.error("login error", err);
        return res.status(500).json({ success: false, message: "Server error" });
    }
}

export async function getProfile(req, res) {
    try {
        const user = await UserAuth.findById(req.user.id).select('-password -googleId');
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        return res.status(200).json({
            success: true,
            user: {
                id: user._id.toString(),
                name: user.name,
                email: user.email,
                role: user.role,
                bio: user.bio || '',
                avatarUrl: user.avatarUrl || '',
            },
        });
    } catch (err) {
        console.error('get profile error', err);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
}

export async function updateProfile(req, res) {
    try {
        const { name, bio, avatarUrl } = req.body;
        const user = await UserAuth.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        if (name) user.name = name;
        if (bio !== undefined) user.bio = bio;
        if (avatarUrl !== undefined) user.avatarUrl = avatarUrl;

        await user.save();

        return res.status(200).json({
            success: true,
            user: {
                id: user._id.toString(),
                name: user.name,
                email: user.email,
                role: user.role,
                bio: user.bio || '',
                avatarUrl: user.avatarUrl || '',
            },
        });
    } catch (err) {
        console.error('update profile error', err);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
}

export async function getPublicProfile(req, res) {
    try {
        const { userId } = req.params;
        const user = await UserAuth.findById(userId).select('-password -googleId');
        
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        return res.status(200).json({
            success: true,
            user: {
                id: user._id.toString(),
                _id: user._id.toString(),
                name: user.name,
                email: user.email,
                role: user.role,
                bio: user.bio || '',
                avatarUrl: user.avatarUrl || '',
            },
        });
    } catch (err) {
        console.error('get public profile error', err);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
}

// --- 3. Google Sign-Up / Login ---
export async function googleAuth(req, res) {
    try {
        // The frontend will send a Google credential token and the selected role (if signing up)
        const { credential, role } = req.body;

        // Verify the token with Google
        const ticket = await client.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID || process.env.GOOGLE_ID_TWO,
        });
        
        const payload = ticket.getPayload();
        const { email, name, sub: googleId } = payload;

        // Check if user already exists
        let user = await UserAuth.findOne({ email });

        if (user) {
            // LOGIN: User exists. Generate our own JWT for them.
            const token = jwt.sign({ id: user._id.toString(), role: user.role }, JWT_SECRET, { expiresIn: TOKEN_EXPIRES_IN });
            return res.status(200).json({
                success: true,
                message: "Google login successful",
                token,
                user: { id: user._id.toString(), name: user.name, email: user.email, role: user.role, bio: user.bio || '', avatarUrl: user.avatarUrl || '' }
            });
        } else {
            // SIGNUP: User doesn't exist. We need the role from the frontend to create the account.
            if (!role || !['job_seeker', 'employer'].includes(role)) {
                return res.status(400).json({ success: false, message: "Role is required to create a new account via Google." });
            }

            user = new UserAuth({
                name,
                email,
                role,
                googleId,
                authProvider: 'google'
            });

            await user.save();

            const token = jwt.sign({ id: user._id.toString(), role: user.role }, JWT_SECRET, { expiresIn: TOKEN_EXPIRES_IN });
            
            return res.status(201).json({
                success: true,
                message: "Google account created successfully",
                token,
                user: { id: user._id.toString(), name: user.name, email: user.email, role: user.role, bio: user.bio || '', avatarUrl: user.avatarUrl || '' }
            });
        }
    } catch (err) {
        console.error("Google auth error", err);
        return res.status(500).json({ success: false, message: "Google authentication failed" });
    }
}