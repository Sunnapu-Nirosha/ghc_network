import axios from "axios";

export const API_BASE =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

export const api = axios.create({ baseURL: API_BASE });

export const authHeaders = (token) => ({ authorization: token });

export const getWsUrl = (token, projectId) => {
  let wsBase;
  if (API_BASE.startsWith("http://") || API_BASE.startsWith("https://")) {
    wsBase = API_BASE.replace(/^http/, "ws");
  } else {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.host;
    const path = API_BASE.startsWith("/") ? API_BASE : `/${API_BASE}`;
    // Remove any trailing slash to avoid double slash issues
    const cleanPath = path.endsWith("/") ? path.slice(0, -1) : path;
    wsBase = `${protocol}//${host}${cleanPath}`;
  }
  const params = new URLSearchParams({ token });
  if (projectId) params.set("projectId", projectId);
  return `${wsBase}/ws?${params.toString()}`;
};

