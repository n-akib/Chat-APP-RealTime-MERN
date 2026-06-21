import { useState } from "react";
import "./App.css";
import AuthPage from "./pages/AuthPage.jsx";
import ChatPage from "./pages/ChatPage.jsx";

function App() {
  const [currentUser, setCurrentUser] = useState(null);

  if (!currentUser) {
    return <AuthPage onAuthSuccess={setCurrentUser} />;
  }

  return <ChatPage currentUser={currentUser} onLogout={() => setCurrentUser(null)} />;
}

export default App;
