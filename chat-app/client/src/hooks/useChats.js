import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function useChats() {
  const { user } = useAuth();
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/chats');
      setChats(data.data || []);
    } catch (err) {
      console.error('Load chats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [user]);

  const addOrUpdateChat = (chat) => {
    setChats((prev) => {
      const exists = prev.find((c) => c._id === chat._id);
      if (exists) return prev.map((c) => (c._id === chat._id ? chat : c));
      return [chat, ...prev];
    });
  };

  return { chats, setChats, loading, reload: load, addOrUpdateChat };
}