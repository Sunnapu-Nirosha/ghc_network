import React, { useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext.jsx";
import { API_BASE } from "../config/api";

const AuthModal = ({ onClose, onSuccess }) => {
  const [isRegistering, setIsRegistering] = useState(false); // Toggle state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("Seeker"); // Default to Seeker
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isEmailReadOnly, setIsEmailReadOnly] = useState(true);
  const [isPasswordReadOnly, setIsPasswordReadOnly] = useState(true);
  const { login } = useContext(AuthContext);

  // Validation function
  const validateInputs = () => {
    setError("");

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim()) {
      setError("Email is required.");
      return false;
    }
    if (!emailRegex.test(email)) {
      setError("Please enter a valid email address.");
      return false;
    }

    // Password validation
    if (!password) {
      setError("Password is required.");
      return false;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return false;
    }

    if (isRegistering && password.length < 8) {
      setError("For registration, password must be at least 8 characters.");
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateInputs()) return;

    setLoading(true);
    const payload = isRegistering
      ? { email, password, role }
      : { email, password }; // Add role only on register
    const endpoint = isRegistering ? "/api/register" : "/api/login";

    try {
      const response = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Request failed.");
        return;
      }

      if (data.token) {
        login(data);
        setEmail("");
        setPassword("");
        setError("");
        onClose();
        if (onSuccess) onSuccess();
        return;
      }

      if (isRegistering) {
        setError("Registration successful! Switching to login...");
        setTimeout(() => {
          setIsRegistering(false); // Switch to login mode
          setError("");
        }, 1500);
      } else {
        setError("Login failed: invalid response from server.");
      }
    } catch (err) {
      setError(
        isRegistering
          ? `Registration failed: ${err.message || "Unknown error"}`
          : `Login failed: ${err.message || "Unknown error"}`,
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[100] backdrop-blur-sm">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
        className="bg-[#0f172a] p-8 rounded-3xl border border-cyan-500/30 w-full max-w-sm shadow-2xl"
      >
        <h2 className="text-2xl font-bold text-cyan-400 mb-6">
          {isRegistering ? "Create Account" : "Login to Proceed"}
        </h2>

        {error && (
          <div
            className={`p-3 rounded-lg mb-4 text-sm ${
              error.includes("successful")
                ? "bg-green-900/30 border border-green-600 text-green-300"
                : "bg-red-900/30 border border-red-600 text-red-300"
            }`}
          >
            {error}
          </div>
        )}

        <input
          value={email}
          className="w-full bg-gray-900 p-4 mb-4 rounded-xl border border-gray-800 focus:border-cyan-500 focus:outline-none transition"
          placeholder="Email"
          onChange={(e) => {
            setEmail(e.target.value);
            setError("");
          }}
          disabled={loading}
          type="email"
          readOnly={isEmailReadOnly}
          onFocus={() => setIsEmailReadOnly(false)}
          onClick={() => setIsEmailReadOnly(false)}
        />
        <input
          value={password}
          className="w-full bg-gray-900 p-4 mb-6 rounded-xl border border-gray-800 focus:border-cyan-500 focus:outline-none transition"
          placeholder="Password"
          type="password"
          onChange={(e) => {
            setPassword(e.target.value);
            setError("");
          }}
          disabled={loading}
          readOnly={isPasswordReadOnly}
          onFocus={() => setIsPasswordReadOnly(false)}
          onClick={() => setIsPasswordReadOnly(false)}
        />

        {isRegistering && (
          <div className="flex gap-4 mb-6">
            <button
              onClick={() => setRole("Seeker")}
              disabled={loading}
              className={`flex-1 p-2 rounded-xl border transition ${role === "Seeker" ? "bg-cyan-600 border-cyan-500" : "bg-gray-800 border-gray-700 hover:border-gray-600"}`}
            >
              Seeker
            </button>
            <button
              onClick={() => setRole("Solver")}
              disabled={loading}
              className={`flex-1 p-2 rounded-xl border transition ${role === "Solver" ? "bg-cyan-600 border-cyan-500" : "bg-gray-800 border-gray-700 hover:border-gray-600"}`}
            >
              Solver
            </button>
          </div>
        )}

        <button
          onClick={handleSubmit}
          disabled={loading || !email || !password}
          className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:bg-gray-700 disabled:cursor-not-allowed py-3 rounded-xl font-bold transition"
        >
          {loading ? "Processing..." : isRegistering ? "Register" : "Login"}
        </button>

        <button
          type="button"
          onClick={() => {
            setIsRegistering(!isRegistering);
            setError("");
            setEmail("");
            setPassword("");
          }}
          disabled={loading}
          className="w-full mt-4 text-gray-500 text-sm hover:text-white underline disabled:opacity-50"
        >
          {isRegistering
            ? "Already have an account? Login"
            : "Don't have an account? Register"}
        </button>
      </form>
    </div>
  );
};

export default AuthModal;
