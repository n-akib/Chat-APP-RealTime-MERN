import { Server } from "socket.io";
import http from "http";
import express from "express";
import Conversation from "../models/conversation.model.js";

const app = express();

const server = http.createServer(app);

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

const io = new Server(server, {
	cors: {
		origin: allowedOrigins,
		methods: ["GET", "POST"],
		credentials: true,
	},
});

const userSocketMap = {}; // {userId: socketId}

export const getReceiverSocketId = (receiverId) => {
	return userSocketMap[receiverId];
};

// Helper function to find contacts of a user (users with whom they share a Conversation)
const getConnectedUserIds = async (userId) => {
	try {
		const conversations = await Conversation.find({
			participants: userId,
		});

		const connectedUserIds = conversations.reduce((acc, conv) => {
			conv.participants.forEach((id) => {
				const idStr = id.toString();
				if (idStr !== userId.toString()) {
					acc.push(idStr);
				}
			});
			return acc;
		}, []);

		return connectedUserIds;
	} catch (error) {
		console.error("Error in getConnectedUserIds helper:", error);
		return [];
	}
};

io.on("connection", async (socket) => {
	console.log("A user connected:", socket.id);

	const userId = socket.handshake.query.userId;
	if (userId && userId !== "undefined") {
		userSocketMap[userId] = socket.id;

		// 1. Look up the connecting user's contacts
		const contacts = await getConnectedUserIds(userId);

		// 2. Emit "getOnlineUsers" only to the connecting user's own socket containing online contacts
		const onlineContacts = contacts.filter((contactId) => userSocketMap[contactId]);
		socket.emit("getOnlineUsers", onlineContacts);

		// 3. Emit "userOnline" to each online contact's socket
		contacts.forEach((contactId) => {
			const socketId = userSocketMap[contactId];
			if (socketId) {
				io.to(socketId).emit("userOnline", userId);
			}
		});
	}

	socket.on("disconnect", async () => {
		console.log("User disconnected:", socket.id);
		if (userId && userId !== "undefined") {
			delete userSocketMap[userId];

			// 4. Look up the disconnecting user's contacts
			const contacts = await getConnectedUserIds(userId);

			// 5. Emit "userOffline" to each online contact's socket
			contacts.forEach((contactId) => {
				const socketId = userSocketMap[contactId];
				if (socketId) {
					io.to(socketId).emit("userOffline", userId);
				}
			});
		}
	});
});

export { app, io, server };

