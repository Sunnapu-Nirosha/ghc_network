const path = require("path");
const fs = require("fs");
const http = require("http");
const { randomUUID } = require("crypto");
require("dotenv").config({ path: path.join(__dirname, ".env") });
require("dotenv").config({ path: path.join(__dirname, "touch.env") });
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

// middleware to verify JWT tokens
// server.js lo verifyToken middleware ni ila update cheyyandi
// server.js lo verifyToken middleware ni ila marchandi
// server.js - Update verifyToken
const verifyToken = (req, res, next) => {
  // Case-insensitive header check
  const authHeader =
    req.headers["authorization"] || req.headers["Authorization"];

  if (!authHeader) {
    return res.status(401).json({ error: "Access Denied" });
  }

  // Handle both 'Bearer <token>' and just '<token>' formats
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.split(" ")[1]
    : authHeader;

  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET);
    req.user = verified;
    next();
  } catch (err) {
    res.status(400).json({ error: "Invalid Token" });
  }
};
const User = require("./models/User");
const Project = require("./models/Project");
const Message = require("./models/Message");
const ScaleApplication = require("./models/ScaleApplication");
const { getEmbedding } = require("./utils/ai_logic");
const { GENERATION_MODEL } = require("./utils/chat_logic");
const { initChatSocket, broadcastToProject } = require("./utils/chatSocket");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_KEY);
const app = express();

app.use(cors());
app.use(express.json());

// Normalize request URLs for Vercel multi-service routing (experimentalServices)
app.use((req, res, next) => {
  if (req.url.startsWith("/api/api/")) {
    req.url = req.url.replace("/api/api/", "/api/");
  } else if (!req.url.startsWith("/api/") && req.url !== "/health") {
    // Prepends /api if Vercel stripped it, matching local routing expectations
    req.url = "/api" + req.url;
  }
  next();
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many auth attempts. Try again later." },
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests. Slow down and try again." },
});

app.use("/api/", apiLimiter);

const ensureConnection = async () => {
  if (mongoose.connection.readyState === 1) {
    return true;
  }
  if (mongoose.connection.readyState === 2) {
    try {
      await Promise.race([
        new Promise((resolve) =>
          mongoose.connection.once("connected", resolve),
        ),
        new Promise((resolve, reject) =>
          setTimeout(
            () => reject(new Error("Timeout waiting for connection")),
            4000,
          ),
        ),
      ]);
      return mongoose.connection.readyState === 1;
    } catch (e) {
      return false;
    }
  }
  if (
    mongoose.connection.readyState === 0 ||
    mongoose.connection.readyState === 3
  ) {
    try {
      await mongoose.connect(process.env.MONGO_URI, {
        serverSelectionTimeoutMS: 4000,
      });
      return mongoose.connection.readyState === 1;
    } catch (e) {
      return false;
    }
  }
  return false;
};

const connectDbMiddleware = async (req, res, next) => {
  if (process.env.MONGO_URI) {
    mongoConnected = await ensureConnection();
  }
  next();
};

app.use("/api/", connectDbMiddleware);

// Input validation middleware
const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const validatePassword = (password) => {
  return password && password.length >= 6;
};

const validateProblemDescription = (description) => {
  return description && description.trim().length > 5;
};

let mongoConnected = false;
let mongoError = null;
const localUserFile = process.env.VERCEL
  ? path.join("/tmp", "users.json")
  : path.join(__dirname, "users.json");

const ensureLocalUserFile = () => {
  if (!fs.existsSync(localUserFile)) {
    fs.writeFileSync(localUserFile, JSON.stringify([]));
  }
};

const readLocalUsers = () => {
  ensureLocalUserFile();
  const raw = fs.readFileSync(localUserFile, "utf-8");
  try {
    return JSON.parse(raw) || [];
  } catch (err) {
    return [];
  }
};

const writeLocalUsers = (users) => {
  fs.writeFileSync(localUserFile, JSON.stringify(users, null, 2));
};

const findLocalUserByEmail = (email) => {
  const users = readLocalUsers();
  return users.find((user) => user.email === email.toLowerCase());
};

const saveLocalUser = (userData) => {
  const users = readLocalUsers();
  users.push(userData);
  writeLocalUsers(users);
};

mongoose.connection.on("connected", async () => {
  mongoConnected = true;
  mongoError = null;
  console.log("✅ GHC Memory Connected (MongoDB)");
  await ensureAdminUser();
});

mongoose.connection.on("error", (err) => {
  mongoConnected = false;
  mongoError = err.message || String(err);
  console.error("❌ MongoDB Connection Error:", mongoError);
});

mongoose.connection.on("disconnected", () => {
  mongoConnected = false;
});

if (process.env.MONGO_URI) {
  mongoose
    .connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    })
    .catch((err) => {
      mongoConnected = false;
      mongoError = err.message || String(err);
      console.error("❌ MongoDB Initial Connection Error:", mongoError);
    });
}

const ensureAdminUser = async () => {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!adminEmail || !mongoConnected) return;

  try {
    const user = await User.findOne({ email: adminEmail });
    if (!user) return;

    if (user.role !== "Admin") {
      user.role = "Admin";
      await user.save();
      console.log(`✅ Admin role granted to ${adminEmail}`);
    }
  } catch (error) {
    console.error("Admin seed error:", error.message);
  }
};

const healthHandler = async (req, res) => {
  let activeState = mongoose.connection.readyState;
  let connectionError = null;

  if (activeState === 0) {
    try {
      await mongoose.connect(process.env.MONGO_URI, {
        serverSelectionTimeoutMS: 4000,
      });
      activeState = mongoose.connection.readyState;
    } catch (e) {
      connectionError = e.message || String(e);
    }
  }

  res.json({
    status: "ok",
    readyState: activeState,
    mongoConnected: activeState === 1,
    mongoError: mongoError || connectionError,
    databaseName: mongoose.connection?.name || null,
    vercel: !!process.env.VERCEL,
    envLoaded: {
      mongoUri: !!process.env.MONGO_URI,
      geminiKey: !!process.env.GEMINI_KEY,
      jwtSecret: !!process.env.JWT_SECRET,
    },
  });
};
app.get("/api/health", healthHandler);
app.get("/health", healthHandler);

// 1. Registration Route
app.post("/api/register", authLimiter, async (req, res) => {
  const {
    name = "",
    email,
    password,
    role = "Seeker",
    bio = "",
    skills = [],
  } = req.body;

  try {
    // Validation
    if (!email || !password) {
      return res
        .status(400)
        .json({ error: "Email and password are required." });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ error: "Invalid email format." });
    }

    if (!validatePassword(password)) {
      return res.status(400).json({
        error: "Password must be at least 6 characters long.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        error: "For security, password must be at least 8 characters.",
      });
    }

    const normalizedEmail = email.toLowerCase();
    const hashedPassword = await bcrypt.hash(password, 10);

    if (mongoConnected) {
      const existing = await User.findOne({ email: normalizedEmail });
      if (existing) {
        return res.status(409).json({ error: "Email already in use." });
      }

      let embedding = [];
      if (role === "Solver" && bio.trim()) {
        const vector = await getEmbedding(bio);
        if (vector) {
          embedding = vector;
          console.log("✅ Solver registered with embedding");
        } else {
          console.warn(
            "⚠️ Embedding failed during registration, but profile saved",
          );
          embedding = []; // Empty array - keyword matching will work instead
        }
      }

      const newUser = new User({
        name,
        email: normalizedEmail,
        password: hashedPassword,
        bio,
        skills,
        role,
        embedding,
      });

      await newUser.save();
      return res.json({ message: "Registration successful." });
    }

    const existingLocal = findLocalUserByEmail(normalizedEmail);
    if (existingLocal) {
      return res.status(409).json({ error: "Email already in use." });
    }

    saveLocalUser({
      _id: randomUUID(),
      name,
      email: normalizedEmail,
      password: hashedPassword,
      bio,
      skills,
      role,
      isVisible: true,
      embedding: [],
    });
    res.json({ message: "Registration successful." });
  } catch (error) {
    console.error("Registration Error:", error);
    res.status(500).json({ error: error.message || "Registration failed." });
  }
});

// 1c. Login Route
app.post("/api/login", authLimiter, async (req, res) => {
  const { email, password } = req.body;
  try {
    // Validation
    if (!email || !password) {
      return res
        .status(400)
        .json({ error: "Email and password are required." });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ error: "Invalid email format." });
    }

    if (!validatePassword(password)) {
      return res.status(400).json({ error: "Invalid password." });
    }

    const normalizedEmail = email.toLowerCase();
    let user;

    if (mongoConnected) {
      user = await User.findOne({ email: normalizedEmail });
    } else {
      user = findLocalUserByEmail(normalizedEmail);
    }

    if (!user) {
      console.log("User not found in storage");
      return res.status(400).json({ error: "User not found." });
    }

    if (!user.password) {
      console.log("User exists without password:", user._id);
      return res.status(400).json({
        error: "This account has no password set. Please register again.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    console.log("Password match status:", isMatch);

    if (!isMatch)
      return res.status(400).json({ error: "Invalid credentials." });

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
    );
    res.json({ token, role: user.role, name: user.name || "User" });
  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).json({ error: err.message || "Login failed" });
  }
});

// 2. Vector Matching Logic
app.post("/api/match-problem", verifyToken, async (req, res) => {
  const { problemDescription } = req.body;

  try {
    if (
      !problemDescription ||
      !validateProblemDescription(problemDescription)
    ) {
      return res.status(400).json({
        error: "Problem description must be at least 5 characters long.",
      });
    }

    const normalizeToken = (word) => {
      let token = word.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (!token) return "";
      if (token.endsWith("ies") && token.length > 4) {
        token = token.slice(0, -3) + "y";
      } else if (token.endsWith("ves") && token.length > 4) {
        token = token.slice(0, -3) + "f";
      } else if (token.endsWith("es") && token.length > 4) {
        token = token.slice(0, -2);
      } else if (token.endsWith("s") && token.length > 3) {
        token = token.slice(0, -1);
      }
      return token;
    };

    const normalizeText = (text) =>
      text
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .map(normalizeToken)
        .filter(Boolean)
        .join(" ");

    const normalizedSearchTerms = normalizeText(problemDescription);
    const stopWords = new Set([
      "the",
      "and",
      "for",
      "with",
      "this",
      "that",
      "from",
      "when",
      "where",
      "which",
      "your",
      "their",
      "about",
      "there",
      "because",
      "while",
      "very",
      "here",
      "have",
      "has",
      "are",
      "was",
      "were",
      "one",
      "only",
      "also",
      "more",
      "just",
      "than",
      "then",
      "will",
      "can",
      "its",
      "into",
      "over",
      "after",
      "before",
      "out",
      "not",
      "too",
      "had",
      "been",
      "them",
      "our",
      "we",
      "us",
      "they",
      "standard",
      "arent",
    ]);

    const searchWords = [
      ...new Set(
        normalizedSearchTerms
          .split(/\s+/)
          .filter((word) => word.length > 2 && !stopWords.has(word)),
      ),
    ];

    if (!searchWords.length) {
      return res.json({ matches: [], debug: { searchWords } });
    }

    const buildSearchText = (user) => {
      const name = user.name ? user.name.toLowerCase() : "";
      const bio = user.bio ? user.bio.toLowerCase() : "";
      const skills = Array.isArray(user.skills)
        ? user.skills
            .map((skill) =>
              typeof skill === "string"
                ? skill.toLowerCase()
                : skill.name?.toLowerCase() || "",
            )
            .join(" ")
        : typeof user.skills === "string"
          ? user.skills.toLowerCase()
          : "";
      return normalizeText(`${name} ${bio} ${skills}`);
    };

    const importantKeywords = new Set([
      "pest",
      "insect",
      "tomato",
      "plant",
      "crop",
      "disease",
      "organic",
      "pesticide",
      "dry",
      "weather",
      "soil",
      "leaf",
      "leafy",
    ]);

    const computeMatchCount = (text) =>
      searchWords.reduce(
        (count, word) =>
          text.includes(word)
            ? count + (importantKeywords.has(word) ? 2 : 1)
            : count,
        0,
      );

    const computeBoost = (text) =>
      [...importantKeywords].reduce(
        (boost, word) =>
          searchWords.includes(word) && text.includes(word)
            ? boost + 0.07
            : boost,
        0,
      );

    const scoreUsers = (users) =>
      users
        .map((user) => {
          const text = buildSearchText(user);
          const matchCount = computeMatchCount(text);

          if (matchCount === 0) {
            return null;
          }

          let score = user.vectorScore || 0.5;
          score += Math.min((matchCount / searchWords.length) * 0.45, 0.5);
          score += computeBoost(text);

          return {
            ...user,
            score: Math.min(score, 1.0),
            matchCount,
          };
        })
        .filter((user) => user && user.role === "Solver");

    let matches = [];
    const problemVector = await getEmbedding(problemDescription);

    if (Array.isArray(problemVector) && problemVector.length) {
      matches = await User.aggregate([
        {
          $vectorSearch: {
            index: "vector_index",
            path: "embedding",
            queryVector: problemVector,
            numCandidates: 100,
            limit: 20,
          },
        },
        {
          $project: {
            name: 1,
            bio: 1,
            skills: 1,
            role: 1,
            vectorScore: { $meta: "vectorSearchScore" },
          },
        },
      ]);
    }

    let ranked = scoreUsers(matches);

    if (!ranked.length) {
      const solvers = await User.find({ role: "Solver" })
        .select("name bio skills role embedding")
        .lean();

      ranked = scoreUsers(solvers);
    }

    ranked.sort((a, b) => {
      if (b.matchCount !== a.matchCount) return b.matchCount - a.matchCount;
      return b.score - a.score;
    });

    res.json({
      matches: ranked,
      debug: {
        totalMatches: ranked.length,
        searchWords,
      },
    });
  } catch (error) {
    console.error("❌ Aggregation Router Logic Error Stack:", error.message);
    res.status(500).json({ error: error.message });
  }
});

// 3. AI Collaboration Roadmap (The Fix)
app.post("/api/generate-plan", verifyToken, async (req, res) => {
  const { problem, solverBio } = req.body;

  try {
    // Force initialize the model to ensure a fresh connection
    const model = genAI.getGenerativeModel({ model: GENERATION_MODEL });

    const prompt = `
             Act as the Global Human Connector AI.
             Problem: "${problem}"
             Expert Bio: "${solverBio}"

             Provide a 3-step action plan for their collaboration.
             Format the output with clear bullet points.
         `;

    const result = await model.generateContent(prompt);
    const planText = result.response.text();

    if (!planText) throw new Error("Empty AI response");

    res.json({ plan: planText });
  } catch (error) {
    console.error("AI Plan Generation Error:", error);
    // FALLBACK: If Gemini fails, send a professional template so the UI doesn't crash
    res.json({
      plan: "1. Initial Consultation: Schedule a 30-minute call to discuss site-specific solar needs.\n2. Technical Review: Share local sunlight data and village infrastructure details.\n3. Implementation: Draft a budget for low-cost solar hardware.",
    });
  }
});

// Admin endpoint: compute embeddings for Solvers missing embeddings
app.post("/api/reindex-embeddings", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "Admin") {
      return res.status(403).json({ error: "Admin access required." });
    }

    if (!mongoConnected)
      return res.status(503).json({ error: "DB not connected" });
    const solvers = await User.find({ role: "Solver" }).lean();
    const updates = [];
    for (const s of solvers) {
      if (
        !s.embedding ||
        !Array.isArray(s.embedding) ||
        s.embedding.length === 0
      ) {
        const vec = await getEmbedding(s.bio || s.name || "");
        if (vec) {
          await User.findByIdAndUpdate(s._id, { embedding: vec });
          updates.push({ id: s._id, updated: true });
        } else {
          updates.push({ id: s._id, updated: false });
        }
      }
    }
    res.json({ message: "Reindex complete", updates });
  } catch (err) {
    console.error("Reindex embeddings error:", err);
    res.status(500).json({ error: err.message || "Reindex failed" });
  }
});

// 5. Update User Profile with Auto-Embedding
app.put("/api/update-profile", verifyToken, async (req, res) => {
  const { name, bio, skills, role, isVisible } = req.body;
  const userId = req.user.id;

  try {
    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (bio !== undefined) updateData.bio = bio;
    if (skills !== undefined) updateData.skills = skills;
    if (role) updateData.role = role;
    if (isVisible !== undefined) updateData.isVisible = isVisible;

    if (bio !== undefined && mongoConnected) {
      if (bio.trim()) {
        const newEmbedding = await getEmbedding(bio);
        updateData.embedding = newEmbedding || [];
      } else {
        updateData.embedding = [];
      }
    }

    if (mongoConnected) {
      const updatedUser = await User.findByIdAndUpdate(userId, updateData, {
        new: true,
      });

      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      return res.json({
        message: "Profile updated successfully",
        user: {
          name: updatedUser.name,
          bio: updatedUser.bio,
          skills: updatedUser.skills,
          role: updatedUser.role,
          isVisible: updatedUser.isVisible,
        },
      });
    }

    const users = readLocalUsers();
    const localUserIndex = users.findIndex((user) => user._id === userId);

    if (localUserIndex === -1) {
      return res.status(404).json({ error: "User not found" });
    }

    users[localUserIndex] = {
      ...users[localUserIndex],
      ...updateData,
    };
    writeLocalUsers(users);

    return res.json({
      message: "Profile updated successfully",
      user: {
        name: users[localUserIndex].name,
        bio: users[localUserIndex].bio,
        skills: users[localUserIndex].skills,
        role: users[localUserIndex].role,
        isVisible: users[localUserIndex].isVisible,
      },
    });
  } catch (error) {
    console.error("Profile update error:", error);
    res.status(500).json({ error: "Profile update failed" });
  }
});

app.get("/api/profile", verifyToken, async (req, res) => {
  const userId = req.user.id;

  try {
    if (mongoConnected) {
      const user = await User.findById(userId).lean();
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      return res.json({
        name: user.name,
        email: user.email,
        bio: user.bio,
        skills: user.skills,
        role: user.role,
        isVisible: user.isVisible,
      });
    }

    const users = readLocalUsers();
    const localUser = users.find((entry) => entry._id === userId);
    if (!localUser) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({
      name: localUser.name,
      email: localUser.email,
      bio: localUser.bio,
      skills: localUser.skills,
      role: localUser.role,
      isVisible: localUser.isVisible ?? true,
    });
  } catch (error) {
    console.error("Profile fetch error:", error);
    res.status(500).json({ error: "Unable to retrieve profile" });
  }
});

// 6. Create Project when Connection is Initialized
app.post("/api/create-project", verifyToken, async (req, res) => {
  if (!mongoConnected) {
    return res.status(503).json({
      error:
        "Project creation is unavailable because the database is not connected.",
    });
  }

  const { solverId, problemDescription, solverName } = req.body;
  const seekerId = req.user.id;

  try {
    const newProject = new Project({
      title: `${problemDescription.substring(0, 50)}...`,
      description: problemDescription,
      resourcesNeeded: "Collaboration with expert",
      status: "Pending",
      seekerId,
      solverId,
      solverName,
    });

    await newProject.save();

    res.json({
      message: "Project created successfully",
      projectId: newProject._id,
    });
  } catch (error) {
    console.error("Project creation error:", error);
    res.status(500).json({ error: "Project creation failed" });
  }
});

app.get("/api/projects", verifyToken, async (req, res) => {
  const userId = req.user.id;

  try {
    if (!mongoConnected) {
      return res.json({ projects: [] });
    }

    const projects = await Project.find({
      $or: [{ seekerId: userId }, { solverId: userId }],
    })
      .sort({ createdAt: -1 })
      .lean();

    const partnerIds = projects
      .map((project) => {
        if (project.seekerId?.toString() === userId) return project.solverId;
        return project.seekerId;
      })
      .filter(Boolean)
      .map((id) => id.toString());

    const partners = await User.find({ _id: { $in: partnerIds } }).lean();
    const partnerMap = partners.reduce((map, user) => {
      map[user._id.toString()] = user;
      return map;
    }, {});

    const normalized = projects.map((project) => {
      const isSeeker = project.seekerId?.toString() === userId;
      const partnerId = isSeeker
        ? project.solverId?.toString()
        : project.seekerId?.toString();
      const partner = partnerId ? partnerMap[partnerId] : null;

      return {
        ...project,
        partnerName: partner?.name || partner?.email || "Partner",
        isSeeker,
        partnerId,
      };
    });

    res.json({ projects: normalized });
  } catch (error) {
    console.error("Project fetch error:", error);
    res.status(500).json({ error: "Unable to load projects" });
  }
});

const baseScalePrograms = [
  {
    id: "first-project-accelerator",
    title: "First Project Accelerator",
    tagline: "Start strong with your first match and project delivery.",
    benefits: [
      "Guided setup for your first request",
      "Priority matching with top solvers",
      "Visibility to active seekers",
    ],
    actionLabel: "Begin Your First Project",
  },
  {
    id: "project-expansion",
    title: "Project Expansion",
    tagline:
      "Use completed work to unlock faster matches and more collaborators.",
    benefits: [
      "Priority solver matching",
      "Expanded collaboration invitations",
      "Featured project visibility",
    ],
    actionLabel: "Request Expansion",
  },
  {
    id: "collaboration-boost",
    title: "Collaboration Boost",
    tagline: "Grow your network based on projects and active partners.",
    benefits: [
      "Invite up to 3 additional collaborators",
      "Boosted partner discovery",
      "Support for joint proposals",
    ],
    actionLabel: "Request Collaboration",
  },
  {
    id: "solver-showcase",
    title: "Solver Showcase",
    tagline: "Showcase your solver portfolio and earn more project requests.",
    benefits: [
      "Featured profile exposure",
      "Higher match ranking",
      "Trust signals for new seekers",
    ],
    actionLabel: "Showcase Your Work",
  },
];

const getScaleProgramsForUser = async (userId) => {
  const projects = await Project.find({
    $or: [{ seekerId: userId }, { solverId: userId }],
  }).lean();

  const existingApplications = await ScaleApplication.find({
    userId,
    programId: { $in: baseScalePrograms.map((program) => program.id) },
  }).lean();

  const applicationMap = existingApplications.reduce((map, application) => {
    const key = application.programId;
    const current = map[key];
    if (!current || current.createdAt < application.createdAt) {
      map[key] = application;
    }
    return map;
  }, {});

  const totalProjects = projects.length;
  const completedProjects = projects.filter(
    (project) => project.status === "Completed",
  ).length;
  const activeProjects = projects.filter(
    (project) =>
      project.status === "Active" || project.status === "In Progress",
  ).length;
  const collaboratorCount = new Set(
    projects
      .map((project) => {
        if (project.seekerId?.toString() === userId) return project.solverId;
        return project.seekerId;
      })
      .filter(Boolean)
      .map((id) => id.toString()),
  ).size;

  const user = await User.findById(userId).lean();
  const role = user?.role || "Seeker";
  const activeBenefits = user?.scaleBenefits || {};

  return baseScalePrograms.map((program) => {
    const existingApplication = applicationMap[program.id];
    const applicationStatus = existingApplication?.status || null;
    const alreadyActive = Boolean(activeBenefits[program.id]);
    const hasPendingApplication = applicationStatus === "Pending";
    const wasRejected = applicationStatus === "Rejected";

    let eligible = false;
    let eligibilityMessage =
      "This program is available based on your project activity.";

    if (alreadyActive) {
      eligibilityMessage = "This benefit has already been unlocked for you.";
    } else if (hasPendingApplication) {
      eligibilityMessage =
        "You already have a pending application for this program.";
    } else if (applicationStatus === "Approved") {
      eligibilityMessage = "This program has been approved and is now active.";
    } else if (wasRejected) {
      eligibilityMessage =
        "Your last request was rejected. You may reapply once you meet the criteria again.";
    }

    const meetsBaseCriteria = () => {
      switch (program.id) {
        case "first-project-accelerator":
          return totalProjects === 0;
        case "project-expansion":
          return completedProjects >= 2;
        case "collaboration-boost":
          return totalProjects >= 1 && collaboratorCount >= 1;
        case "solver-showcase":
          return role === "Solver" && completedProjects >= 1;
        default:
          return false;
      }
    };

    switch (program.id) {
      case "first-project-accelerator":
        eligible =
          !alreadyActive && !hasPendingApplication && meetsBaseCriteria();
        eligibilityMessage = eligible
          ? "Ready to launch your first project."
          : eligibilityMessage ||
            "Complete one project to unlock this accelerator.";
        break;
      case "project-expansion":
        eligible =
          !alreadyActive && !hasPendingApplication && meetsBaseCriteria();
        eligibilityMessage = eligible
          ? "You have enough completed work to expand your scope."
          : eligibilityMessage ||
            "Complete at least 2 projects to unlock project expansion.";
        break;
      case "collaboration-boost":
        eligible =
          !alreadyActive && !hasPendingApplication && meetsBaseCriteria();
        eligibilityMessage = eligible
          ? "You can grow your existing collaboration network."
          : eligibilityMessage ||
            "Work with at least one partner to unlock collaboration boost.";
        break;
      case "solver-showcase":
        eligible =
          !alreadyActive && !hasPendingApplication && meetsBaseCriteria();
        eligibilityMessage = eligible
          ? "Your solver profile can now get featured."
          : eligibilityMessage ||
            (role !== "Solver"
              ? "Only solvers can apply for showcase programs."
              : "Complete one project as a solver to unlock showcase.");
        break;
      default:
        eligible = false;
        break;
    }

    if (wasRejected && meetsBaseCriteria()) {
      eligible = true;
      eligibilityMessage =
        "Your previous application was rejected, but you now qualify to reapply.";
    }

    return {
      ...program,
      eligible,
      eligibilityMessage,
      applicationStatus,
      active: alreadyActive,
      hasPendingApplication,
      wasRejected,
    };
  });
};

app.get("/api/scale/opportunities", verifyToken, async (req, res) => {
  try {
    const programs = await getScaleProgramsForUser(req.user.id);
    res.json({ programs });
  } catch (error) {
    console.error("Scale opportunities error:", error);
    res.status(500).json({ error: "Unable to load scale opportunities." });
  }
});

app.post("/api/scale/apply", verifyToken, async (req, res) => {
  const userId = req.user.id;
  const { programId, notes = "" } = req.body;

  try {
    const programs = await getScaleProgramsForUser(userId);
    const program = programs.find((program) => program.id === programId);

    if (!program) {
      return res.status(400).json({ error: "Invalid scale program selected." });
    }

    if (!program.eligible) {
      return res.status(403).json({
        error: `You are not eligible for this program yet. ${program.eligibilityMessage}`,
      });
    }

    const application = new ScaleApplication({
      userId,
      programId: program.id,
      programTitle: program.title,
      notes,
      status: "Pending",
    });

    await application.save();
    res.json({ message: "Scale application submitted.", application });
  } catch (error) {
    console.error("Scale application error:", error);
    res.status(500).json({ error: "Scale application failed." });
  }
});

app.get("/api/scale/applications", verifyToken, async (req, res) => {
  const userId = req.user.id;
  try {
    const applications = await ScaleApplication.find({ userId })
      .sort({ createdAt: -1 })
      .lean();
    const normalized = applications.map((application) => ({
      id: application._id,
      programId: application.programId,
      programTitle: application.programTitle,
      notes: application.notes,
      status: application.status,
      createdAt: application.createdAt,
    }));
    res.json({ applications: normalized });
  } catch (error) {
    console.error("Scale application fetch error:", error);
    res.status(500).json({ error: "Unable to load scale applications." });
  }
});

app.get("/api/scale/summary", verifyToken, async (req, res) => {
  const userId = req.user.id;

  try {
    const projects = await Project.find({
      $or: [{ seekerId: userId }, { solverId: userId }],
    }).lean();
    const applications = await ScaleApplication.find({ userId }).lean();
    const user = await User.findById(userId).lean();
    const scaleBenefits = user?.scaleBenefits || {};

    const totalProjects = projects.length;
    const completedProjects = projects.filter(
      (project) => project.status === "Completed",
    ).length;
    const activeProjects = projects.filter(
      (project) =>
        project.status === "Active" || project.status === "In Progress",
    ).length;
    const pendingRequests = applications.filter(
      (application) => application.status === "Pending",
    ).length;
    const approvedRequests = applications.filter(
      (application) => application.status === "Approved",
    ).length;
    const activeBenefits = Object.entries(scaleBenefits)
      .filter(([, enabled]) => enabled)
      .map(([programId]) => {
        const program = baseScalePrograms.find((p) => p.id === programId);
        return {
          programId,
          title: program?.title || programId,
        };
      });

    res.json({
      totalProjects,
      completedProjects,
      activeProjects,
      pendingRequests,
      approvedRequests,
      activeBenefits,
      applications: applications.map((app) => ({
        id: app._id,
        programId: app.programId,
        programTitle: app.programTitle,
        notes: app.notes,
        status: app.status,
        createdAt: app.createdAt,
      })),
    });
  } catch (error) {
    console.error("Scale summary error:", error);
    res.status(500).json({ error: "Unable to load scale summary." });
  }
});

app.get("/api/scale/applications/all", verifyToken, async (req, res) => {
  if (req.user.role !== "Admin") {
    return res.status(403).json({ error: "Admin access required." });
  }

  try {
    const applications = await ScaleApplication.find()
      .sort({ createdAt: -1 })
      .lean();
    const userIds = applications.map((app) => app.userId).filter(Boolean);
    const applicants = await User.find({ _id: { $in: userIds } }).lean();
    const applicantMap = applicants.reduce((map, applicant) => {
      map[applicant._id.toString()] = applicant;
      return map;
    }, {});

    const normalized = applications.map((application) => {
      const applicant = applicantMap[application.userId?.toString()];
      return {
        id: application._id,
        programId: application.programId,
        programTitle: application.programTitle,
        notes: application.notes,
        status: application.status,
        applicantName: applicant?.name || applicant?.email || "Unknown",
        applicantEmail: applicant?.email || "Unknown",
        createdAt: application.createdAt,
      };
    });

    res.json({ applications: normalized });
  } catch (error) {
    console.error("Admin scale application fetch error:", error);
    res.status(500).json({ error: "Unable to load all scale applications." });
  }
});

app.post(
  "/api/scale/applications/:applicationId/status",
  verifyToken,
  async (req, res) => {
    if (req.user.role !== "Admin") {
      return res.status(403).json({ error: "Admin access required." });
    }

    const { applicationId } = req.params;
    const { action, reviewNotes = "" } = req.body;

    if (!["approve", "reject"].includes(action)) {
      return res
        .status(400)
        .json({ error: "Action must be approve or reject." });
    }

    try {
      const application = await ScaleApplication.findById(applicationId);
      if (!application) {
        return res.status(404).json({ error: "Application not found." });
      }

      application.status = action === "approve" ? "Approved" : "Rejected";
      application.reviewNotes = reviewNotes;
      application.reviewedBy = req.user.id;
      application.reviewedAt = new Date();
      await application.save();

      if (action === "approve") {
        const applicant = await User.findById(application.userId);
        if (applicant) {
          applicant.scaleBenefits = applicant.scaleBenefits || {};
          applicant.scaleBenefits[application.programId] = true;
          await applicant.save();
        }
      }

      res.json({
        message: `Application ${application.status.toLowerCase()}.`,
        application,
      });
    } catch (error) {
      console.error("Admin scale application status error:", error);
      res.status(500).json({ error: "Unable to update application status." });
    }
  },
);

app.post("/api/chat/send", verifyToken, async (req, res) => {
  const { text, projectId } = req.body;
  const senderId = req.user.id;
  const senderRole = req.user.role;

  if (!projectId) {
    return res.status(400).json({ error: "projectId is required." });
  }

  try {
    const project = await Project.findById(projectId).lean();
    if (!project) {
      return res.status(404).json({ error: "Project not found." });
    }

    const isParticipant =
      project.seekerId?.toString() === senderId ||
      project.solverId?.toString() === senderId;

    if (!isParticipant) {
      return res.status(403).json({ error: "Unauthorized to send messages." });
    }

    const newMessage = new Message({
      text,
      projectId,
      seekerId: project.seekerId,
      solverId: project.solverId,
      sender: senderRole,
      senderId,
    });
    await newMessage.save();
    const payload = newMessage.toObject();
    broadcastToProject(projectId, payload);
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/chat/history", verifyToken, async (req, res) => {
  const { projectId } = req.query;
  const userId = req.user.id;

  try {
    if (projectId) {
      const project = await Project.findById(projectId).lean();
      if (!project) {
        return res.status(404).json({ error: "Project not found." });
      }

      const isParticipant =
        project.seekerId?.toString() === userId ||
        project.solverId?.toString() === userId;

      if (!isParticipant) {
        return res.status(403).json({ error: "Unauthorized access." });
      }
    }

    const query = projectId
      ? { projectId }
      : {
          $or: [{ seekerId: userId }, { solverId: userId }],
        };

    const history = await Message.find(query).sort({ timestamp: 1 });
    res.json(history);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get Single Project Details
app.get("/api/projects/:projectId", verifyToken, async (req, res) => {
  const { projectId } = req.params;
  const userId = req.user.id;

  try {
    if (!mongoConnected) {
      return res.status(503).json({ error: "Database not connected" });
    }

    const project = await Project.findById(projectId).lean();
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Check authorization
    if (
      project.seekerId?.toString() !== userId &&
      project.solverId?.toString() !== userId
    ) {
      return res.status(403).json({ error: "Unauthorized access" });
    }

    // Get partner info
    const partnerId =
      project.seekerId?.toString() === userId
        ? project.solverId
        : project.seekerId;
    const partner = partnerId ? await User.findById(partnerId).lean() : null;

    res.json({
      ...project,
      partnerName: partner?.name || partner?.email || "Partner",
      partnerBio: partner?.bio || "",
    });
  } catch (error) {
    console.error("Project fetch error:", error);
    res.status(500).json({ error: "Unable to load project" });
  }
});

// Accept Project (Solver accepts Seeker's request)
app.post("/api/projects/:projectId/accept", verifyToken, async (req, res) => {
  const { projectId } = req.params;
  const solverId = req.user.id;

  try {
    if (!mongoConnected) {
      return res.status(503).json({ error: "Database not connected" });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Only solver can accept
    if (project.solverId?.toString() !== solverId) {
      return res.status(403).json({ error: "Only assigned solver can accept" });
    }

    // Update project status
    project.status = "In Progress";
    await project.save();

    res.json({ message: "Project accepted", status: project.status });
  } catch (error) {
    console.error("Project accept error:", error);
    res.status(500).json({ error: "Unable to accept project" });
  }
});

// Reject Project (Solver rejects or Seeker cancels)
app.post("/api/projects/:projectId/reject", verifyToken, async (req, res) => {
  const { projectId } = req.params;
  const userId = req.user.id;
  const reason = req.body.reason || "";

  try {
    if (!mongoConnected) {
      return res.status(503).json({ error: "Database not connected" });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Check authorization
    if (
      project.seekerId?.toString() !== userId &&
      project.solverId?.toString() !== userId
    ) {
      return res.status(403).json({ error: "Unauthorized" });
    }

    project.status = "Rejected";
    await project.save();

    res.json({ message: "Project rejected", status: project.status });
  } catch (error) {
    console.error("Project reject error:", error);
    res.status(500).json({ error: "Unable to reject project" });
  }
});

// Complete Project
app.post("/api/projects/:projectId/complete", verifyToken, async (req, res) => {
  const { projectId } = req.params;
  const userId = req.user.id;

  try {
    if (!mongoConnected) {
      return res.status(503).json({ error: "Database not connected" });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Check authorization (both can complete)
    if (
      project.seekerId?.toString() !== userId &&
      project.solverId?.toString() !== userId
    ) {
      return res.status(403).json({ error: "Unauthorized" });
    }

    project.status = "Completed";
    await project.save();

    res.json({ message: "Project completed", status: project.status });
  } catch (error) {
    console.error("Project complete error:", error);
    res.status(500).json({ error: "Unable to complete project" });
  }
});

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  const server = http.createServer(app);
  initChatSocket(server);
  server.listen(PORT, () => console.log(`🚀 GHC Brain on port ${PORT}`));
}

module.exports = app;
