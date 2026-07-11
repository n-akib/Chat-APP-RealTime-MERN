import request from "supertest";
import mongoose from "mongoose";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

// Override PORT and MONGO_DB_URI for isolated test execution
process.env.PORT = "5055"; // Use a separate port for testing to prevent conflicts
const originalUri = process.env.MONGO_DB_URI || "mongodb://localhost:27017";
if (originalUri.endsWith("/")) {
  process.env.MONGO_DB_URI = originalUri + "chat_app_integration_test";
} else if (!originalUri.includes("chat_app_integration_test")) {
  process.env.MONGO_DB_URI = originalUri.replace(/\/?(\?.*)?$/, "/chat_app_integration_test$1");
}

// Import app and server after overriding environment variables
import app from "../server.js";
import { server } from "../socket/socket.js";
import User from "../models/user.model.js";
import Message from "../models/message.model.js";
import Conversation from "../models/conversation.model.js";

describe("Auth and Messages Integration Tests", () => {
  // Test user data
  const userA = {
    fullName: "Alice Smith",
    username: "alice_test",
    email: "alice_test@example.com",
    password: "password123",
    confirmPassword: "password123",
    gender: "female",
  };

  const userB = {
    fullName: "Bob Jones",
    username: "bob_test",
    email: "bob_test@example.com",
    password: "password123",
    confirmPassword: "password123",
    gender: "male",
  };

  let cookieA = null;
  let cookieB = null;
  let userIdA = null;
  let userIdB = null;

  beforeAll(async () => {
    // Wait until mongoose is connected
    if (mongoose.connection.readyState !== 1) {
      await new Promise((resolve) => {
        mongoose.connection.once("open", resolve);
      });
    }
    // Clean up test users, messages, and conversations before starting
    await User.deleteMany({ username: { $in: [userA.username, userB.username] } });
    await Message.deleteMany({});
    await Conversation.deleteMany({});
  });

  afterAll(async () => {
    // Drop database and close connection and server
    try {
      await mongoose.connection.db.dropDatabase();
    } catch (err) {
      console.warn("Could not drop test database", err.message);
    }
    await mongoose.connection.close();
    await new Promise((resolve) => server.close(resolve));
  });

  // --- AUTH TESTS ---

  test("1. User A signup should succeed with valid data", async () => {
    const res = await request(app)
      .post("/api/auth/signup")
      .send(userA);

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("_id");
    expect(res.body.username).toBe(userA.username);
    expect(res.body).not.toHaveProperty("password");

    userIdA = res.body._id;
    // Capture the cookie from response
    cookieA = res.headers["set-cookie"];
    expect(cookieA).toBeDefined();
  });

  test("2. User B signup should succeed with valid data", async () => {
    const res = await request(app)
      .post("/api/auth/signup")
      .send(userB);

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("_id");
    expect(res.body.username).toBe(userB.username);

    userIdB = res.body._id;
    cookieB = res.headers["set-cookie"];
  });

  test("3. Signup should fail when there are missing fields", async () => {
    const incompleteUser = {
      username: "incomplete",
      password: "password123",
    };

    const res = await request(app)
      .post("/api/auth/signup")
      .send(incompleteUser);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error", "All fields are required");
  });

  test("4. Signup should fail if password and confirmPassword do not match", async () => {
    const mismatchUser = {
      fullName: "Mismatch Test",
      username: "mismatch_test",
      email: "mismatch@example.com",
      password: "password123",
      confirmPassword: "differentpassword",
      gender: "male",
    };

    const res = await request(app)
      .post("/api/auth/signup")
      .send(mismatchUser);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error", "Passwords do not match");
  });

  test("5. User login should succeed with correct credentials", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({
        username: userA.username,
        password: userA.password,
      });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("_id", userIdA);
    expect(res.body.username).toBe(userA.username);
    expect(res.headers["set-cookie"]).toBeDefined();
    
    // Update cookie with the fresh login session cookie
    cookieA = res.headers["set-cookie"];
  });

  test("6. User login should fail with incorrect credentials", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({
        username: userA.username,
        password: "wrongpassword",
      });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error", "Invalid credentials");
  });

  // --- MESSAGE TESTS ---

  test("7. Sending a message should succeed when authenticated", async () => {
    const messageContent = "Hello Bob, this is Alice!";
    const res = await request(app)
      .post(`/api/messages/send/${userIdB}`)
      .set("Cookie", cookieA)
      .send({ message: messageContent });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("_id");
    expect(res.body.senderId).toBe(userIdA);
    expect(res.body.receiverId).toBe(userIdB);
    expect(res.body.message).toBe(messageContent);
  });

  test("8. Sending a message should fail when unauthenticated (no token)", async () => {
    const res = await request(app)
      .post(`/api/messages/send/${userIdB}`)
      .send({ message: "Should fail" });

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty("error", "Unauthorized - No Token Provided");
  });

  test("9. Fetching messages should retrieve conversational history", async () => {
    const res = await request(app)
      .get(`/api/messages/${userIdB}`)
      .set("Cookie", cookieA);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0].message).toBe("Hello Bob, this is Alice!");
  });
});
