import Application from "../models/ApplicationModel.js";
import Job from "../models/Job.js";

// POST /api/applications/apply
export const ApplyJob = async (req, res) => {
  try {
    const { jobId, coverLetter, resumeLink, resumeFiles } = req.body;
    const applicantId = req.user.id;

    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found" });
    }

    const alreadyApplied = await Application.findOne({
      job: jobId,
      applicant: applicantId,
    });
    if (alreadyApplied) {
      return res.status(400).json({
        success: false,
        message: "You have already applied for this position.",
      });
    }

    const resumeFilesArray = Array.isArray(resumeFiles)
      ? resumeFiles.slice(0, 3).map(file => {
          if (!file || typeof file !== 'object') return file;
          const type = file.type || (typeof file.content === 'string' && file.content.startsWith('data:image/') ? 'image' : 'text');
          return { type, name: file.name || 'resume', content: file.content };
        })
      : [];

    const newApplication = new Application({
      job: jobId,
      applicant: applicantId,
      employer: job.postBy,   // make sure your Job model field is also "postBy"
      coverLetter,
      resumeLink,
      resumeFiles: resumeFilesArray,
    });

    await newApplication.save();
    res.status(201).json({ success: true, application: newApplication });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/applications/employer  — all applications to employer's jobs
export const getEmployerApplications = async (req, res) => {
  try {
    const employerId = req.user.id;
    const applications = await Application.find({ employer: employerId })
      .populate("applicant", "name email")
      .populate("job", "title company")
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, applications });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/applications/my  — applications submitted by the logged-in job seeker
export const getMyApplications = async (req, res) => {
  try {
    const applicantId = req.user.id;
    const applications = await Application.find({ applicant: applicantId })
      .populate("job", "_id title company")
      .populate("employer", "name email")
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, applications });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// PATCH /api/applications/:id/status  — employer updates status
export const updateApplicationStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const VALID = ["pending", "reviewed", "approved", "shortlisted", "rejected"];
    if (!VALID.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status value" });
    }

    const application = await Application.findOneAndUpdate(
      { _id: req.params.id, employer: req.user.id },
      { status },
      { new: true }
    );

    if (!application) {
      return res.status(404).json({ success: false, message: "Application not found" });
    }

    res.status(200).json({ success: true, application });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};