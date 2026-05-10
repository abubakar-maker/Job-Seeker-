import Job from "../models/Job.js";

export const createJob = async (req, res) => {
  try {
    const { title, company, location, salary, description, requirements } = req.body;

    const newJob = new Job({
      title,
      company,
      location,
      salary,
      description,
      requirements,
      postBy: req.user.id,
    });

    await newJob.save();
    res.status(201).json({ success: true, message: "Job posted successfully!", job: newJob });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getAllJobs = async (req, res) => {
  try {
    // FIX: Make sure 'postBy' matches exactly what is in your Job Model
    const jobs = await Job.find()
      .sort({ createdAt: -1 })
      .populate('postBy', 'name'); // If your schema says postBy, use postBy here!
      
    res.status(200).json({ success: true, jobs });
  } catch (error) {
    console.log("Error in getAllJobs:", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};
export const getMyJobs = async (req, res) => {
  try {
    // Find jobs where postBy matches the logged-in user's ID
    const jobs = await Job.find({ postBy: req.user.id }); 
    res.status(200).json({ success: true, jobs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


export const deleteJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }



    await job.deleteOne();

    res.json({ success: true, message: "Job deleted" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Server error" });
  }
};