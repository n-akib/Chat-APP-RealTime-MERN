import User from "../models/user.model.js";
import Conversation from "../models/conversation.model.js";

export const getUsersForSidebar = async (req, res) => {
	try {
		const loggedInUserId = req.user._id;

		// Find conversations where the logged-in user is a participant
		const conversations = await Conversation.find({
			participants: loggedInUserId,
		});

		// Extract the other participant's ID from each conversation
		const connectedUserIds = conversations.reduce((acc, conv) => {
			conv.participants.forEach((id) => {
				if (id.toString() !== loggedInUserId.toString()) {
					acc.push(id);
				}
			});
			return acc;
		}, []);

		// Find profile data for those users
		const filteredUsers = await User.find({
			_id: { $in: connectedUserIds },
		}).select("-password");

		res.status(200).json(filteredUsers);
	} catch (error) {
		console.error("Error in getUsersForSidebar controller:", error.message);
		res.status(500).json({ error: "Internal Server Error" });
	}
};
