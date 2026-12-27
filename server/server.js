import "dotenv/config";

import express from "express";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Server } from "socket.io";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);

const PORT = Number(process.env.PORT) || 3001;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

const ALLOWED_ORIGINS = [
  CLIENT_URL,
  "http://localhost:5173",
  "http://localhost:5174"
];

app.use(express.json({ limit: "1mb" }));

// CORS
app.use((req, res, next) => {
  const origin = req.headers.origin;

  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.header("Access-Control-Allow-Origin", origin);
  }

  res.header("Vary", "Origin");
  res.header("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.sendStatus(204);

  next();
});

// HEALTH CHECK
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "WebYard server is running.",
    multiplayer: true,
    authentication: false
  });
});

// MULTIPLAYER CONFIGURATION
const MAX_PLAYERS = 8;

// Must match the DESTINATIONS keys in App.jsx
const PLACES = [
  "city", "forest", "beach", "park", "pool",
  "lalibela", "tana", "tana_monastery",
  "gondar", "axum", "simien", "harar",
  "sof_omar", "omo", "awash",
  "pyramids", "eiffel", "great_wall",
  "taj_mahal", "grand_canyon", "maldives",
  "santorini", "machu_picchu", "colosseum",
  "petra", "mount_fuji", "victoria_falls"
];

// "walk" and "run" are sent by App.jsx while moving
const ACTIONS = [
  "idle", "walk", "run", "dance", "wave", "clap",
  "jump", "bow", "party", "sit", "swim", "float",
  "spin", "backflip", "cheer", "pushup", "sleep", "sway"
];

const rooms = new Map();

function getRoomKey(place, code) {
  return `${place}:${code}`;
}

function getRoomPlayers(roomKey) {
  if (!rooms.has(roomKey)) {
    rooms.set(roomKey, new Map());
  }

  return rooms.get(roomKey);
}

function safePlayer(player) {
  return { ...player };
}

// SOCKET.IO - NO AUTHENTICATION
const io = new Server(server, {
  // Must match the path in App.jsx
  path: "/api/socket-io/socket.io",
  cors: {
    origin: ALLOWED_ORIGINS,
    methods: ["GET", "POST"]
  },
  maxHttpBufferSize: 1e6
});

io.on("connection", (socket) => {
  console.log("Connected:", socket.id);

  // JOIN ROOM
  socket.on("join", (data = {}) => {
    const name = String(data.name || "").trim().slice(0, 24);
    const place = String(data.place || "city");
    const code = String(data.code || "").trim().toUpperCase();

    if (!name) {
      socket.emit("room-error", "Enter your display name.");
      return;
    }

    if (!PLACES.includes(place)) {
      socket.emit("room-error", "Invalid destination.");
      return;
    }

    if (!/^[A-Z0-9]{3,12}$/.test(code)) {
      socket.emit("room-error", "Room code must be 3–12 letters or numbers.");
      return;
    }

    if (socket.data.roomKey) {
      leaveCurrentRoom(socket);
    }

    const roomKey = getRoomKey(place, code);
    const players = getRoomPlayers(roomKey);

    if (players.size >= MAX_PLAYERS) {
      socket.emit("room-error", "This room is full.");
      return;
    }

    const player = {
      id: socket.id,
      name,
      place,
      color: String(data.color || "#4f8cff"),
      x: 0,
      y: 0,
      z: 0,
      rotation: 0,
      action: "idle"
    };

    socket.data.roomKey = roomKey;
    socket.join(roomKey);
    players.set(socket.id, player);

    socket.emit("joined", {
      player: safePlayer(player),
      players: Array.from(players.values())
        .filter((p) => p.id !== socket.id)
        .map(safePlayer)
    });

    socket.to(roomKey).emit("player-joined", safePlayer(player));

    console.log(`${name} joined ${roomKey}`);
  });

  // PLAYER MOVEMENT
  socket.on("move", (data = {}) => {
    const player = getCurrentPlayer(socket);
    if (!player) return;

    const x = Number(data.x);
    const y = Number(data.y);
    const z = Number(data.z);
    const rotation = Number(data.rotation);

    if (![x, y, z, rotation].every(Number.isFinite)) return;

    player.x = Math.max(-1000, Math.min(1000, x));
    player.y = Math.max(-100, Math.min(100, y));
    player.z = Math.max(-1000, Math.min(1000, z));
    player.rotation = rotation;

    const action = String(data.action || "idle");
    player.action = ACTIONS.includes(action) ? action : "idle";

    socket.to(socket.data.roomKey).emit("player-moved", {
      id: player.id,
      x: player.x,
      y: player.y,
      z: player.z,
      rotation: player.rotation,
      action: player.action
    });
  });

  // CHAT
  socket.on("chat", (data = {}) => {
    const player = getCurrentPlayer(socket);
    if (!player) return;

    const message = String(data.message || "").trim();

    if (!message || message.length > 500) return;

    io.to(socket.data.roomKey).emit("chat", {
      id: socket.id,
      name: player.name,
      message,
      time: Date.now()
    });
  });

  // TOGETHER REQUEST
  socket.on("together-request", (data = {}) => {
    const player = getCurrentPlayer(socket);
    if (!player) return;

    const targetId = String(data.targetId || "");
    const target = io.sockets.sockets.get(targetId);

    if (!target || target.data.roomKey !== socket.data.roomKey) return;

    target.emit("together-request", {
      from: socket.id,
      name: player.name,
      action: ACTIONS.includes(data.action) ? data.action : "dance"
    });
  });

  // TOGETHER RESPONSE
  socket.on("together-response", (data = {}) => {
    const player = getCurrentPlayer(socket);
    if (!player) return;

    const targetId = String(data.targetId || "");
    const target = io.sockets.sockets.get(targetId);

    if (!target || target.data.roomKey !== socket.data.roomKey) return;

    target.emit("together-response", {
      from: socket.id,
      name: player.name,
      accepted: Boolean(data.accepted)
    });
  });

  // VOICE AND VIDEO CALL SIGNALING
  socket.on("call-join", () => {
    const player = getCurrentPlayer(socket);
    if (!player) return;

    socket.to(socket.data.roomKey).emit("call-peers", {
      id: socket.id,
      name: player.name
    });
  });

  socket.on("call-leave", () => {
    if (!socket.data.roomKey) return;

    socket.to(socket.data.roomKey).emit("call-left", {
      id: socket.id
    });
  });

  socket.on("signal", (data = {}) => {
    const player = getCurrentPlayer(socket);
    if (!player) return;

    const targetId = String(data.to || "");
    const target = io.sockets.sockets.get(targetId);

    if (!target || target.data.roomKey !== socket.data.roomKey) return;

    target.emit("signal", {
      from: socket.id,
      signal: data.signal
    });
  });

  // CELEBRATION
  socket.on("celebrate", (data = {}) => {
    const player = getCurrentPlayer(socket);
    if (!player) return;

    const action = String(data.action || "party");

    if (!ACTIONS.includes(action)) return;

    socket.to(socket.data.roomKey).emit("celebrate", {
      id: socket.id,
      name: player.name,
      action
    });
  });

  // DISCONNECT
  socket.on("disconnect", () => {
    leaveCurrentRoom(socket);
    console.log("Disconnected:", socket.id);
  });
});

// HELPERS
function getCurrentPlayer(socket) {
  const roomKey = socket.data.roomKey;
  if (!roomKey) return null;

  return rooms.get(roomKey)?.get(socket.id) || null;
}

function leaveCurrentRoom(socket) {
  const roomKey = socket.data.roomKey;
  if (!roomKey) return;

  const players = rooms.get(roomKey);
  const player = players?.get(socket.id);

  if (player) {
    socket.to(roomKey).emit("player-left", {
      id: socket.id,
      name: player.name
    });

    players.delete(socket.id);

    if (players.size === 0) {
      rooms.delete(roomKey);
    }
  }

  socket.leave(roomKey);
  socket.data.roomKey = null;
}

// FRONTEND BUILD
const DIST_PATH = path.resolve(__dirname, "../dist");

app.use(express.static(DIST_PATH));

// Works with both Express 4 and Express 5
app.use((req, res, next) => {
  if (req.method !== "GET" || req.path.startsWith("/api/")) return next();

  res.sendFile(path.join(DIST_PATH, "index.html"), (error) => {
    if (error) next();
  });
});

// START SERVER
server.listen(PORT, () => {
  console.log("--------------------------------");
  console.log("WebYard server is running");
  console.log(`Port: ${PORT}`);
  console.log("Multiplayer enabled");
  console.log("Authentication disabled");
  console.log("--------------------------------");
});