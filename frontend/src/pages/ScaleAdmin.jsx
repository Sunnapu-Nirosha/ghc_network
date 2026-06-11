import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import { API_BASE } from "../config/api";
import { AuthContext } from "../context/AuthContext.jsx";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, XCircle, CheckCircle, ArrowLeft } from "lucide-react";

const ScaleAdmin = () => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!user?.token) {
      navigate("/");
      return;
    }
    loadApplications();
  }, [user?.token]);

  const loadApplications = async () => {
    setLoading(true);
    try {
      const response = await axios.get(
        `${API_BASE}/api/scale/applications/all`,
        {
          headers: { authorization: user.token },
        },
      );
      setApplications(response.data.applications || []);
    } catch (err) {
      console.error("Failed to load admin applications:", err);
    } finally {
      setLoading(false);
    }
  };

  const updateApplication = async (applicationId, action) => {
    setActionLoading(applicationId);
    setMessage("");
    try {
      const response = await axios.post(
        `${API_BASE}/api/scale/applications/${applicationId}/status`,
        { action },
        {
          headers: { authorization: user.token },
        },
      );
      setMessage(response.data.message || "Status updated.");
      await loadApplications();
    } catch (err) {
      console.error("Failed to update application status:", err);
      setMessage(
        err?.response?.data?.error ||
          "Unable to update status. Please try again.",
      );
    } finally {
      setActionLoading(null);
    }
  };

  if (user?.role !== "Admin") {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-950 to-black text-white">
        <div className="max-w-4xl mx-auto px-6 py-24 text-center">
          <h1 className="text-3xl font-bold mb-4">Admin Access Required</h1>
          <p className="text-gray-400 mb-6">
            You do not have permission to view the scale application review
            panel.
          </p>
          <button
            onClick={() => navigate("/dashboard")}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-5 py-3 text-white hover:bg-cyan-500 transition"
          >
            <ArrowLeft size={18} /> Back to dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-950 to-black text-white">
      <div className="bg-gray-900/50 border-b border-gray-800 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/")}
              className="text-2xl font-bold tracking-tighter text-[#4de8ff] hover:opacity-80 transition-opacity mr-4 cursor-pointer"
            >
              GHC
            </button>
            <button
              onClick={() => navigate("/dashboard")}
              className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
            >
              <ArrowLeft size={20} className="text-cyan-400" />
            </button>
          </div>
          <div className="flex items-center gap-3">
            <ShieldCheck size={24} className="text-cyan-400" />
            <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-cyan-400">
              Scale Application Review
            </h1>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-12">
        {message && (
          <div className="mb-6 rounded-3xl border border-cyan-500/20 bg-cyan-500/5 p-4 text-cyan-200">
            {message}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center h-96">
            <p className="text-gray-400">Loading scale applications...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {applications.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-gray-700 p-10 text-center text-gray-400">
                No scale applications are available for review.
              </div>
            ) : (
              applications.map((application) => (
                <div
                  key={application.id}
                  className="bg-gray-900/40 border border-gray-800 rounded-3xl p-6"
                >
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-4">
                    <div>
                      <h2 className="text-xl font-bold text-white">
                        {application.programTitle}
                      </h2>
                      <p className="text-gray-400 text-sm mt-2">
                        Applicant: {application.applicantName} <br />
                        {application.applicantEmail}
                      </p>
                    </div>
                    <div className="space-y-2 text-right">
                      <span
                        className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold ${
                          application.status === "Approved"
                            ? "bg-green-900/40 text-green-300"
                            : application.status === "Rejected"
                              ? "bg-red-900/40 text-red-300"
                              : "bg-yellow-900/40 text-yellow-300"
                        }`}
                      >
                        {application.status}
                      </span>
                      <p className="text-gray-400 text-sm">
                        Submitted on{" "}
                        {new Date(application.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <div className="text-gray-300 mb-6">
                    {application.notes ||
                      "No notes were provided with this application."}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="text-sm text-gray-400">
                      Review this application and approve or reject to update
                      its status.
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button
                        disabled={actionLoading === application.id}
                        onClick={() =>
                          updateApplication(application.id, "approve")
                        }
                        className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-500 transition disabled:opacity-70"
                      >
                        <CheckCircle size={16} /> Approve
                      </button>
                      <button
                        disabled={actionLoading === application.id}
                        onClick={() =>
                          updateApplication(application.id, "reject")
                        }
                        className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 transition disabled:opacity-70"
                      >
                        <XCircle size={16} /> Reject
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ScaleAdmin;
