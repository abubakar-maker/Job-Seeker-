import mongoose from "mongoose";

const chatSchema = new mongoose.Schema({
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "UserAuth",
        required: true,
    },
    receiver: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "UserAuth",
        required: true,
    },
    text: {
        type: String,
        required: true,
    },
    jobContext: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Job',
    },
}, { timestamps: true });

// Add indexes for performance
chatSchema.index({ sender: 1, receiver: 1 });
chatSchema.index({ sender: 1 });
chatSchema.index({ receiver: 1 });
chatSchema.index({ createdAt: -1 });

export default mongoose.model('Message', chatSchema);