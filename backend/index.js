import express from "express"
import dotenv from "dotenv"
import cors from "cors"
import mongoose from "mongoose"
import { Server } from "socket.io" // 1. Import Socket.io
import http from "http"           // 2. Import HTTP module
import authRoute from './Routes/authRoute.js'
import jobRoutes from './Routes/jobRoutes.js'
import applicationRoutes from './Routes/applicationRoutes.js'
import chatRoutes from './Routes/chatRoutes.js'

dotenv.config()

const app = express()
const server = http.createServer(app); // 3. Create the HTTP server

// Update CORS to include your frontend tunnel and allow Socket.io
const corsOptions = {
    origin: ["http://localhost:5173", "http://192.168.0.105:5173", "https://0wvsg3ss-5173.inc1.devtunnels.ms"],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true
};

app.use(express.json({ limit: '50mb' }))
app.use(express.urlencoded({ limit: '50mb', extended: true }))
app.use(cors(corsOptions));

// 4. Initialize Socket.io with the server and CORS
const io = new Server(server, {
    cors: corsOptions
});

app.use("/api/auth", authRoute);
app.use('/api/jobs', jobRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/chat', chatRoutes);

// 5. Socket.io Logic
io.on("connection", (socket) => {
    console.log(`🔌 User Connected: ${socket.id}`);

    // Join a private room (usually the User's ID)
    socket.on("join_room", (userId) => {
        socket.join(userId);
        console.log(`👤 User with ID: ${userId} joined room`);
    });

    // Listen for messages
    socket.on("send_message", (data) => {
        // data should contain: { senderId, receiverId, text, timestamp }
        // We emit to the receiver's private room
        socket.to(data.receiverId).emit("receive_message", data);
    });

    socket.on("disconnect", () => {
        console.log("❌ User Disconnected", socket.id);
    });
});

const port = process.env.PORT || 4000;

mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("✅ Connected to MongoDB"))
    .catch((error) => console.log("❌ Error connecting to MongoDB:", error));

// 6. IMPORTANT: Use 'server.listen' instead of 'app.listen'
server.listen(port, '0.0.0.0', () => {
    console.log(`🚀 Server + Socket running on: http://localhost:${port}`);
});