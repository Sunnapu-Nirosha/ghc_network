const jwt = require("jsonwebtoken");
const { WebSocketServer } = require("ws");
const Message = require("../models/Message");
const Project = require("../models/Project");

const rooms = new Map();

const getMessageId = (message) =>
  message?._id?.toString?.() || message?.id?.toString?.() || "";

const broadcastToProject = (projectId, payload) => {
  const clients = rooms.get(projectId);
  if (!clients?.size) return;

  const data = JSON.stringify({ type: "message", data: payload });
  for (const client of clients) {
    if (client.readyState === 1) {
      client.send(data);
    }
  }
};

const initChatSocket = (server) => {
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (request, socket, head) => {
    const url = new URL(request.url, "http://localhost");
    const pathname = url.pathname;

    if (pathname === "/ws" || pathname === "/api/ws") {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit("connection", ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on("connection", (ws, req) => {
    const url = new URL(req.url, "http://localhost");
    const token = url.searchParams.get("token");
    const projectId = url.searchParams.get("projectId");

    if (!token) {
      ws.close(4001, "Unauthorized");
      return;
    }

    let user;
    try {
      user = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      ws.close(4001, "Unauthorized");
      return;
    }

    ws.userId = user.id;
    ws.userRole = user.role;

    if (projectId) {
      if (!rooms.has(projectId)) {
        rooms.set(projectId, new Set());
      }
      rooms.get(projectId).add(ws);
      ws.projectId = projectId;
    }

    ws.on("close", () => {
      if (ws.projectId && rooms.has(ws.projectId)) {
        rooms.get(ws.projectId).delete(ws);
        if (rooms.get(ws.projectId).size === 0) {
          rooms.delete(ws.projectId);
        }
      }
    });

    ws.on("message", async (raw) => {
      try {
        const parsed = JSON.parse(raw.toString());
        if (parsed.type !== "message" || !parsed.text?.trim()) return;

        const activeProjectId = parsed.projectId || ws.projectId;
        if (!activeProjectId) return;

        const project = await Project.findById(activeProjectId).lean();
        if (!project) return;

        const isParticipant =
          project.seekerId?.toString() === ws.userId ||
          project.solverId?.toString() === ws.userId;

        if (!isParticipant) return;

        const newMessage = new Message({
          text: parsed.text.trim(),
          projectId: activeProjectId,
          seekerId: project.seekerId,
          solverId: project.solverId,
          sender: ws.userRole,
          senderId: ws.userId,
        });
        await newMessage.save();

        const payload = newMessage.toObject();
        broadcastToProject(activeProjectId, payload);
      } catch (error) {
        console.error("WebSocket message error:", error.message);
      }
    });
  });

  return wss;
};

module.exports = {
  initChatSocket,
  broadcastToProject,
  getMessageId,
};
