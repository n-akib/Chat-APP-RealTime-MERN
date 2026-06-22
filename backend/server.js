import express from "express";
import dotenv from "dotenv";
dotenv.config();

import cookieParser from "cookie-parser";
import cors from "cors";
import swaggerUi from "swagger-ui-express";
import fs from "fs";

import connectToMongoDB from "./config/db.js";
import { app, server } from "./socket/socket.js";
import authRoutes from "./routes/auth.routes.js";
import messageRoutes from "./routes/message.routes.js";
import userRoutes from "./routes/user.routes.js";

const PORT = process.env.PORT;

const allowedOrigins = [
	process.env.FRONTEND_URL
];

if (process.env.FRONTEND_URL) {
	const url = process.env.FRONTEND_URL;
	allowedOrigins.push(url);
	if (url.endsWith("/")) {
		allowedOrigins.push(url.slice(0, -1));
	} else {
		allowedOrigins.push(url + "/");
	}
}

// Middlewares
app.use(cors({
	origin: allowedOrigins,
	credentials: true
}));
app.use(express.json()); // to parse incoming requests with JSON payloads (from req.body)
app.use(cookieParser()); // to parse cookies from requests

const swaggerDocument = JSON.parse(
	fs.readFileSync(new URL("./swagger.json", import.meta.url))
);

// API documentation
app.get("/", (req, res) => {
	res.redirect("/api-docs");
});
app.get("/api-docs.json", (req, res) => {
	res.json(swaggerDocument);
});
app.use(
	"/api-docs",
	swaggerUi.serve,
	swaggerUi.setup(swaggerDocument, {
		customSiteTitle: "Real-Time Chat App API Docs",
		swaggerOptions: {
			withCredentials: true,
		},
	})
);

// Base routes
app.use("/api/auth", authRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/users", userRoutes);

app.get("/api/ping", (req, res) => {
	res.status(200).json({ status: "ok", message: "Server is healthy and running!" });
});

connectToMongoDB().then(() => {
	server.listen(PORT, () => {
		console.log(`Server running on port ${PORT}`);
		console.log(`Swagger UI available at /api-docs`);
	});
}).catch(() => {
	console.error("Server startup aborted because MongoDB connection failed.");
	process.exit(1);
});

export { app };        
export default app; 