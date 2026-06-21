import mongoose from "mongoose";

const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 3000;

const connectToMongoDB = async () => {
	if (!process.env.MONGO_DB_URI) {
		throw new Error("MONGO_DB_URI is not defined");
	}

	for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
		try {
			await mongoose.connect(process.env.MONGO_DB_URI, {
				serverSelectionTimeoutMS: 10000,
			});

			console.log("Connected to MongoDB successfully");
			return;
		} catch (error) {
			const hasRetriesLeft = attempt < MAX_RETRIES;
			console.error(
				`Error connecting to MongoDB (attempt ${attempt}/${MAX_RETRIES}):`,
				error.message
			);

			if (!hasRetriesLeft) {
				throw error;
			}

			await wait(RETRY_DELAY_MS);
		}
	}
};

const wait = (milliseconds) =>
	new Promise((resolve) => {
		setTimeout(resolve, milliseconds);
	});

export default connectToMongoDB;
