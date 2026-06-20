import path from "path";
import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";
import swaggerUi from "swagger-ui-express";
import fs from "fs";

import connectToMongoDB from "./config/db.js";
import { app, server } from "./socket/socket.js";
import authRoutes from "./routes/auth.routes.js";
import messageRoutes from "./routes/message.routes.js";
import userRoutes from "./routes/user.routes.js";

dotenv.config();

const PORT = process.env.PORT || 5001;

// Middlewares
app.use(cors({
	origin: ["http://localhost:3000", "http://localhost:5173"],
	credentials: true
}));
app.use(express.json()); // to parse incoming requests with JSON payloads (from req.body)
app.use(cookieParser()); // to parse cookies from requests

const swaggerDocument = JSON.parse(
	fs.readFileSync(new URL("./swagger.json", import.meta.url))
);

// Base routes
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.use("/api/auth", authRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/users", userRoutes);

app.get("/api/ping", (req, res) => {
	res.status(200).json({ status: "ok", message: "Server is healthy and running!" });
});

connectToMongoDB().then(() => {
	server.listen(PORT, () => {
		console.log(`Server running on port ${PORT}`);
	});
});
