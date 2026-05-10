import express from "express";
import {
  ApplyJob,
  getEmployerApplications,
  getMyApplications,
  updateApplicationStatus,
} from "../controllers/applicationController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/apply", protect, ApplyJob);
router.get("/employer", protect, getEmployerApplications);   // employer sees received apps
router.get("/my", protect, getMyApplications);               // job seeker sees their own apps
router.patch("/:id/status", protect, updateApplicationStatus);

export default router;