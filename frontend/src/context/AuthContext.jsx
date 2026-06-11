import { createContext, useEffect, useState } from "react";
import { API_BASE, authHeaders } from "../config/api";

// Simple JWT decode function for frontend (verification happens on backend)
const decodeJWT = (token) => {
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join(""),
    );
    return JSON.parse(jsonPayload);
  } catch (err) {
    console.error("JWT decode failed:", err);
    return null;
  }
};

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem("ghc_token");
    if (token) {
      const decoded = decodeJWT(token);
      if (decoded) {
        return { token, ...decoded };
      } else {
        localStorage.removeItem("ghc_token");
      }
    }
    return null;
  });
  const [profileLoaded, setProfileLoaded] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      if (!user?.token || profileLoaded) return;
      try {
        const response = await fetch(`${API_BASE}/api/profile`, {
          headers: authHeaders(user.token),
        });
        if (!response.ok) throw new Error("Profile request failed");
        const profile = await response.json();
        setUser((prev) => ({ ...prev, ...profile }));
      } catch (err) {
        console.warn(
          "Failed to load user profile",
          err?.response || err.message,
        );
      } finally {
        setProfileLoaded(true);
      }
    };

    loadProfile();
  }, [user?.token, profileLoaded]);

  const login = (userData) => {
    localStorage.setItem("ghc_token", userData.token);
    const decoded = decodeJWT(userData.token);
    if (decoded) {
      setUser({ token: userData.token, ...decoded });
      setProfileLoaded(false);
    } else {
      setUser({ token: userData.token });
      setProfileLoaded(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("ghc_token");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
