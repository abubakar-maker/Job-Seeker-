import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    // Password is no longer required because Google users won't have one
    password: { type: String }, 
    role: { 
      type: String, 
      enum: ['job_seeker', 'employer'], 
      required: true 
    },
    authProvider: { 
      type: String, 
      enum: ['local', 'google'], 
      default: 'local' 
    },
    avatarUrl: { type: String, default: '' },
    bio: { type: String, default: '' },
    googleId: { type: String }
  },
  { timestamps: true }
);

export default mongoose.models.UserAuth || mongoose.model("UserAuth", userSchema);