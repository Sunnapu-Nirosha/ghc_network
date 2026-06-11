import React, { useState, useContext } from "react";
import {
  Search,
  Lightbulb,
  Settings,
  Rocket,
  Facebook,
  Twitter,
  Instagram,
  Github,
  ChevronRight,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import AuthModal from "../components/AuthModal";
import { AuthContext } from "../context/AuthContext.jsx";

const Landing = () => {
  const [query, setQuery] = useState("");
  const [showAuth, setShowAuth] = useState(false);
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleConnect = () => {
    navigate(`/solve?query=${encodeURIComponent(query)}`);
  };

  return (
    <div className="min-h-screen bg-[#020617] text-white font-sans selection:bg-cyan-500/30 overflow-x-hidden">
      {/* Neural Network Background Effect */}
      <div
        className="absolute inset-0 z-0 opacity-10 pointer-events-none"
        style={{
          backgroundImage: "radial-gradient(#38bdf8 0.5px, transparent 0.5px)",
          backgroundSize: "30px 30px",
        }}
      ></div>
      <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-cyan-500/10 blur-[120px] rounded-full z-0"></div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-12">
        {/* Navbar */}
        <nav className="flex justify-between items-center py-8">
          <div className="flex items-center gap-3">
            <div className="text-2xl font-bold tracking-tighter text-[#4de8ff]">
              GHC
            </div>
            <span className="hidden md:block text-[10px] uppercase tracking-[0.3em] text-gray-500 mt-1">
              Global Human Connector (GHC)
            </span>
          </div>
          <div className="flex items-center gap-3">
            {user ? (
              <>
                <button
                  onClick={() => navigate("/dashboard")}
                  className="bg-transparent border border-[#4de8ff] text-[#4de8ff] px-4 py-2 rounded text-xs font-bold hover:bg-[#4de8ff]/20 transition-all"
                >
                  Dashboard
                </button>
                {user.role === "Admin" && (
                  <button
                    onClick={() => navigate("/scale-admin")}
                    className="bg-transparent border border-amber-400 text-amber-300 px-4 py-2 rounded text-xs font-bold hover:bg-amber-400/20 transition-all"
                  >
                    Admin
                  </button>
                )}
                <button
                  onClick={() => {
                    logout();
                    navigate("/");
                  }}
                  className="bg-[#4de8ff] text-black px-4 py-2 rounded text-xs font-bold hover:bg-cyan-400 transition-all"
                >
                  Logout
                </button>
              </>
            ) : (
              <button
                onClick={() => setShowAuth(true)}
                className="bg-transparent border border-[#4de8ff] text-[#4de8ff] px-5 py-2 rounded text-xs font-bold hover:bg-[#4de8ff] hover:text-black transition-all"
              >
                Sign Up / Login
              </button>
            )}
          </div>
        </nav>

        {/* Hero Section */}
        <header className="flex flex-col items-center text-center mt-12 mb-20">
          <h1 className="text-5xl md:text-7xl font-bold mb-6 tracking-tight">
            The World is Now <span className="text-[#4de8ff]">One Brain</span>
          </h1>
          <p className="max-w-xl text-gray-400 text-lg mb-10 leading-relaxed">
            Connect your problems to global solvers and your skills to
            world-changing ideas. Instantly.
          </p>

          {/* Glowing Search Bar */}
          <div className="relative w-full max-w-2xl group">
            <div className="absolute -inset-1 bg-cyan-400/20 rounded-full blur-md group-hover:bg-cyan-400/40 transition duration-500"></div>
            <div className="relative flex items-center bg-[#0f172a] border border-gray-700 rounded-full overflow-hidden">
              <Search className="ml-6 text-gray-500" size={20} />
              <input
                type="text"
                placeholder="What do you need or what can you do?"
                className="w-full bg-transparent py-5 px-4 outline-none text-sm text-white placeholder-gray-500"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button
                onClick={handleConnect}
                className="bg-[#1e40af] text-[#4de8ff] font-bold py-3 px-8 m-1.5 rounded-full text-xs hover:bg-blue-700 transition-all border border-cyan-500/30"
              >
                Connect Me
              </button>
            </div>
          </div>
        </header>

        {/* Live Connections Grid */}
        <section className="mb-24">
          <h3 className="text-[10px] font-bold tracking-[0.3em] text-gray-500 uppercase mb-8">
            Live Connections
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <ActionCard
              to="/solve"
              title="Solve"
              Icon={Lightbulb}
              desc="Post a problem, get an AI-orchestrated team learn."
            />
            <ActionCard
              to="/share"
              title="Share"
              Icon={Settings}
              desc="Post skills, get invited to high-impact projects."
            />
            <ActionCard
              to="/scale"
              title="Scale"
              Icon={Rocket}
              desc="Turn ideas into global movement and resource networks."
            />
          </div>
        </section>

        {/* How It Works Section */}
        <section className="border-t border-gray-800/80 pt-20 pb-24 relative text-center">
          <div className="flex flex-col items-center mb-16">
            <h3 className="text-[10px] font-bold tracking-[0.4em] text-cyan-400 uppercase mb-3 bg-cyan-950/40 border border-cyan-800/50 px-4 py-1.5 rounded-full">
              Orchestration Flow
            </h3>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-white mt-2">
              How The Network Works
            </h2>
          </div>

          <div className="flex flex-col md:flex-row justify-center items-start gap-12 md:gap-4 relative z-10 max-w-5xl mx-auto">
            {/* Step 1 */}
            <div className="flex-1 flex flex-col items-center group">
              <div className="w-14 h-14 rounded-full bg-cyan-950/40 border-2 border-cyan-500/30 flex items-center justify-center font-mono font-bold text-cyan-400 text-lg shadow-[0_0_15px_rgba(6,182,212,0.15)] group-hover:border-cyan-400 group-hover:text-white transition-all duration-300">
                01
              </div>
              <h4 className="text-lg font-bold text-white mt-6 mb-2 tracking-tight group-hover:text-cyan-300 transition-colors">
                State Your Challenge
              </h4>
              <p className="text-gray-450 text-xs max-w-[240px] leading-relaxed">
                Enter your problem in plain language. Our AI translates the concept to match the expertise vectors of global solvers.
              </p>
            </div>

            {/* Connector Line 1 */}
            <div className="hidden md:block w-20 h-[1px] border-t border-dashed border-cyan-500/30 mt-7 self-start"></div>

            {/* Step 2 */}
            <div className="flex-1 flex flex-col items-center group">
              <div className="w-14 h-14 rounded-full bg-cyan-950/40 border-2 border-cyan-500/30 flex items-center justify-center font-mono font-bold text-cyan-400 text-lg shadow-[0_0_15px_rgba(6,182,212,0.15)] group-hover:border-cyan-400 group-hover:text-white transition-all duration-300">
                02
              </div>
              <h4 className="text-lg font-bold text-white mt-6 mb-2 tracking-tight group-hover:text-cyan-300 transition-colors">
                Semantic Match
              </h4>
              <p className="text-gray-400 text-xs max-w-[240px] leading-relaxed">
                The GHC brain evaluates concept compatibility (not just keywords) and generates a custom 3-step action roadmap.
              </p>
            </div>

            {/* Connector Line 2 */}
            <div className="hidden md:block w-20 h-[1px] border-t border-dashed border-cyan-500/30 mt-7 self-start"></div>

            {/* Step 3 */}
            <div className="flex-1 flex flex-col items-center group">
              <div className="w-14 h-14 rounded-full bg-cyan-950/40 border-2 border-cyan-500/30 flex items-center justify-center font-mono font-bold text-cyan-400 text-lg shadow-[0_0_15px_rgba(6,182,212,0.15)] group-hover:border-cyan-400 group-hover:text-white transition-all duration-300">
                03
              </div>
              <h4 className="text-lg font-bold text-white mt-6 mb-2 tracking-tight group-hover:text-cyan-300 transition-colors">
                Co-Create & Scale
              </h4>
              <p className="text-gray-450 text-xs max-w-[240px] leading-relaxed">
                Open secure chat spaces, deliver milestones, and apply for resource boosts to scale your project worldwide.
              </p>
            </div>
          </div>
        </section>

        {/* Footer Section */}
        <footer className="border-t border-gray-800/80 pt-16 pb-12 grid grid-cols-1 md:grid-cols-5 gap-12 text-xs text-gray-500 relative z-10">
          <div className="md:col-span-2 space-y-4">
            <div className="text-2xl font-bold tracking-tighter text-[#4de8ff]">
              GHC
            </div>
            <p className="text-gray-400 max-w-sm leading-relaxed">
              Global Human Connector is the AI-driven synapse linking local problems with international experts. Build relationships, complete projects, and scale your impact.
            </p>
          </div>
          <div>
            <h4 className="font-bold text-white mb-6 uppercase tracking-wider text-[10px] text-cyan-400">About</h4>
            <ul className="space-y-3">
              <li className="hover:text-cyan-400 cursor-pointer transition-colors">Our Mission</li>
              <li className="hover:text-cyan-400 cursor-pointer transition-colors">Global Network</li>
              <li className="hover:text-cyan-400 cursor-pointer transition-colors">Team & Partners</li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-white mb-6 uppercase tracking-wider text-[10px] text-cyan-400">Legal</h4>
            <ul className="space-y-3">
              <li className="hover:text-cyan-400 cursor-pointer transition-colors">Privacy Policy</li>
              <li className="hover:text-cyan-400 cursor-pointer transition-colors">Terms of Service</li>
              <li className="hover:text-cyan-400 cursor-pointer transition-colors">Security Details</li>
            </ul>
          </div>
          <div className="flex flex-col items-start md:items-end justify-between gap-6">
            <div className="flex gap-4">
              <Facebook
                size={18}
                className="hover:text-cyan-400 cursor-pointer transition-colors"
              />
              <Twitter
                size={18}
                className="hover:text-cyan-400 cursor-pointer transition-colors"
              />
              <Instagram
                size={18}
                className="hover:text-cyan-400 cursor-pointer transition-colors"
              />
              <Github
                size={18}
                className="hover:text-cyan-400 cursor-pointer transition-colors"
              />
            </div>
            <p className="text-left md:text-right text-gray-500">© 2026 Global Human Connector.<br className="md:hidden" /> All Rights Reserved.</p>
          </div>
        </footer>
        {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
      </div>
    </div>
  );
};

const ActionCard = ({ title, Icon, desc, to }) => (
  <Link
    to={to}
    className="group relative block bg-[#0f172a]/40 border border-gray-800 p-10 rounded-[32px] hover:border-[#4de8ff]/50 transition-all duration-500"
  >
    <div className="absolute top-0 right-0 w-32 h-32 bg-[#4de8ff]/5 blur-3xl rounded-full"></div>
    <div className="mb-8 text-[#4de8ff] group-hover:scale-110 transition-transform duration-500">
      <Icon size={48} strokeWidth={1.5} />
    </div>
    <h4 className="text-2xl font-bold mb-3">{title}</h4>
    <p className="text-gray-500 text-sm leading-relaxed mb-6">{desc}</p>
    <div className="flex items-center text-[10px] font-bold text-[#4de8ff] tracking-widest uppercase gap-1 group-hover:gap-2 transition-all">
      Connect <ChevronRight size={12} />
    </div>
  </Link>
);



export default Landing;
