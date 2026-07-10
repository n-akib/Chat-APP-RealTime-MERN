import { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import { SOCKET_URL } from "../constants/config.js";
import { apiRequest } from "../utils/api.js";
import { formatTime } from "../utils/formatTime.js";

function ChatPage({ currentUser, onLogout }) {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draftMessage, setDraftMessage] = useState("");
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [status, setStatus] = useState({ type: "idle", message: "" });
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
    
    socket.on("userOnline", (onlineUserId) => {
      setOnlineUsers((prev) => {
        if (!prev.includes(onlineUserId)) {
          return [...prev, onlineUserId];
        }
        return prev;
      });
    });

    socket.on("userOffline", (offlineUserId) => {
      setOnlineUsers((prev) => prev.filter((id) => id !== offlineUserId));
    });

    socket.on("newMessage", (newMessage) => {
      const activeUser = selectedUserRef.current;

      if (activeUser?._id === newMessage.senderId) {
        setMessages((previousMessages) => [...previousMessages, newMessage]);
      }
    });

    return () => {
      socket.off("getOnlineUsers");
      socket.off("userOnline");
      socket.off("userOffline");
      socket.off("newMessage");
      socket.disconnect();
    };
  }, [currentUser?._id]);

  useEffect(() => {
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
  }, []);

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

  async function handleLogout() {
    await apiRequest("/auth/logout", { method: "POST" });
    onLogout();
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

export default ChatPage;
