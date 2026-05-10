import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || 'JOB_SEEKER_121';

export const protect = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "No token provided" });
    }

    const token = authHeader.split(" ")[1]; // 🔥 THIS LINE IS CRITICAL

    const decoded = jwt.verify(token, JWT_SECRET);

    req.user = decoded; // { id, role }

    next();
  } catch (err) {
    console.log("Auth error:", err.message);
    return res.status(401).json({ message: "Token invalid" });
  }
};