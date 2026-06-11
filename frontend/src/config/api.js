import axios from "axios";

export const API_BASE =
  import.meta.env.VITE_API_URL ||
  (typeof window !== "undefined" && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1"
    ? window.location.origin
    : "http://localhost:5000");

export const api = axios.create({ baseURL: API_BASE });

export const authHeaders = (token) => ({ authorization: token });

export const getWsUrl = (token, projectId) => {
  let wsBase;
  if (API_BASE.startsWith("http://") || API_BASE.startsWith("https://")) {
    wsBase = API_BASE.replace(/^http/, "ws");
    // In production, when using same-origin layout (e.g. API_BASE is window.location.origin),
    // WebSocket requests must go through the /api prefix so Vercel routes them to the backend service.
    if (typeof window !== "undefined" && wsBase === window.location.origin.replace(/^http/, "ws")) {
      wsBase = `${wsBase}/api`;
    }
  } else {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.host;
    const path = API_BASE.startsWith("/") ? API_BASE : `/${API_BASE}`;
    const cleanPath = path.endsWith("/") ? path.slice(0, -1) : path;
    wsBase = `${protocol}//${host}${cleanPath}`;
  }
  const params = new URLSearchParams({ token });
  if (projectId) params.set("projectId", projectId);
  return `${wsBase}/ws?${params.toString()}`;
};


