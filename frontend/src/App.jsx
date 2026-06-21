import { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5001/api";
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? "http://localhost:5001";

const emptySignupForm = {
  fullName: "",
  username: "",
  password: "",
  confirmPassword: "",
  gender: "male",
};

function App() {
  const [authMode, setAuthMode] = useState("login");
  const [currentUser, setCurrentUser] = useState(null);
  const [loginForm, setLoginForm] = useState({ username: "", password: "" });
  const [signupForm, setSignupForm] = useState(emptySignupForm);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draftMessage, setDraftMessage] = useState("");
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [status, setStatus] = useState({ type: "idle", message: "" });
  const [isLoading, setIsLoading] = useState(false);
  const selectedUserRef = useRef(null);

  const activeConversationName = selectedUser?.fullName ?? "Pick a conversation";

  const visibleMessages = useMemo(() => {
    if (!selectedUser) return [];
    return messages.map((message) => ({
      ...message,
      isMine: message.senderId === currentUser?._id,
    }));
  }, [currentUser?._id, messages, selectedUser]);

  useEffect(() => {
    selectedUserRef.current = selectedUser;
  }, [selectedUser]);

  useEffect(() => {
    if (!currentUser?._id) return;

    const socket = io(SOCKET_URL, {
      query: { userId: currentUser._id },
      withCredentials: true,
    });

    socket.on("getOnlineUsers", setOnlineUsers);
    socket.on("newMessage", (newMessage) => {
      const activeUser = selectedUserRef.current;

      if (activeUser?._id === newMessage.senderId) {
        setMessages((previousMessages) => [...previousMessages, newMessage]);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [currentUser?._id]);

  useEffect(() => {
    if (!currentUser) return;

    async function loadUsers() {
      setStatus({ type: "idle", message: "" });
      const result = await apiRequest("/users");
      if (result.ok) {
        setUsers(result.data);
        setSelectedUser(result.data[0] ?? null);
      } else {
        setStatus({ type: "error", message: result.error });
      }
    }

    loadUsers();
  }, [currentUser]);

  useEffect(() => {
    if (!selectedUser) {
      setMessages([]);
      return;
    }

    async function loadMessages() {
      const result = await apiRequest(`/messages/${selectedUser._id}`);
      if (result.ok) {
        setMessages(result.data);
      } else {
        setStatus({ type: "error", message: result.error });
      }
    }

    loadMessages();
  }, [selectedUser]);

  async function handleLogin(event) {
    event.preventDefault();
    setIsLoading(true);
    setStatus({ type: "idle", message: "" });

    const result = await apiRequest("/auth/login", {
      method: "POST",
      body: loginForm,
    });

    setIsLoading(false);
    if (result.ok) {
      setCurrentUser(result.data);
      setLoginForm({ username: "", password: "" });
    } else {
      setStatus({ type: "error", message: result.error });
    }
  }

  async function handleSignup(event) {
    event.preventDefault();
    setIsLoading(true);
    setStatus({ type: "idle", message: "" });

    const result = await apiRequest("/auth/signup", {
      method: "POST",
      body: signupForm,
    });

    setIsLoading(false);
    if (result.ok) {
      setCurrentUser(result.data);
      setSignupForm(emptySignupForm);
    } else {
      setStatus({ type: "error", message: result.error });
    }
  }

  async function handleLogout() {
    await apiRequest("/auth/logout", { method: "POST" });
    setCurrentUser(null);
    setUsers([]);
    setSelectedUser(null);
    setMessages([]);
    setOnlineUsers([]);
  }

  async function handleSendMessage(event) {
    event.preventDefault();
    if (!selectedUser || !draftMessage.trim()) return;

    const messageText = draftMessage.trim();
    setDraftMessage("");

    const result = await apiRequest(`/messages/send/${selectedUser._id}`, {
      method: "POST",
      body: { message: messageText },
    });

    if (result.ok) {
      setMessages((previousMessages) => [...previousMessages, result.data]);
    } else {
      setDraftMessage(messageText);
      setStatus({ type: "error", message: result.error });
    }
  }

  if (!currentUser) {
    return (
      <main className="auth-page">
        <section className="hero-card">
          <p className="eyebrow">Real-time MERN chat</p>
          <h1>Bring the conversation online.</h1>
          <p className="hero-copy">
            Sign in, find people, and start chatting through the API already
            waiting in your backend. Tiny ship, big door unlocked.
          </p>
        </section>

        <section className="auth-card">
          <div className="tabs" role="tablist" aria-label="Authentication mode">
            <button
              className={authMode === "login" ? "active" : ""}
              onClick={() => setAuthMode("login")}
              type="button"
            >
              Login
            </button>
            <button
              className={authMode === "signup" ? "active" : ""}
              onClick={() => setAuthMode("signup")}
              type="button"
            >
              Sign up
            </button>
          </div>

          {authMode === "login" ? (
            <form className="form-stack" onSubmit={handleLogin}>
              <label>
                Username
                <input
                  autoComplete="username"
                  onChange={(event) =>
                    setLoginForm({ ...loginForm, username: event.target.value })
                  }
                  placeholder="your_username"
                  required
                  value={loginForm.username}
                />
              </label>
              <label>
                Password
                <input
                  autoComplete="current-password"
                  onChange={(event) =>
                    setLoginForm({ ...loginForm, password: event.target.value })
                  }
                  placeholder="••••••••"
                  required
                  type="password"
                  value={loginForm.password}
                />
              </label>
              <button className="primary-button" disabled={isLoading}>
                {isLoading ? "Signing in..." : "Sign in"}
              </button>
            </form>
          ) : (
            <form className="form-stack" onSubmit={handleSignup}>
              <label>
                Full name
                <input
                  onChange={(event) =>
                    setSignupForm({ ...signupForm, fullName: event.target.value })
                  }
                  placeholder="Ada Lovelace"
                  required
                  value={signupForm.fullName}
                />
              </label>
              <label>
                Username
                <input
                  autoComplete="username"
                  onChange={(event) =>
                    setSignupForm({ ...signupForm, username: event.target.value })
                  }
                  placeholder="ada"
                  required
                  value={signupForm.username}
                />
              </label>
              <div className="split-fields">
                <label>
                  Password
                  <input
                    autoComplete="new-password"
                    minLength="6"
                    onChange={(event) =>
                      setSignupForm({ ...signupForm, password: event.target.value })
                    }
                    placeholder="6+ characters"
                    required
                    type="password"
                    value={signupForm.password}
                  />
                </label>
                <label>
                  Confirm
                  <input
                    autoComplete="new-password"
                    minLength="6"
                    onChange={(event) =>
                      setSignupForm({
                        ...signupForm,
                        confirmPassword: event.target.value,
                      })
                    }
                    placeholder="repeat password"
                    required
                    type="password"
                    value={signupForm.confirmPassword}
                  />
                </label>
              </div>
              <label>
                Avatar style
                <select
                  onChange={(event) =>
                    setSignupForm({ ...signupForm, gender: event.target.value })
                  }
                  value={signupForm.gender}
                >
                  <option value="male">Boy avatar</option>
                  <option value="female">Girl avatar</option>
                </select>
              </label>
              <button className="primary-button" disabled={isLoading}>
                {isLoading ? "Creating account..." : "Create account"}
              </button>
            </form>
          )}

          {status.message && (
            <p className={`status-message ${status.type}`}>{status.message}</p>
          )}
        </section>
      </main>
    );
  }

  return (
    <main className="chat-page">
      <aside className="sidebar">
        <div className="profile-block">
          <img src={currentUser.profilePic} alt="" />
          <div>
            <p>Signed in as</p>
            <strong>{currentUser.fullName}</strong>
          </div>
        </div>
        <button className="ghost-button" onClick={handleLogout} type="button">
          Log out
        </button>

        <div className="conversation-list">
          <p className="section-label">People</p>
          {users.length === 0 ? (
            <p className="empty-state">No other users yet. Create another account to test chats.</p>
          ) : (
            users.map((user) => (
              <button
                className={selectedUser?._id === user._id ? "conversation active" : "conversation"}
                key={user._id}
                onClick={() => setSelectedUser(user)}
                type="button"
              >
                <span className="avatar-wrap">
                  <img src={user.profilePic} alt="" />
                  {onlineUsers.includes(user._id) && <span className="online-dot" />}
                </span>
                <span>
                  {user.fullName}
                  <small>{onlineUsers.includes(user._id) ? "Online" : "Offline"}</small>
                </span>
              </button>
            ))
          )}
        </div>
      </aside>

      <section className="chat-panel">
        <header className="chat-header">
          <div>
            <p className="section-label">Conversation</p>
            <h2>{activeConversationName}</h2>
          </div>
          {selectedUser && (
            <span className="online-pill">
              {onlineUsers.includes(selectedUser._id) ? "Online now" : "Offline"}
            </span>
          )}
        </header>

        <div className="messages">
          {!selectedUser ? (
            <p className="empty-state">Choose someone from the sidebar to start.</p>
          ) : visibleMessages.length === 0 ? (
            <p className="empty-state">No messages yet. Be the brave first bubble.</p>
          ) : (
            visibleMessages.map((message) => (
              <article
                className={message.isMine ? "message mine" : "message theirs"}
                key={message._id}
              >
                <p>{message.message}</p>
                <time>{formatTime(message.createdAt)}</time>
              </article>
            ))
          )}
        </div>

        <form className="composer" onSubmit={handleSendMessage}>
          <input
            disabled={!selectedUser}
            onChange={(event) => setDraftMessage(event.target.value)}
            placeholder={selectedUser ? "Type a message..." : "Select a user first"}
            value={draftMessage}
          />
          <button disabled={!selectedUser || !draftMessage.trim()} type="submit">
            Send
          </button>
        </form>
      </section>
    </main>
  );
}

async function apiRequest(path, options = {}) {
  try {
    const response = await fetch(`${API_URL}${path}`, {
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      method: options.method ?? "GET",
      body: options.body ? JSON.stringify(options.body) : undefined,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return {
        ok: false,
        error: data.error ?? data.message ?? "Something went wrong",
      };
    }

    return { ok: true, data };
  } catch {
    return {
      ok: false,
      error: "Could not reach the server. Is the backend running?",
    };
  }
}

function formatTime(date) {
  if (!date) return "";
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(date));
}

export default App;
