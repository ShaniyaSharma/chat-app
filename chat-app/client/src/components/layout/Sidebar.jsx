import React, { useState } from 'react';
import SidebarHeader from './SidebarHeader';
import SidebarTabs from './SidebarTabs';
import ChatList from '../chat/ChatList';
import UserList from '../users/UserList';

export default function Sidebar({
  user,
  chats,
  users,
  selectedChat,
  onSelectChat,
  onSelectUser,
  onLogout,
}) {
  const [tab, setTab] = useState('chats');

  return (
    <aside className="w-full md:w-80 lg:w-88 bg-[#0d1421] border-r border-white/10 flex flex-col">
      <SidebarHeader user={user} onLogout={onLogout} />
      <SidebarTabs tab={tab} onChange={setTab} />

      {tab === 'chats' ? (
        <ChatList
          chats={chats}
          selectedChat={selectedChat}
          onSelect={onSelectChat}
          currentUser={user}
        />
      ) : (
        <UserList users={users} onSelect={onSelectUser} currentUser={user} />
      )}
    </aside>
  );
}