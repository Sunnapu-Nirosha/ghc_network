import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE } from "../config/api";
import { Search, Loader2, X, ArrowLeft } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AuthModal from "../components/AuthModal"; // login modal

const Solve = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [problem, setProblem] = useState("");
  const [matches, setMatches] = useState([]);
  const [rawMatchCount, setRawMatchCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [pendingSearch, setPendingSearch] = useState(false);
  const [statusMessage, setStatusMessage] = useState(
    "Enter a challenge to find your expert match.",
  );
  const relevanceThreshold = 0.5;

  const getRelevanceLabel = (score) => {
    if (score >= 0.8) return "Excellent fit";
    if (score >= 0.68) return "Strong fit";
    return "Related fit";
  };

  useEffect(() => {
    const queryText = searchParams.get("query");
    if (queryText) {
      setProblem(queryText);
      const token = localStorage.getItem("ghc_token");
      if (token) {
        performSearch();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const performSearch = async () => {
    const token = localStorage.getItem("ghc_token");
    if (!token) {
      setShowModal(true);
      return;
    }

    setLoading(true);
    setStatusMessage("Searching for the best related expert matches...");
    try {
      const response = await axios.post(
        `${API_BASE}/api/match-problem`,
        { problemDescription: problem },
        {
          headers: {
            authorization: token,
          },
        },
      );

      const found = response.data.matches || [];
      setRawMatchCount(found.length);
      const relevant = found
        .filter((match) => Number(match.score) >= relevanceThreshold)
        .sort((a, b) => Number(b.score) - Number(a.score));

      if (relevant.length > 0) {
        setMatches(relevant);
        setStatusMessage(
          `Showing ${relevant.length} top related request${
            relevant.length > 1 ? "s" : ""
          }.`,
        );
      } else if (found.length > 0) {
        const fallback = found
          .sort((a, b) => Number(b.score) - Number(a.score))
          .slice(0, 3);
        setMatches(fallback);
        setStatusMessage(
          "Showing lower confidence matches. Try rewording your challenge for stronger results.",
        );
      } else {
        setMatches([]);
        setStatusMessage("No matches found. Try a different challenge.");
      }
    } catch (err) {
      console.error("Search failed:", err?.response || err.message || err);
      if (err?.response?.status === 401) {
        setShowModal(true);
      } else {
        setStatusMessage(
          err?.response?.data?.error || "Search failed. Please try again.",
        );
      }
    }
    setLoading(false);
  };

  const handleSearch = async () => {
    if (!problem.trim()) {
      return alert("Please enter a challenge to search.");
    }

    const token = localStorage.getItem("ghc_token");
    if (!token) {
      setPendingSearch(true);
      setShowModal(true);
      return;
    }

    await performSearch();
  };
  const handleConnect = async (solver) => {
    const token = localStorage.getItem("ghc_token");
    if (!token) {
      setShowModal(true);
      return;
    }

    setLoading(true); // This shows the loading spinner on the button
    try {
      const response = await axios.post(
        `${API_BASE}/api/generate-plan`,
        {
          problem: problem, // The text from your search bar
          solverBio: solver.bio, // The expert's bio
        },
        {
          headers: {
            authorization: token,
          },
        },
      );

      setSelectedPlan({
        name: solver.name,
        text: response.data.plan,
        solverId: solver._id,
      });
    } catch (error) {
      console.error("Plan generation failed", error);
      const message =
        error?.response?.data?.error || error.message || "Unknown error";
      alert(`The Brain connection timed out: ${message}`);
    }
    setLoading(false);
  };

  const handleDecline = (solverId) => {
    setMatches(matches.filter((match) => match._id !== solverId));
    if (matches.length <= 1) {
      setStatusMessage(
        "No remaining related requests. Try rewording your challenge for new results.",
      );
    } else {
      const remaining = matches.filter((match) => match._id !== solverId);
      setStatusMessage(
        `Declined one suggestion. ${remaining.length} related request${
          remaining.length > 1 ? "s" : ""
        } remain.`,
      );
    }
  };

  const handleInitializeConnection = async () => {
    if (!selectedPlan) return;

    setLoading(true);
    try {
      const token = localStorage.getItem("ghc_token");
      const response = await axios.post(
        `${API_BASE}/api/create-project`,
        {
          solverId: selectedPlan.solverId,
          problemDescription: problem,
          solverName: selectedPlan.name,
        },
        {
          headers: {
            authorization: token,
          },
        },
      );

      // Store project context in localStorage for Dashboard
      localStorage.setItem("ghc_project_id", response.data.projectId);
      localStorage.setItem("ghc_solver_name", selectedPlan.name);

      // Navigate to Dashboard with project context
      navigate("/dashboard");
    } catch (error) {
      console.error("Project creation failed", error);
      alert("Failed to initialize connection. Please try again.");
    }
    setLoading(false);
  };
  return (
    <div className="min-h-screen bg-[#020617] text-white p-8">
      <div className="max-w-4xl mx-auto">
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

        <h2 className="text-3xl font-bold mb-8 text-cyan-400">
          Describe Your Challenge
        </h2>
        <div className="relative w-full group mb-10">
          <div className="absolute -inset-1 bg-cyan-400/10 rounded-[2rem] blur-md group-hover:bg-cyan-400/20 transition duration-500 pointer-events-none"></div>
          <div className="relative flex flex-col md:flex-row gap-4 bg-[#0f172a]/60 border border-gray-800/80 p-3 rounded-[2rem] overflow-hidden backdrop-blur-sm focus-within:border-cyan-500/40 transition-all">
            <div className="flex-1 flex items-center gap-3 px-4 py-2 md:py-0">
              <Search className="text-gray-500" size={20} />
              <input
                type="text"
                placeholder="Describe your challenge in detail (e.g., set up solar panels for village pumps)..."
                className="w-full bg-transparent outline-none text-sm text-white placeholder-gray-500"
                value={problem}
                onChange={(e) => setProblem(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleSearch()}
              />
            </div>
            <button
              onClick={handleSearch}
              disabled={loading}
              className="bg-cyan-600 hover:bg-cyan-500 text-black font-bold py-4 px-8 rounded-2xl text-xs uppercase tracking-wider transition-all duration-300 shadow-[0_0_15px_rgba(6,182,212,0.15)] flex justify-center items-center gap-2 cursor-pointer disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed"
            >
              {loading ? <Loader2 className="animate-spin" size={16} /> : <Search size={16} />}
              Search Solvers
            </button>
          </div>
        </div>

        <p className="mb-2 text-gray-400 text-sm">{statusMessage}</p>
        {rawMatchCount > matches.length && matches.length > 0 && (
          <p className="mb-8 text-gray-500 text-xs">
            Showing only the most related requests. Decline one to refine your
            list.
          </p>
        )}
        <div className="grid gap-6">
          {matches.map((match) => (
            <div
              key={match._id}
              className="group relative bg-[#0f172a]/30 border border-gray-800/80 p-8 rounded-[2rem] hover:border-cyan-500/40 grid gap-6 md:grid-cols-[1fr_auto] transition-all duration-500 hover:shadow-[0_0_30px_rgba(6,182,212,0.03)]"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 blur-3xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></div>
              
              <div className="relative z-10 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-3 mb-3">
                    <h3 className="text-2xl font-bold text-white group-hover:text-cyan-300 transition-colors tracking-tight">
                      {match.name}
                    </h3>
                    <span className="text-[9px] font-black uppercase tracking-[0.2em] bg-cyan-500/10 text-cyan-400 px-2.5 py-1 rounded-full border border-cyan-500/20">
                      {getRelevanceLabel(Number(match.score))}
                    </span>
                  </div>
                  <p className="text-gray-400 text-sm leading-relaxed mt-2">{match.bio}</p>
                </div>
                <div className="mt-6 flex flex-wrap gap-2">
                  {match.skills?.split(",").map((s, i) => (
                    <span
                      key={i}
                      className="text-[10px] bg-cyan-500/5 text-cyan-400 px-3 py-1 rounded-lg border border-cyan-500/10"
                    >
                      {s.trim()}
                    </span>
                  )) || "Expertise Undefined"}
                </div>
              </div>

              <div className="relative z-10 flex flex-row md:flex-col justify-between items-center md:items-end gap-6 border-t md:border-t-0 md:border-l border-gray-850 pt-6 md:pt-0 md:pl-8">
                <div className="bg-cyan-500/5 border border-cyan-500/10 px-5 py-4 rounded-2xl flex flex-col items-center justify-center min-w-[120px]">
                  <div className="text-3xl font-mono font-black text-cyan-400 tracking-tight">
                    {(Number(match.score) * 100).toFixed(1)}%
                  </div>
                  <p className="text-gray-500 text-[10px] uppercase tracking-wider font-semibold mt-1">
                    Match Score
                  </p>
                </div>
                <div className="flex gap-3 w-full sm:w-auto">
                  <button
                    onClick={() => handleConnect(match)}
                    className="flex-1 sm:flex-none bg-cyan-600 hover:bg-cyan-500 text-black px-6 py-3 rounded-xl font-bold uppercase tracking-wider text-[10px] transition-all duration-300 cursor-pointer shadow-[0_0_15px_rgba(6,182,212,0.1)] hover:shadow-[0_0_25px_rgba(6,182,212,0.25)]"
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => handleDecline(match._id)}
                    className="flex-1 sm:flex-none bg-transparent border border-gray-800 hover:border-gray-600 text-gray-400 hover:text-white px-6 py-3 rounded-xl font-semibold uppercase tracking-wider text-[10px] transition-all duration-300 cursor-pointer hover:bg-gray-800/30"
                  >
                    Decline
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* --- AUTHENTICATION MODAL --- */}
      {showModal && (
        <AuthModal
          onClose={() => {
            setShowModal(false);
            setPendingSearch(false);
          }}
          onSuccess={() => {
            setShowModal(false);
            if (pendingSearch) {
              setPendingSearch(false);
              performSearch();
            }
          }}
        />
      )}

      {/* --- MODAL --- */}
      {selectedPlan && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center p-6 z-50">
          <div className="bg-[#0f172a] border border-cyan-500/40 p-10 rounded-[2rem] max-w-2xl w-full">
            <h3 className="text-3xl font-bold text-cyan-400 mb-6">
              Collaboration Roadmap
            </h3>
            <p className="text-gray-500 text-xs uppercase tracking-widest mb-4">
              Partner: {selectedPlan.name}
            </p>
            <div className="text-gray-300 leading-relaxed whitespace-pre-line text-sm mb-10 pl-4 border-l-2 border-cyan-500/30">
              {selectedPlan.text}
            </div>
            <button
              onClick={handleInitializeConnection}
              className="w-full bg-cyan-600 hover:bg-cyan-500 py-4 rounded-xl font-bold text-black transition-all"
            >
              INITIALIZE CONNECTION
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Solve;
