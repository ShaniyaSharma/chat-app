import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { getSocket } from "../services/socket";
import useChats from "../hooks/useChats";
import useMessages from "../hooks/useMessage";
import Sidebar from "../components/layout/Sidebar";
import ChatWindow from "../components/layout/ChatWindow";

export default function Chat() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [selectedChat, setSelectedChat] = useState(null);
  const [users, setUsers] = useState([]);

  const { chats, addOrUpdateChat } = useChats();
  const { messages, setMessages } = useMessages(selectedChat?._id);

  useEffect(() => {
    if (!user) navigate("/");
  }, [user, navigate]);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get("/users");
        setUsers(data.data || []);
      } catch (err) {
        console.error("Load users:", err);
      }
    };
    if (user) load();
  }, [user]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const onNewChat = (chat) => addOrUpdateChat(chat);
    socket.on("new_chat", onNewChat);
    return () => socket.off("new_chat", onNewChat);
  }, [addOrUpdateChat]);

  const handleSelectUser = async (otherUser) => {
    try {
      const { data } = await api.post("/chats", {
        participants: [user._id, otherUser._id],
        isGroupChat: false,
      });
      addOrUpdateChat(data.data);
      setSelectedChat(data.data);
    } catch (err) {
      console.error("Create chat:", err);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  if (!user) return null;

  return (
    <div className="h-screen flex bg-[#080d17] overflow-hidden">
      <Sidebar
        user={user}
        chats={chats}
        users={users}
        selectedChat={selectedChat}
        onSelectChat={setSelectedChat}
        onSelectUser={handleSelectUser}
        onLogout={handleLogout}
      />
      <ChatWindow
        chat={selectedChat}
        currentUser={user}
        messages={messages}
        setMessages={setMessages}
      />
    </div>
  );
}