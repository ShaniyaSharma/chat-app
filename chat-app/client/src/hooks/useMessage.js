import { useEffect, useState } from 'react';
import api from '../services/api';

export default function useMessages(chatId) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!chatId) {
      setMessages([]);
      return;
    }

    const load = async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/messages/${chatId}`);
        setMessages(data.data || []);
      } catch (err) {
        console.error('Load messages:', err);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [chatId]);

  return { messages, setMessages, loading };
}