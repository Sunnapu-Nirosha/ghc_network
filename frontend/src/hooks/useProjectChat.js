import { useCallback, useEffect, useRef, useState } from "react";
import { API_BASE, authHeaders, getWsUrl } from "../config/api";

const getMessageId = (message) =>
  message?._id?.toString?.() || message?.id?.toString?.() || "";

export function useProjectChat(projectId, token) {
  const [messages, setMessages] = useState([]);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);

  const upsertMessage = useCallback((message) => {
    const id = getMessageId(message);
    setMessages((prev) => {
      if (id && prev.some((item) => getMessageId(item) === id)) {
        return prev;
      }
      return [...prev, message];
    });
  }, []);

  const loadMessages = useCallback(async () => {
    if (!projectId || !token) return;

    const response = await fetch(
      `${API_BASE}/api/chat/history?projectId=${encodeURIComponent(projectId)}`,
      { headers: authHeaders(token) },
    );

    if (!response.ok) {
      throw new Error("Failed to load messages");
    }

    const data = await response.json();
    setMessages(data || []);
  }, [projectId, token]);

  useEffect(() => {
    if (!projectId || !token) {
      setMessages([]);
      setConnected(false);
      return;
    }

    let cancelled = false;

    loadMessages().catch((error) => {
      console.error("Failed to load messages:", error);
    });

    const ws = new WebSocket(getWsUrl(token, projectId));
    wsRef.current = ws;

    ws.onopen = () => {
      if (!cancelled) setConnected(true);
    };

    ws.onclose = () => {
      if (!cancelled) setConnected(false);
    };

    ws.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (parsed.type === "message" && parsed.data) {
          upsertMessage(parsed.data);
        }
      } catch (error) {
        console.error("WebSocket parse error:", error);
      }
    };

    return () => {
      cancelled = true;
      ws.close();
      wsRef.current = null;
      setConnected(false);
    };
  }, [projectId, token, loadMessages, upsertMessage]);

  const sendMessage = async (text) => {
    if (!projectId || !token || !text?.trim()) return null;

    const response = await fetch(`${API_BASE}/api/chat/send`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(token),
      },
      body: JSON.stringify({
        text: text.trim(),
        projectId,
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || "Failed to send message");
    }

    const data = await response.json();
    upsertMessage(data);
    return data;
  };

  return { messages, sendMessage, loadMessages, connected };
}
