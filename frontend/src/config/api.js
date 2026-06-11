import axios from "axios";

export const API_BASE =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

export const api = axios.create({ baseURL: API_BASE });

export const authHeaders = (token) => ({ authorization: token });

export const getWsUrl = (token, projectId) => {
  const wsBase = API_BASE.replace(/^http/, "ws");
  const params = new URLSearchParams({ token });
  if (projectId) params.set("projectId", projectId);
  return `${wsBase}/ws?${params.toString()}`;
};
