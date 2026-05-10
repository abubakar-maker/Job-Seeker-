import mongoose from "mongoose";

const ApplicationSchema = new mongoose.Schema({
  job: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Job",
    required: true,
  },
  applicant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "UserAuth",
    required: true,
  },
  employer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "UserAuth",
    required: true,
  },
  coverLetter: {
    type: String,
    required: true,
  },
  resumeLink: {
    type: String,
    required: false,
  },
  resumeFiles: [mongoose.Schema.Types.Mixed],
  status: {
    type: String,
    enum: ["pending", "reviewed", "shortlisted", "rejected"],
    default: "pending",
  },
}, { timestamps: true });

export default mongoose.model("Application", ApplicationSchema);