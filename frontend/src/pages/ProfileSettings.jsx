import React, { useState, useContext, useEffect } from "react";
import axios from "axios";
import { API_BASE } from "../config/api";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext.jsx";
import { User, Save, ArrowLeft, Loader2 } from "lucide-react";

const ProfileSettings = () => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    bio: "",
    skills: "",
    isVisible: true,
  });

  useEffect(() => {
    const loadProfile = async () => {
      const token = localStorage.getItem("ghc_token");
      if (!token) return;

      try {
        const res = await axios.get(`${API_BASE}/api/profile`, {
          headers: { authorization: token },
        });
        setFormData({
          name: res.data.name || "",
          bio: res.data.bio || "",
          skills: res.data.skills || "",
          isVisible: res.data.isVisible ?? true,
        });
      } catch (error) {
        console.error("Could not load profile:", error);
      }
    };

    loadProfile();
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const token = localStorage.getItem("ghc_token");
      await axios.put(`${API_BASE}/api/update-profile`, formData, {
        headers: {
          authorization: token,
        },
      });

      alert(
        "Profile updated successfully! Your embedding has been regenerated.",
      );
      navigate("/dashboard");
    } catch (error) {
      console.error("Profile update failed:", error);
      alert("Failed to update profile. Please try again.");
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#020617] text-white p-8 font-sans">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-12">
          <button
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-2 text-gray-400 hover:text-cyan-400 transition-colors group"
          >
            <ArrowLeft
              size={18}
              className="group-hover:-translate-x-1 transition-transform"
            />
            <span className="text-xs font-bold uppercase tracking-widest">
              Back to Dashboard
            </span>
          </button>
        </div>

        {/* Profile Form */}
        <div className="bg-gray-900/40 border border-gray-800 rounded-[2rem] p-10 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/5 blur-[80px] rounded-full"></div>

          <div className="flex items-center gap-3 mb-8">
            <User size={32} className="text-cyan-400" />
            <div>
              <h2 className="text-3xl font-bold text-white">Solver Profile</h2>
              <p className="text-gray-400 text-sm">
                Update your professional background for AI-powered matching
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-cyan-400 mb-2">
                Full Name
              </label>
              <input
                type="text"
                className="w-full bg-gray-900 border border-gray-800 p-4 rounded-xl outline-none focus:border-cyan-500/50 transition-colors"
                placeholder="Dr. Jane Smith"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                required
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-cyan-400 mb-2">
                Professional Bio
              </label>
              <textarea
                className="w-full bg-gray-900 border border-gray-800 p-4 rounded-xl outline-none focus:border-cyan-500/50 transition-colors h-40 resize-none"
                placeholder="Describe your expertise, experience, and areas of specialization..."
                value={formData.bio}
                onChange={(e) =>
                  setFormData({ ...formData, bio: e.target.value })
                }
                required
              />
              <p className="text-gray-500 text-xs mt-2">
                This will be used to generate your AI embedding for semantic
                matching with Seeker challenges.
              </p>
            </div>

            <div>
              <label className="block text-sm font-bold text-cyan-400 mb-2">
                Skills & Expertise
              </label>
              <input
                type="text"
                className="w-full bg-gray-900 border border-gray-800 p-4 rounded-xl outline-none focus:border-cyan-500/50 transition-colors"
                placeholder="Renewable Energy, Solar Systems, Rural Development"
                value={formData.skills}
                onChange={(e) =>
                  setFormData({ ...formData, skills: e.target.value })
                }
              />
              <p className="text-gray-500 text-xs mt-2">
                Separate skills with commas
              </p>
            </div>

            <div className="flex items-center gap-3">
              <input
                id="visibility"
                type="checkbox"
                checked={formData.isVisible}
                onChange={(e) =>
                  setFormData({ ...formData, isVisible: e.target.checked })
                }
                className="h-4 w-4 text-cyan-500 rounded border-gray-700 bg-gray-900"
              />
              <label htmlFor="visibility" className="text-sm text-gray-200">
                Make my profile visible to Seekers
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-cyan-600 hover:bg-cyan-500 py-4 rounded-xl font-bold text-black transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  Generating Embedding...
                </>
              ) : (
                <>
                  <Save size={20} />
                  Save Profile & Regenerate Embedding
                </>
              )}
            </button>
          </form>
        </div>

        {/* Info Box */}
        <div className="mt-8 bg-cyan-500/10 border border-cyan-500/20 rounded-2xl p-6">
          <h3 className="text-sm font-bold text-cyan-400 mb-2">
            AI-Powered Matching
          </h3>
          <p className="text-gray-400 text-sm leading-relaxed">
            When you save your profile, we use Google Gemini's Embedding API to
            convert your bio into a 768-dimensional vector. This allows Seekers
            to find you based on semantic similarity to their challenges, not
            just keyword matching.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ProfileSettings;
