import React, { useState, useEffect, useContext } from "react";
import axios from "axios";
import { API_BASE } from "../config/api";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext.jsx";
import {
  TrendingUp,
  Zap,
  ArrowLeft,
  BarChart3,
  Users,
  Award,
  AlertCircle,
} from "lucide-react";

const Scale = () => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [projects, setProjects] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState({
    totalProjects: 0,
    completedProjects: 0,
    activeProjects: 0,
    totalConnections: 0,
    pendingRequests: 0,
    approvedRequests: 0,
    activeBenefits: [],
  });
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    if (!user?.token) {
      navigate("/");
      return;
    }
    loadScaleData();
  }, [user?.token]);

  const loadScaleData = async () => {
    setLoading(true);
    const token = user?.token;
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const [projectsResp, programsResp, appsResp, summaryResp] =
        await Promise.all([
          axios.get(`${API_BASE}/api/projects`, {
            headers: { authorization: token },
          }),
          axios.get(`${API_BASE}/api/scale/opportunities`, {
            headers: { authorization: token },
          }),
          axios.get(`${API_BASE}/api/scale/applications`, {
            headers: { authorization: token },
          }),
          axios.get(`${API_BASE}/api/scale/summary`, {
            headers: { authorization: token },
          }),
        ]);

      const allProjects = projectsResp.data.projects || [];
      setProjects(allProjects);
      setPrograms(programsResp.data.programs || []);
      setApplications(appsResp.data.applications || []);

      const summary = summaryResp.data || {};
      setStats({
        totalProjects: summary.totalProjects ?? allProjects.length,
        completedProjects:
          summary.completedProjects ??
          allProjects.filter((p) => p.status === "Completed").length,
        activeProjects:
          summary.activeProjects ??
          allProjects.filter(
            (p) => p.status === "Active" || p.status === "In Progress",
          ).length,
        totalConnections: new Set(
          allProjects.map((p) => p.partnerId || p.partnerName),
        ).size,
        pendingRequests: summary.pendingRequests ?? 0,
        approvedRequests: summary.approvedRequests ?? 0,
        activeBenefits: summary.activeBenefits ?? [],
      });
    } catch (err) {
      console.error("Failed to load scale data:", err);
    } finally {
      setLoading(false);
    }
  };

  const applyForProgram = async (programId) => {
    if (!user?.token) {
      navigate("/");
      return;
    }

    setActionLoading(true);
    setSuccessMessage("");
    try {
      const response = await axios.post(
        `${API_BASE}/api/scale/apply`,
        { programId },
        {
          headers: { authorization: user.token },
        },
      );

      setSuccessMessage(response.data.message || "Application submitted.");
      await loadScaleData();
    } catch (err) {
      console.error("Scale application failed:", err);
      alert(
        err?.response?.data?.error ||
          "Could not submit request. Please try again.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const requestResourceAccess = async () => {
    await applyForProgram("resource-injection");
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-950 to-black text-white">
      {/* Header */}
      <div className="bg-gray-900/50 border-b border-gray-800 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/")}
              className="text-2xl font-bold tracking-tighter text-[#4de8ff] hover:opacity-80 transition-opacity mr-4 cursor-pointer"
            >
              GHC
            </button>
            <button
              onClick={() => navigate("/dashboard")}
              className="p-2 hover:bg-gray-800 rounded-lg transition-colors mr-2"
            >
              <ArrowLeft size={20} className="text-cyan-400" />
            </button>
            <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-cyan-400 flex items-center gap-2">
              <TrendingUp size={28} /> Scale Your Impact
            </h1>
          </div>
          {user?.role === "Admin" && (
            <button
              onClick={() => navigate("/scale-admin")}
              className="rounded-xl bg-cyan-600 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-500 transition"
            >
              Admin Review Panel
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 py-12">
        {loading ? (
          <div className="flex items-center justify-center h-96">
            <p className="text-gray-400">Loading your impact metrics...</p>
          </div>
        ) : (
          <div className="space-y-8">
            {successMessage && (
              <div className="rounded-3xl border border-cyan-500/20 bg-cyan-500/5 p-4 text-cyan-200">
                {successMessage}
              </div>
            )}
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-gradient-to-br from-cyan-600/20 to-cyan-600/5 border border-cyan-600/30 rounded-lg p-6">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-gray-400 text-sm">Total Projects</p>
                  <BarChart3 size={20} className="text-cyan-400" />
                </div>
                <p className="text-3xl font-bold text-cyan-400">
                  {stats.totalProjects}
                </p>
              </div>

              <div className="bg-gradient-to-br from-green-600/20 to-green-600/5 border border-green-600/30 rounded-lg p-6">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-gray-400 text-sm">Completed</p>
                  <Award size={20} className="text-green-400" />
                </div>
                <p className="text-3xl font-bold text-green-400">
                  {stats.completedProjects}
                </p>
              </div>

              <div className="bg-gradient-to-br from-blue-600/20 to-blue-600/5 border border-blue-600/30 rounded-lg p-6">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-gray-400 text-sm">In Progress</p>
                  <Zap size={20} className="text-blue-400" />
                </div>
                <p className="text-3xl font-bold text-blue-400">
                  {stats.activeProjects}
                </p>
              </div>

              <div className="bg-gradient-to-br from-purple-600/20 to-purple-600/5 border border-purple-600/30 rounded-lg p-6">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-gray-400 text-sm">Collaborators</p>
                  <Users size={20} className="text-purple-400" />
                </div>
                <p className="text-3xl font-bold text-purple-400">
                  {stats.totalConnections}
                </p>
              </div>
            </div>

            {stats.activeBenefits?.length > 0 && (
              <div className="mt-8 rounded-3xl border border-green-600/30 bg-green-900/10 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-2xl font-bold text-green-300">
                      Active Scale Benefits
                    </h2>
                    <p className="text-sm text-gray-400">
                      Rewards unlocked from approved scale programs.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {stats.activeBenefits.map((benefit) => (
                    <div
                      key={benefit.programId}
                      className="rounded-2xl border border-green-500/20 bg-black/40 p-4"
                    >
                      <p className="text-sm text-gray-400">{benefit.title}</p>
                      <span className="inline-flex mt-3 rounded-full bg-green-700/20 px-3 py-1 text-xs font-semibold text-green-200">
                        Active
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Scaling Options */}
            <div className="grid md:grid-cols-2 gap-6 mt-12">
              {programs.length > 0 ? (
                programs.map((program) => (
                  <div
                    key={program.id}
                    className="bg-gray-900/40 border border-gray-800 rounded-xl p-8 hover:border-cyan-500/50 transition-colors"
                  >
                    <div className="flex items-start gap-4 mb-6">
                      <div className="h-12 w-12 rounded-full bg-cyan-500/10 flex items-center justify-center text-cyan-400">
                        <Zap size={24} />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <h3 className="text-xl font-bold mb-2">
                              {program.title}
                            </h3>
                            <p className="text-sm text-gray-400">
                              {program.tagline}
                            </p>
                          </div>
                          {(program.active || program.applicationStatus) && (
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                program.active
                                  ? "bg-green-700/20 text-green-200"
                                  : program.applicationStatus === "Pending"
                                    ? "bg-yellow-700/20 text-yellow-200"
                                    : program.applicationStatus === "Rejected"
                                      ? "bg-red-700/20 text-red-200"
                                      : "bg-blue-700/20 text-blue-200"
                              }`}
                            >
                              {program.active
                                ? "Activated"
                                : program.applicationStatus === "Pending"
                                  ? "Pending"
                                  : program.applicationStatus === "Rejected"
                                    ? "Rejected"
                                    : ""}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3 mb-4 text-sm text-gray-300">
                      {program.benefits.map((benefit) => (
                        <div key={benefit} className="flex items-start gap-3">
                          <span className="text-cyan-400 mt-1">✓</span>
                          <p>{benefit}</p>
                        </div>
                      ))}
                      {!program.eligible && (
                        <p className="text-xs text-yellow-300 mt-2">
                          {program.eligibilityMessage}
                        </p>
                      )}
                    </div>

                    <button
                      onClick={() => applyForProgram(program.id)}
                      disabled={
                        actionLoading ||
                        program.active ||
                        program.hasPendingApplication
                      }
                      className={`w-full px-4 py-3 rounded-lg font-bold transition-colors ${
                        program.active || program.hasPendingApplication
                          ? "bg-gray-700 text-gray-400 cursor-not-allowed"
                          : program.eligible
                            ? "bg-cyan-600 hover:bg-cyan-500"
                            : "bg-gray-700 text-gray-400 cursor-not-allowed"
                      } disabled:cursor-not-allowed disabled:opacity-70`}
                    >
                      {actionLoading
                        ? "Submitting..."
                        : program.active
                          ? "Activated"
                          : program.hasPendingApplication
                            ? "Pending Review"
                            : program.wasRejected
                              ? "Reapply"
                              : program.actionLabel}
                    </button>
                  </div>
                ))
              ) : (
                <div className="md:col-span-2 bg-gray-900/40 border border-gray-800 rounded-xl p-8">
                  <p className="text-gray-400">
                    Loading scale programs — your scaling opportunities will
                    appear here soon.
                  </p>
                </div>
              )}
            </div>

            {/* Recent Projects */}
            {projects.length > 0 && (
              <div className="mt-12">
                <h2 className="text-2xl font-bold mb-6 text-cyan-400">
                  Recent Projects
                </h2>
                <div className="space-y-3">
                  {projects.slice(0, 5).map((project) => (
                    <div
                      key={project._id}
                      className="bg-gray-800/30 border border-gray-700 rounded-lg p-4 flex justify-between items-center hover:border-cyan-600/50 transition-colors"
                    >
                      <div className="flex-1">
                        <h3 className="font-bold text-white line-clamp-1">
                          {project.title}
                        </h3>
                        <p className="text-sm text-gray-400">
                          with {project.partnerName}
                        </p>
                      </div>
                      <span
                        className={`px-3 py-1 rounded text-xs font-bold ${
                          project.status === "Completed"
                            ? "bg-green-900/30 text-green-300"
                            : project.status === "In Progress"
                              ? "bg-blue-900/30 text-blue-300"
                              : "bg-yellow-900/30 text-yellow-300"
                        }`}
                      >
                        {project.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Scale Applications */}
            <div className="mt-12 bg-gray-900/30 border border-gray-800 rounded-3xl p-8">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-cyan-400">
                    Scale Applications
                  </h2>
                  <p className="text-sm text-gray-400">
                    Track scale program requests you have submitted.
                  </p>
                </div>
                <div className="text-right text-sm text-gray-400">
                  <div>Pending: {stats.pendingRequests}</div>
                  <div>Approved: {stats.approvedRequests}</div>
                </div>
              </div>
              {applications.length > 0 ? (
                <div className="space-y-4">
                  {applications.map((application) => (
                    <div
                      key={application.id}
                      className="bg-black/40 border border-gray-800 rounded-2xl p-4"
                    >
                      <div className="flex justify-between items-start gap-4 mb-3">
                        <div>
                          <h3 className="text-white font-bold">
                            {application.programTitle}
                          </h3>
                          <p className="text-gray-400 text-sm mt-1">
                            Submitted on{" "}
                            {new Date(
                              application.createdAt,
                            ).toLocaleDateString()}
                          </p>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold ${
                            application.status === "Approved"
                              ? "bg-green-900/40 text-green-300"
                              : application.status === "Rejected"
                                ? "bg-red-900/40 text-red-300"
                                : "bg-yellow-900/40 text-yellow-300"
                          }`}
                        >
                          {application.status}
                        </span>
                      </div>
                      <p className="text-gray-300 text-sm">
                        {application.notes || "No additional notes submitted."}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-gray-700 p-6 text-gray-400 text-sm">
                  No scale applications yet. Select a program above to apply.
                </div>
              )}
            </div>

            {/* Info Banner */}
            <div className="bg-blue-900/20 border border-blue-600/30 rounded-lg p-6 flex gap-4 items-start">
              <AlertCircle
                size={20}
                className="text-blue-400 flex-shrink-0 mt-1"
              />
              <div>
                <h3 className="font-bold text-white mb-2">Scale Your Impact</h3>
                <p className="text-sm text-gray-300">
                  Scale programs are now linked to your project activity.
                  Complete projects, collaborate with partners, and unlock
                  relevant growth opportunities based on your real work.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Scale;
