import React, { useState, useContext, useEffect } from "react";
import axios from "axios";
import { API_BASE } from "../config/api";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext.jsx";
import AuthModal from "../components/AuthModal";
import { UserPlus, CheckCircle, LogOut, ArrowLeft } from "lucide-react";

const Share = () => {
  const { user, logout } = useContext(AuthContext);
  const [formData, setFormData] = useState({
    name: "",
    bio: "",
    skills: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (user?.id) {
      const loadProfile = async () => {
        try {
          const token = localStorage.getItem("ghc_token");
          const res = await axios.get(`${API_BASE}/api/profile`, {
            headers: { authorization: token },
          });
          setFormData({
            name: res.data.name || "",
            bio: res.data.bio || "",
            skills: res.data.skills || "",
          });
        } catch (error) {
          console.error("Could not load profile:", error);
        }
      };

      loadProfile();
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!user) {
      setShowAuth(true);
      return;
    }

    if (!formData.name || !formData.bio) {
      setStatusMessage("Please add a name and bio so seekers can find you.");
      return;
    }

    setLoading(true);
    setStatusMessage("");

    try {
      const token = localStorage.getItem("ghc_token");
      await axios.put(
        `${API_BASE}/api/update-profile`,
        { ...formData, role: "Solver" },
        {
          headers: {
            authorization: token,
          },
        },
      );
      setSubmitted(true);
    } catch (error) {
      console.error("Share profile error:", error);
      setStatusMessage(
        error?.response?.data?.error ||
          "Unable to publish your talent right now.",
      );
    }

    setLoading(false);
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-[#020617] text-white p-8">
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="flex justify-between items-center mb-12 border-b border-gray-800 pb-6">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate("/")}
                className="text-2xl font-bold tracking-tighter text-[#4de8ff] hover:opacity-80 transition-opacity mr-2 cursor-pointer"
              >
                GHC
              </button>
              <div className="h-6 w-px bg-gray-800"></div>
              <button
                onClick={() => navigate("/")}
                className="flex items-center gap-2 text-gray-400 hover:text-cyan-400 transition-colors group cursor-pointer"
              >
                <ArrowLeft
                  size={18}
                  className="group-hover:-translate-x-1 transition-transform"
                />
                <span className="text-xs font-bold uppercase tracking-widest">
                  Back to Home
                </span>
              </button>
            </div>
          </div>

          <div className="text-center bg-gray-900/40 p-10 rounded-3xl border border-gray-800">
            <h2 className="text-3xl font-bold text-cyan-400 mb-4">
              Join as a Solver
            </h2>
            <p className="text-gray-400 mb-8">
              Share your skills with seekers around the world. Authenticate
              first to create your solver profile and start receiving challenge
              matches.
            </p>
            <button
              onClick={() => setShowAuth(true)}
              className="bg-cyan-600 hover:bg-cyan-500 px-8 py-4 rounded-xl font-bold cursor-pointer"
            >
              Login or Register
            </button>
          </div>
        </div>
        {showAuth && (
          <AuthModal
            onClose={() => setShowAuth(false)}
            onSuccess={() => setShowAuth(false)}
          />
        )}
      </div>
    );
  }

  if (submitted)
    return (
      <div className="min-h-screen bg-[#020617] text-white flex items-center justify-center p-8">
        <div className="max-w-xl text-center bg-gray-900/40 p-10 rounded-3xl border border-gray-800">
          <CheckCircle className="w-16 h-16 text-emerald-400 mx-auto mb-4" />
          <h2 className="text-3xl font-bold mb-4">
            You are live on the network!
          </h2>
          <p className="text-gray-400 mb-8">
            Seekers can now discover your solver profile through AI-powered
            matching.
          </p>
          <button
            onClick={() => navigate("/dashboard")}
            className="bg-cyan-600 hover:bg-cyan-500 px-8 py-3 rounded-xl font-bold"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );

  return (
    <div className="min-h-screen bg-[#020617] text-white p-8">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-12 border-b border-gray-800 pb-6">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/")}
              className="text-2xl font-bold tracking-tighter text-[#4de8ff] hover:opacity-80 transition-opacity mr-2 cursor-pointer"
            >
              GHC
            </button>
            <div className="h-6 w-px bg-gray-800"></div>
            <button
              onClick={() => navigate("/")}
              className="flex items-center gap-2 text-gray-400 hover:text-cyan-400 transition-colors group cursor-pointer"
            >
              <ArrowLeft
                size={18}
                className="group-hover:-translate-x-1 transition-transform"
              />
              <span className="text-xs font-bold uppercase tracking-widest">
                Back to Home
              </span>
            </button>
          </div>
          <button
            onClick={() => navigate("/dashboard")}
            className="bg-transparent border border-[#4de8ff] text-[#4de8ff] px-4 py-2 rounded text-xs font-bold hover:bg-[#4de8ff]/20 transition-all cursor-pointer"
          >
            Dashboard
          </button>
        </div>

        <div className="flex items-center justify-between mb-10 gap-4">
          <div>
            <h1 className="text-4xl font-bold text-cyan-400 mb-2">
              Share Your Talent
            </h1>
            <p className="text-gray-400">
              Update your Solver profile and let the network find challenges
              that match your expertise.
            </p>
          </div>
          <button
            onClick={() => {
              logout();
              navigate("/");
            }}
            className="inline-flex items-center gap-2 bg-transparent border border-cyan-500/50 text-cyan-400 px-4 py-3 rounded-xl hover:bg-cyan-500/10 transition"
          >
            <LogOut size={16} /> Logout
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-gray-900/40 p-10 rounded-3xl border border-gray-800"
        >
          <div className="space-y-6">
            <div>
              <label className="block text-sm text-gray-400 mb-2">
                Full Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className="w-full bg-black/50 border border-gray-700 rounded-xl px-4 py-3 outline-none focus:border-cyan-500 transition"
                placeholder="Your full name"
                required
              />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-2">
                Talent Bio
              </label>
              <textarea
                value={formData.bio}
                onChange={(e) =>
                  setFormData({ ...formData, bio: e.target.value })
                }
                className="w-full bg-black/50 border border-gray-700 rounded-xl px-4 py-3 outline-none focus:border-cyan-500 transition h-36 resize-none"
                placeholder="Share what you do, who you help, and why you are the right Solver for global problems."
                required
              />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-2">
                Skills & Expertise
              </label>
              <input
                type="text"
                value={formData.skills}
                onChange={(e) =>
                  setFormData({ ...formData, skills: e.target.value })
                }
                className="w-full bg-black/50 border border-gray-700 rounded-xl px-4 py-3 outline-none focus:border-cyan-500 transition"
                placeholder="AI, Renewable Energy, Product Strategy, Coaching"
              />
            </div>

            {user.role !== "Solver" && (
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 text-amber-200">
                <p className="text-sm">
                  You are currently registered as a <strong>{user.role}</strong>
                  . By sharing your talent here, your profile will become a
                  Solver profile so seekers can match with you.
                </p>
              </div>
            )}

            {statusMessage && (
              <p className="text-sm text-rose-400">{statusMessage}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-cyan-600 hover:bg-cyan-500 py-4 rounded-xl font-bold transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Publishing..." : "Publish Solver Profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Share;
