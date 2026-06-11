import React, { useMemo, useState, useEffect, useContext } from "react";
import axios from "axios";
import { API_BASE, authHeaders } from "../config/api";
import { useProjectChat } from "../hooks/useProjectChat";
import {
  MessageSquare,
  Shield,
  CheckCircle,
  Zap,
  ArrowLeft,
  User,
  TrendingUp,
  Clock,
  Eye,
  EyeOff,
  Plus,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext.jsx";

// Seeker Dashboard View Component
const SeekerDashboard = ({ activeRoadmaps, matchedSolvers }) => (
  <div className="space-y-8">
    {/* Active Roadmaps */}
    <div className="bg-gray-900/40 border border-gray-800 rounded-[2rem] p-8">
      <h3 className="text-xl font-bold text-cyan-400 mb-6 flex items-center gap-2">
        <Zap size={20} /> Active Roadmaps
      </h3>
      <div className="space-y-4">
        {activeRoadmaps.map((roadmap) => (
          <div
            key={roadmap.id}
            className="bg-black/40 border border-gray-800 p-4 rounded-xl flex justify-between items-center"
          >
            <div>
              <h4 className="font-bold text-white">{roadmap.title}</h4>
              <p className="text-gray-400 text-sm">
                Partner: {roadmap.partner}
              </p>
            </div>
            <span className="text-cyan-400 text-sm font-bold">
              {roadmap.status}
            </span>
          </div>
        ))}
      </div>
    </div>

    {/* Matched Solvers History */}
    <div className="bg-gray-900/40 border border-gray-800 rounded-[2rem] p-8">
      <h3 className="text-xl font-bold text-cyan-400 mb-6 flex items-center gap-2">
        <TrendingUp size={20} /> Matched Solvers
      </h3>
      <div className="space-y-4">
        {matchedSolvers.map((solver, index) => (
          <div
            key={index}
            className="bg-black/40 border border-gray-800 p-4 rounded-xl flex justify-between items-center"
          >
            <div>
              <h4 className="font-bold text-white">{solver.name}</h4>
              <p className="text-gray-400 text-sm">{solver.expertise}</p>
            </div>
            <div className="text-cyan-400 font-mono font-bold">
              {solver.score}%
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

// Solver Dashboard View Component
const SolverDashboard = ({
  profileVisible,
  toggleProfileVisibility,
  incomingRequests,
  acceptRequest,
  rejectRequest,
}) => (
  <div className="space-y-8">
    {/* Profile Visibility Toggle */}
    <div className="bg-gray-900/40 border border-gray-800 rounded-[2rem] p-8 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 blur-2xl rounded-full"></div>
      <h3 className="text-xl font-bold text-cyan-400 mb-6 flex items-center gap-2">
        <User size={20} className="text-cyan-400" /> Solver Profile Control
      </h3>
      <div className="bg-black/30 border border-gray-800/60 p-6 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
        <div className="flex items-center gap-4">
          <div className="relative flex-shrink-0">
            <span className={`absolute inline-flex h-3 w-3 rounded-full opacity-75 animate-ping ${profileVisible ? "bg-emerald-400" : "bg-rose-400"}`}></span>
            <span className={`relative inline-flex rounded-full h-3 w-3 ${profileVisible ? "bg-emerald-500" : "bg-rose-500"}`}></span>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="text-white font-bold tracking-tight">Profile Visibility</p>
              <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full ${profileVisible ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-rose-500/10 text-rose-400 border border-rose-500/20"}`}>
                {profileVisible ? "Active & Visible" : "Hidden"}
              </span>
            </div>
            <p className="text-gray-400 text-sm mt-1.5 leading-relaxed">
              {profileVisible
                ? "Your expert profile is live and discoverable via AI matching."
                : "Your profile is private. Seekers cannot discover your talent right now."}
            </p>
          </div>
        </div>
        <button
          onClick={toggleProfileVisibility}
          className={`w-full sm:w-auto px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer border ${
            profileVisible
              ? "bg-transparent border-rose-500/30 hover:border-rose-500 text-rose-400 hover:bg-rose-500/10"
              : "bg-cyan-600 hover:bg-cyan-500 border-cyan-500 text-black shadow-[0_0_15px_rgba(6,182,212,0.15)]"
          }`}
        >
          {profileVisible ? (
            <>
              <EyeOff size={16} /> Hide Profile
            </>
          ) : (
            <>
              <Eye size={16} /> Show Profile
            </>
          )}
        </button>
      </div>
    </div>

    {/* Incoming Requests */}
    <div className="bg-gray-900/40 border border-gray-800 rounded-[2rem] p-8">
      <h3 className="text-xl font-bold text-cyan-400 mb-6 flex items-center gap-2">
        <Clock size={20} /> Incoming Alignment Requests
      </h3>
      <div className="space-y-4">
        {incomingRequests.map((request) => (
          <div
            key={request.id}
            className="bg-black/40 border border-gray-800 p-4 rounded-xl"
          >
            <div className="flex justify-between items-start mb-2">
              <h4 className="font-bold text-white">{request.seeker}</h4>
              <div className="text-cyan-400 font-mono font-bold">
                {request.score}%
              </div>
            </div>
            <p className="text-gray-400 text-sm mb-4">{request.problem}</p>
            <div className="flex gap-2">
              <button
                onClick={() => acceptRequest(request.id)}
                className="bg-cyan-600 hover:bg-cyan-500 px-4 py-2 rounded-lg font-bold text-black text-sm transition-colors"
              >
                Accept
              </button>
              <button
                onClick={() => rejectRequest(request.id)}
                className="bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded-lg font-bold text-white text-sm transition-colors"
              >
                Decline
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [input, setInput] = useState("");
  const [profileVisible, setProfileVisible] = useState(true);
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const messagesEndRef = React.useRef(null);
  const { messages, sendMessage, connected } = useProjectChat(
    selectedProject?._id,
    user?.token,
  );

  const loadProjects = async () => {
    const token = localStorage.getItem("ghc_token");
    if (!token || !user) return;
    setProjectsLoading(true);
    try {
      const response = await axios.get(`${API_BASE}/api/projects`, {
        headers: { authorization: token },
      });
      const loadedProjects = response.data.projects || [];
      setProjects(loadedProjects);

      const rememberedProjectId = localStorage.getItem("ghc_project_id");
      const rememberedProject = loadedProjects.find(
        (project) => project._id === rememberedProjectId,
      );

      setSelectedProject((current) => {
        if (current) {
          const updated = loadedProjects.find((project) => project._id === current._id);
          if (updated) return updated;
        }
        if (rememberedProject) {
          return rememberedProject;
        }
        return loadedProjects[0] || null;
      });
    } catch (error) {
      console.error("Failed to load projects:", error);
    }
    setProjectsLoading(false);
  };

  useEffect(() => {
    loadProjects();
  }, [user]);

  useEffect(() => {
    const loadProfile = async () => {
      if (!user?.token) return;
      try {
        const response = await axios.get(`${API_BASE}/api/profile`, {
          headers: authHeaders(user.token),
        });
        setProfileVisible(response.data.isVisible ?? true);
      } catch (error) {
        console.error("Failed to load profile visibility:", error);
      }
    };

    loadProfile();
  }, [user]);

  const activeRoadmaps = useMemo(() => {
    if (!user || user.role !== "Seeker") return [];
    return projects
      .filter((project) => project.seekerId?.toString() === user.id)
      .map((project) => ({
        id: project._id,
        title: project.title,
        partner: project.partnerName,
        status: project.status || "Active",
      }));
  }, [projects, user]);

  const matchedSolvers = useMemo(() => {
    if (!user || user.role !== "Seeker") return [];
    return projects
      .filter((project) => project.seekerId?.toString() === user.id)
      .map((project) => ({
        name: project.partnerName,
        expertise: project.description || "Expertise not specified",
        score: 90,
      }));
  }, [projects, user]);

  const incomingRequests = useMemo(() => {
    if (!user || user.role !== "Solver") return [];
    return projects
      .filter((project) => project.solverId?.toString() === user.id && project.status === "Pending")
      .map((project) => ({
        id: project._id,
        seeker: project.partnerName,
        problem: project.description,
        score: 90,
      }));
  }, [projects, user]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!input.trim()) return;
    if (!selectedProject) {
      return alert("Select a project first to continue the conversation.");
    }

    if (selectedProject.status === "Pending") {
      return alert(
        "This collaboration is still pending acceptance. Wait for the solver to accept before chatting.",
      );
    }

    try {
      await sendMessage(input);
      setInput("");
    } catch (error) {
      console.error("Failed to send message:", error);
      alert("Could not send message. Try again.");
    }
  };

  const acceptRequest = async (projectId) => {
    try {
      const token = localStorage.getItem("ghc_token");
      await axios.post(
        `${API_BASE}/api/projects/${projectId}/accept`,
        {},
        {
          headers: {
            authorization: token,
          },
        },
      );
      await loadProjects();
    } catch (error) {
      console.error("Failed to accept request:", error);
      alert("Could not accept the request. Please try again.");
    }
  };

  const rejectRequest = async (projectId) => {
    try {
      const token = localStorage.getItem("ghc_token");
      await axios.post(
        `${API_BASE}/api/projects/${projectId}/reject`,
        { reason: "Declined by solver" },
        {
          headers: {
            authorization: token,
          },
        },
      );
      await loadProjects();
    } catch (error) {
      console.error("Failed to reject request:", error);
      alert("Could not reject the request. Please try again.");
    }
  };

  const completeProject = async (projectId) => {
    try {
      const token = localStorage.getItem("ghc_token");
      await axios.post(
        `${API_BASE}/api/projects/${projectId}/complete`,
        {},
        {
          headers: {
            authorization: token,
          },
        },
      );
      await loadProjects();
    } catch (error) {
      console.error("Failed to complete project:", error);
      alert("Could not complete the project. Please try again.");
    }
  };

  const toggleProfileVisibility = async () => {
    const updatedVisibility = !profileVisible;
    setProfileVisible(updatedVisibility);

    try {
      const token = localStorage.getItem("ghc_token");
      await axios.put(
        `${API_BASE}/api/update-profile`,
        { isVisible: updatedVisibility },
        {
          headers: {
            authorization: token,
          },
        },
      );
    } catch (error) {
      console.error("Failed to update profile visibility:", error);
      setProfileVisible(!updatedVisibility);
      alert("Could not update profile visibility. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-white p-8 font-sans">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-12">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/")}
              className="text-2xl font-bold tracking-tighter text-[#4de8ff] hover:opacity-80 transition-opacity mr-2 cursor-pointer"
            >
              GHC
            </button>
            <div className="h-6 w-px bg-gray-800"></div>
            <button
              onClick={() => navigate("/solve")}
              className="flex items-center gap-2 text-gray-400 hover:text-cyan-400 transition-colors group cursor-pointer"
            >
              <ArrowLeft
                size={18}
                className="group-hover:-translate-x-1 transition-transform"
              />
              <span className="text-xs font-bold uppercase tracking-widest">
                Back to Matches
              </span>
            </button>
            <div className="h-6 w-px bg-gray-800"></div>
            <div className="flex items-center gap-2">
              <User size={16} className="text-cyan-400" />
              <span className="text-sm font-bold text-cyan-400">
                {user?.name || "User"} ({user?.role})
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {user?.role === "Solver" && (
              <button
                onClick={() => navigate("/profile")}
                className="bg-cyan-600 hover:bg-cyan-500 px-4 py-2 rounded-lg font-bold text-black text-sm transition-colors flex items-center gap-2"
              >
                <Plus size={16} />
                Edit Profile
              </button>
            )}
            <div className="flex items-center gap-3 bg-cyan-500/10 border border-cyan-500/20 px-4 py-2 rounded-full">
              <Shield size={14} className="text-cyan-400" />
              <span className="text-[10px] font-black uppercase tracking-widest text-cyan-400">
                Secure Project Environment
              </span>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Workspace */}
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-gray-900/40 border border-gray-800 rounded-[2rem] p-10 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/5 blur-[80px] rounded-full"></div>
              <h2 className="text-4xl font-bold mb-4 tracking-tight">
                {user?.role === "Seeker" ? "Your Projects" : "Your Workspace"}
              </h2>
              <p className="text-gray-400 mb-8 max-w-lg">
                {user?.role === "Seeker"
                  ? "Manage your active collaborations and track solver matches."
                  : "Review incoming requests and manage your expert profile."}
              </p>

              {/* Role-specific Dashboard Content */}
              {user?.role === "Seeker" ? (
                <SeekerDashboard
                  activeRoadmaps={activeRoadmaps}
                  matchedSolvers={matchedSolvers}
                />
              ) : (
                <SolverDashboard
                  profileVisible={profileVisible}
                  toggleProfileVisibility={toggleProfileVisibility}
                  incomingRequests={incomingRequests}
                  acceptRequest={acceptRequest}
                  rejectRequest={rejectRequest}
                />
              )}
            </div>

            {/* Chat Workspace */}
            <div className="bg-gray-900/40 border border-gray-800 rounded-[2rem] p-6">
              <h3 className="text-xl font-bold text-cyan-400 mb-4 flex items-center gap-2">
                <MessageSquare size={20} /> Collaboration Chat
              </h3>
              {selectedProject ? (
                <p className="text-sm text-gray-400 mb-6">
                  Project:{" "}
                  <span className="text-white">{selectedProject.title}</span>{" "}
                  with{" "}
                  <span className="text-cyan-300">
                    {selectedProject.partnerName}
                  </span>
                </p>
              ) : (
                <p className="text-sm text-gray-400 mb-6">
                  Select a project from the sidebar to open its chat room.
                </p>
              )}
              <div className="bg-black/40 border border-gray-800 rounded-2xl p-6 h-64 flex flex-col justify-end">
                <div className="flex-1 overflow-y-auto mb-4 space-y-4 pr-2 custom-scrollbar">
                  {messages.length === 0 ? (
                    <div className="bg-cyan-500/10 border border-cyan-500/20 p-4 rounded-xl">
                      <p className="text-[10px] text-cyan-400 font-black uppercase mb-2">
                        System AI Intelligence
                      </p>
                      <p className="text-xs text-gray-300 italic leading-relaxed">
                        "Welcome to your secure project room. Start
                        collaborating with your matched partner."
                      </p>
                    </div>
                  ) : (
                    messages.map((msg, index) => (
                      <div
                        key={msg._id || index}
                        className={`flex ${msg.sender === user?.role
                            ? "justify-end"
                            : "justify-start"
                          }`}
                      >
                        <div
                          className={`max-w-[80%] p-3 rounded-2xl text-sm ${msg.sender === user?.role
                              ? "bg-cyan-600 text-black font-medium"
                              : "bg-gray-800 text-gray-200 border border-gray-700"
                            }`}
                        >
                          <p className="text-[10px] font-bold mb-1 opacity-70">
                            {msg.sender === "Seeker" ? "Seeker" : "Solver"}
                          </p>
                          {msg.text}
                        </div>
                      </div>
                    ))
                  )}
                  <div ref={messagesEndRef} />
                </div>
                <div className="flex gap-4">
                  <input
                    className="flex-1 bg-gray-900/50 border border-gray-800 p-3 rounded-xl outline-none focus:border-cyan-500/50 disabled:cursor-not-allowed disabled:opacity-50"
                    placeholder={
                      selectedProject?.status === "Pending"
                        ? "Waiting for acceptance..."
                        : "Send a message..."
                    }
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
                    disabled={selectedProject?.status === "Pending"}
                  />
                  <button
                    onClick={handleSendMessage}
                    disabled={selectedProject?.status === "Pending"}
                    className="bg-cyan-600 hover:bg-cyan-500 px-6 rounded-xl font-bold text-black transition-colors disabled:bg-gray-700 disabled:text-gray-300"
                  >
                    Send
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Project Sidebar */}
          <div className="bg-gray-900/40 border border-gray-800 rounded-[2rem] p-8">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-500 mb-8 flex items-center gap-2">
              <Zap size={14} className="text-cyan-400" /> My Projects
            </h3>
            {projectsLoading ? (
              <p className="text-gray-400">Loading projects...</p>
            ) : projects.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-700 p-6 text-gray-400 text-sm">
                No active projects yet. Start a match from the Solve page to
                create your first collaboration.
              </div>
            ) : (
              <div className="space-y-4">
                {projects.map((project) => (
                  <button
                    key={project._id}
                    onClick={() => {
                      setSelectedProject(project);
                      localStorage.setItem("ghc_project_id", project._id);
                    }}
                    className={`w-full text-left p-4 rounded-2xl border transition-all ${selectedProject?._id === project._id
                        ? "border-cyan-500 bg-cyan-500/10"
                        : "border-gray-800 bg-black/40 hover:border-gray-600"
                      }`}
                  >
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <p className="font-bold text-white text-sm">
                          {project.partnerName}
                        </p>
                        <p className="text-gray-400 text-xs mt-1">
                          {project.title}
                        </p>
                      </div>
                      <span className="text-[10px] uppercase tracking-[0.2em] text-gray-500">
                        {project.status || "Active"}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {selectedProject && (
              <div className="mt-8 bg-black/30 border border-cyan-500/20 rounded-3xl p-6">
                <h4 className="text-sm text-cyan-400 uppercase tracking-[0.2em] mb-3">
                  Selected Project
                </h4>
                <p className="text-white font-bold mb-1">
                  {selectedProject.title}
                </p>
                <p className="text-gray-400 text-sm mb-4">
                  Partner: {selectedProject.partnerName}
                </p>

                {selectedProject.status === "In Progress" && (
                  <button
                    onClick={() => completeProject(selectedProject._id)}
                    className="w-full mb-6 bg-green-600 hover:bg-green-500 py-3 rounded-xl text-xs font-bold text-black transition-all uppercase tracking-wider"
                  >
                    Mark as Completed
                  </button>
                )}

                <RoadmapStep
                  num="01"
                  title="Initial Consultation"
                  status={selectedProject.status === "Completed" ? "Completed" : (selectedProject.status || "In Progress")}
                  active={true}
                />
                <RoadmapStep
                  num="02"
                  title="Technical Review"
                  status={selectedProject.status === "Completed" ? "Completed" : "Locked"}
                  active={selectedProject.status === "Completed"}
                />
                <RoadmapStep
                  num="03"
                  title="Implementation"
                  status={selectedProject.status === "Completed" ? "Completed" : "Locked"}
                  active={selectedProject.status === "Completed"}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const RoadmapStep = ({ num, title, status, active }) => (
  <div className={`flex gap-4 ${active ? "opacity-100" : "opacity-30"}`}>
    <div
      className={`w-10 h-10 rounded-xl border flex items-center justify-center font-mono font-bold ${active ? "border-cyan-500 bg-cyan-500/10 text-cyan-400" : "border-gray-800 text-gray-600"}`}
    >
      {num}
    </div>
    <div>
      <h4 className="font-bold text-sm tracking-tight">{title}</h4>
      <p className="text-[10px] font-black uppercase tracking-widest text-cyan-500 mt-1">
        {status}
      </p>
    </div>
  </div>
);

export default Dashboard;
