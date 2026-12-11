import React, { useEffect, useState } from 'react';
import UserListItem from './UserListItem';
import api from '../../services/api';

export default function UserList({ users, onSelect, currentUser }) {
  const [search, setSearch] = useState('');
  const [localUsers, setLocalUsers] = useState(users);

  useEffect(() => {
    setLocalUsers(users);
  }, [users]);

  const filtered = localUsers.filter(
    (u) =>
      u.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      u.username?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Search */}
      <div className="p-3 border-b border-white/10">
        <input
          type="text"
          placeholder="Search users..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input text-sm"
        />
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <p className="p-6 text-center text-gray-500 text-sm">
            No users found
          </p>
        ) : (
          filtered.map((u) => (
            <UserListItem
              key={u._id}
              user={u}
              onSelect={onSelect}
            />
          ))
        )}
      </div>
    </div>
  );
}