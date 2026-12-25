
import "dotenv/config";

import express from "express";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { Server } from "socket.io";

import { accounts } from "./accounts.js";

// =====================================================
// FILE PATHS
// =====================================================

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DIST_PATH = path.resolve(__dirname, "../dist");

// =====================================================
// CONFIGURATION
// =====================================================

const appServer = express();

const PORT = process.env.PORT || 3001;
const MAX_PLAYERS = 8;

appServer.disable("x-powered-by");

appServer.use(express.json({ limit: "20kb" }));

// =====================================================
// DESTINATIONS
// =====================================================

const PLACES = [
  // Original environments
  "city",
  "forest",
  "beach",
  "park",
  "pool",

  // Ethiopia
  "lalibela",
  "tana",
  "tana_monastery",
  "gondar",
  "axum",
  "simien",
  "harar",
  "sof_omar",
  "omo",
  "awash",

  // World destinations
  "pyramids",
  "eiffel",
  "great_wall",
  "taj_mahal",
  "grand_canyon",
  "maldives",
  "santorini",
  "machu_picchu",
  "colosseum",
  "petra",
  "mount_fuji",
  "victoria_falls"
];

// =====================================================
// PLAYER ACTIONS
// =====================================================

const ACTIONS = [
  "idle",
  "walk",
  "run",
  "sit",
  "dance",
  "wave",
  "clap",
  "jump",
  "bow",
  "party",
  "handshake",
  "hug",
  "highfive",
  "kiss",
  "holdhands",
  "holdhands2",
  "work",
  "swim",
  "float"
];

const TOGETHER = [
  "handshake",
  "hug",
  "highfive",
  "kiss",
  "holdhands"
];

// =====================================================
// ACCOUNT ROUTES
// =====================================================

accounts(appServer);

// =====================================================
// HEALTH CHECK
// =====================================================

appServer.get("/api/health", (req, res) => {
  res.status(200).json({
    name: "WebYard Multiplayer Server",
    status: "running",
    destinations: PLACES.length,
    maxPlayers: MAX_PLAYERS,
    timestamp: new Date().toISOString()
  });
});

appServer.get("/health", (req, res) => {
  res.status(200).json({
    status: "healthy",
    timestamp: new Date().toISOString()
  });
});

// =====================================================
// HTTP SERVER
// =====================================================

const server = http.createServer(appServer);

// =====================================================
// CORS CONFIGURATION
// =====================================================

const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5174",
  "https://webyard-worlds-3.onrender.com",

  ...(process.env.CLIENT_URL || "")
    .split(",")
    .map(url => url.trim()),

  ...(process.env.CLIENT_URLS || "")
    .split(",")
    .map(url => url.trim())
].filter(Boolean);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"]
  },

  transports: ["websocket", "polling"],

  pingTimeout: 20000,
  pingInterval: 25000
});

// =====================================================
// MULTIPLAYER STORAGE
// =====================================================

const rooms = new Map();

const clean = (value, max = 100) => {
  return typeof value === "string"
    ? value.trim().slice(0, max)
    : "";
};

const getPlayer = socket => {
  return rooms.get(socket.data.room)?.get(socket.id);
};

// =====================================================
// LEAVE VIDEO CALL
// =====================================================

function leaveCall(socket) {
  if (!socket.data.inCall) return;

  socket.data.inCall = false;

  if (socket.data.room) {
    socket.to(socket.data.room).emit(
      "call-left",
      socket.id
    );
  }
}

// =====================================================
// LEAVE ROOM
// =====================================================

function leaveRoom(socket) {
  const key = socket.data.room;

  if (!key) return;

  leaveCall(socket);

  const members = rooms.get(key);

  members?.delete(socket.id);

  if (members && members.size === 0) {
    rooms.delete(key);
  }

  socket.to(key).emit("player-left", socket.id);

  socket.leave(key);

  socket.data.room = null;
  socket.data.asks = new Set();
}

// =====================================================
// SOCKET CONNECTION
// =====================================================

io.on("connection", socket => {

  console.log("Connected:", socket.id);

  socket.data.room = null;
  socket.data.inCall = false;
  socket.data.asks = new Set();

  // ===================================================
  // JOIN ROOM
  // ===================================================

  socket.on("join", (data, reply) => {

    if (typeof reply !== "function") return;

    const place = data?.place;
    const code = clean(data?.code, 12).toUpperCase();
    const name = clean(data?.name, 20);

    if (
      !PLACES.includes(place) ||
      !code ||
      !name
    ) {
      return reply({
        error: "Invalid room information."
      });
    }

    if (!/^[A-Z0-9]+$/.test(code)) {
      return reply({
        error: "Room code must contain letters or numbers."
      });
    }

    const key = `${place}:${code}`;

    const existingMembers = rooms.get(key);

    if (
      socket.data.room !== key &&
      existingMembers?.size >= MAX_PLAYERS
    ) {
      return reply({
        error: "This room is full."
      });
    }

    // Remove previous room membership
    leaveRoom(socket);

    let members = rooms.get(key);

    if (!members) {
      members = new Map();
      rooms.set(key, members);
    }

    const color =
      typeof data.color === "string" &&
      /^#[0-9a-f]{6}$/i.test(data.color)
        ? data.color
        : "#4169e1";

    const player = {
      id: socket.id,
      name,
      color,
      x: 0,
      z: 4,
      r: 0,
      a: "idle"
    };

    socket.join(key);

    socket.data.room = key;
    socket.data.inCall = false;
    socket.data.asks = new Set();

    members.set(socket.id, player);

    // Return existing players to the new player
    reply({
      players: [...members.values()].filter(
        p => p.id !== socket.id
      )
    });

    // Notify existing players
    socket.to(key).emit("player-joined", player);

    console.log(`${name} joined ${key}`);
  });

  // ===================================================
  // PLAYER MOVEMENT
  // ===================================================

  socket.on("move", data => {

    const key = socket.data.room;
    const player = getPlayer(socket);

    if (!key || !player || !data) return;

    if (
      ![data.x, data.z, data.r].every(Number.isFinite)
    ) {
      return;
    }

    const clamp = value =>
      Math.max(-18, Math.min(18, value));

    const action = clean(data.a, 12);

    player.x = clamp(data.x);
    player.z = clamp(data.z);
    player.r = Math.max(-Math.PI * 2, Math.min(Math.PI * 2, data.r));

    player.a = ACTIONS.includes(action)
      ? action
      : "idle";

    socket.to(key).emit("player-moved", {
      ...player
    });
  });

  // ===================================================
  // CHAT
  // ===================================================

  socket.on("chat", message => {

    const key = socket.data.room;
    const player = getPlayer(socket);

    if (!key || !player) return;

    const now = Date.now();

    if (
      now - (socket.data.lastChat || 0) < 700
    ) {
      return;
    }

    const body = clean(message, 200);

    if (!body) return;

    socket.data.lastChat = now;

    io.to(key).emit("chat", {
      id: socket.id,
      name: player.name,
      body,
      time: now
    });
  });

  // ===================================================
  // FIND ROOM PARTNER
  // ===================================================

  function getPartner(id) {

    const other = io.sockets.sockets.get(id);

    if (!other || other === socket) return null;

    if (
      !socket.data.room ||
      other.data.room !== socket.data.room
    ) {
      return null;
    }

    return other;
  }

  // ===================================================
  // REQUEST INTERACTION
  // ===================================================

  socket.on("ask", message => {

    const other = getPartner(message?.to);
    const action = message?.action;

    if (!other || !TOGETHER.includes(action)) return;

    const player = getPlayer(socket);

    if (!player) return;

    other.data.asks.add(
      `${socket.id}:${action}`
    );

    other.emit("asked", {
      from: socket.id,
      name: player.name,
      action
    });

    console.log(
      `${player.name} requested ${action}`
    );
  });

  // ===================================================
  // ACCEPT INTERACTION
  // ===================================================

  socket.on("accept", message => {

    const other = getPartner(message?.from);
    const action = message?.action;

    if (!other || !TOGETHER.includes(action)) return;

    const request = `${message.from}:${action}`;

    if (!socket.data.asks.has(request)) return;

    socket.data.asks.delete(request);

    other.emit("together", {
      with: socket.id,
      action,
      mover: true
    });

    socket.emit("together", {
      with: other.id,
      action,
      mover: false
    });

    console.log(
      `Interaction accepted: ${action}`
    );
  });

  // ===================================================
  // JOIN VIDEO / VOICE CALL
  // ===================================================

  socket.on("call-join", () => {

    const key = socket.data.room;
    const members = rooms.get(key);

    if (
      !key ||
      !members ||
      socket.data.inCall
    ) {
      return;
    }

    const peers = [...members.keys()].filter(id => {

      if (id === socket.id) return false;

      const other = io.sockets.sockets.get(id);

      return (
        other &&
        other.data.inCall &&
        other.data.room === key
      );
    });

    socket.data.inCall = true;

    socket.emit("call-peers", peers);

    console.log(
      `Call joined: ${socket.id}. Participants: ${peers.length}`
    );
  });

  socket.on("call-leave", () => {
    leaveCall(socket);
  });

  // ===================================================
  // WEBRTC SIGNALING
  // ===================================================

  socket.on("signal", message => {

    const key = socket.data.room;

    const target = io.sockets.sockets.get(message?.to);

    if (
      !key ||
      !socket.data.inCall ||
      !target?.data.inCall ||
      target.data.room !== key
    ) {
      return;
    }

    const { description, candidate } = message;

    if (
      description &&
      !["offer", "answer", "rollback"].includes(
        description.type
      )
    ) {
      return;
    }

    if (!description && !candidate) return;

    target.emit("signal", {
      from: socket.id,
      description,
      candidate
    });
  });

  // ===================================================
  // CELEBRATION
  // ===================================================

  socket.on("celebrate", data => {

    const key = socket.data.room;
    const player = getPlayer(socket);
    const now = Date.now();

    if (
      !key ||
      !player ||
      now - (socket.data.lastParty || 0) < 3000
    ) {
      return;
    }

    socket.data.lastParty = now;

    const image =
      typeof data?.image === "string" &&
      data.image.startsWith(
        "data:image/jpeg;base64,"
      ) &&
      data.image.length < 600000
        ? data.image
        : "";

    io.to(key).emit("celebrate", {
      name: player.name,
      mode: clean(data?.mode, 12),
      title: clean(data?.title, 60),
      text: clean(data?.text, 200),
      image
    });
  });

  // ===================================================
  // DISCONNECT
  // ===================================================

  socket.on("disconnect", reason => {

    console.log(
      "Disconnected:",
      socket.id,
      reason
    );

    leaveRoom(socket);
  });

});

// =====================================================
// REACT FRONTEND HOSTING
// =====================================================

// Serve production React files

appServer.use(express.static(DIST_PATH));

// =====================================================
// FRONTEND FALLBACK
// =====================================================

appServer.use((req, res, next) => {

  if (req.method !== "GET") {
    return next();
  }

  if (
    req.path === "/api" ||
    req.path.startsWith("/api/")
  ) {
    return res.status(404).json({
      error: "API endpoint not found"
    });
  }

  res.sendFile(
    path.join(DIST_PATH, "index.html"),
    err => {
      if (err) next(err);
    }
  );

});

// =====================================================
// ERROR HANDLER
// =====================================================

appServer.use((err, req, res, next) => {

  console.error("Server error:", err);

  if (res.headersSent) {
    return next(err);
  }

  res.status(500).json({
    error: "Internal server error"
  });

});

// =====================================================
// START SERVER
// =====================================================

server.listen(PORT, "0.0.0.0", () => {

  console.log("==================================");
  console.log("       WebYard Multiplayer");
  console.log("==================================");

  console.log("Status: RUNNING");
  console.log("React frontend: ENABLED");
  console.log(`Port: ${PORT}`);
  console.log(`Destinations: ${PLACES.length}`);
  console.log(`Maximum players: ${MAX_PLAYERS}`);
  console.log(`Frontend: ${DIST_PATH}`);

  console.log("==================================");

});
