// backend/controllers/chatController.js
import Message from '../models/chatModel.js';

export const SendMessage = async (req, res) => {
    try {
        const { receiverId, text, jobContext } = req.body;
        const senderId = req.user.id;

        const newMessage = new Message({
            sender: senderId,
            receiver: receiverId,
            text,
            jobContext
        });

        await newMessage.save();
        res.status(201).json({ success: true, newMessage });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const getHistory = async (req, res) => {
    try {
        const { userId } = req.params;
        const currentUserId = req.user.id;
        const limit = 50; // Limit to last 50 messages for performance

        const messages = await Message.find({
            $or: [
                { sender: currentUserId, receiver: userId },
                { sender: userId, receiver: currentUserId }
            ]
        })
        .populate('sender', 'name email avatarUrl')
        .populate('receiver', 'name email avatarUrl')
        .populate('jobContext', 'title company salary')
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();

        res.status(200).json({ 
            success: true, 
            messages: messages.reverse()
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};