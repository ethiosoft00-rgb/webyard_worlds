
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
// EXPRESS CONFIGURATION
// =====================================================

const appServer = express();

const PORT = process.env.PORT || 3001;

const MAX_PLAYERS = 8;

// =====================================================
// ALLOWED PLACES
// =====================================================

const PLACES = [

  // Virtual environments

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
// ALLOWED PLAYER ACTIONS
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
  "work",
  "swim",
  "float"
];

// =====================================================
// INTERACTIVE ACTIONS
// =====================================================

const TOGETHER = [
  "handshake",
  "hug",
  "highfive"
];

// =====================================================
// CORS CONFIGURATION
// =====================================================

const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",

  "http://localhost:5174",
  "http://127.0.0.1:5174",

  "https://webyard-worlds-2.onrender.com",

  process.env.CLIENT_URL,

  ...(process.env.CLIENT_URLS || "")
    .split(",")
    .map(url => url.trim())

].filter(Boolean);

function isAllowedOrigin(origin) {

  if (!origin) return true;

  if (allowedOrigins.includes(origin)) {
    return true;
  }

  // Allow local Vite development ports.

  return /^https?:\/\/(localhost|127\.0\.0\.1):\d+$/
    .test(origin);
}

// HTTP CORS middleware

appServer.use((req, res, next) => {

  const origin = req.headers.origin;

  if (origin && isAllowedOrigin(origin)) {

    res.setHeader(
      "Access-Control-Allow-Origin",
      origin
    );

    res.setHeader(
      "Vary",
      "Origin"
    );

    res.setHeader(
      "Access-Control-Allow-Methods",
      "GET, POST, PUT, PATCH, DELETE, OPTIONS"
    );

    res.setHeader(
      "Access-Control-Allow-Headers",
      "Content-Type, Authorization"
    );

  }

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

// =====================================================
// EXPRESS MIDDLEWARE
// =====================================================

appServer.use(
  express.json({
    limit: "20kb"
  })
);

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

// Original health endpoint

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
// SOCKET.IO SERVER
// =====================================================

const io = new Server(server, {

  cors: {

    origin: (origin, callback) => {

      if (isAllowedOrigin(origin)) {
        return callback(null, true);
      }

      callback(
        new Error("Origin not allowed by CORS")
      );

    },

    methods: ["GET", "POST"]

  },

  transports: [
    "websocket",
    "polling"
  ],

  pingInterval: 25000,

  pingTimeout: 20000

});

// =====================================================
// MULTIPLAYER ROOM STORAGE
// =====================================================

const rooms = new Map();

// =====================================================
// CLEAN INPUT
// =====================================================

const clean = (value, max = 100) => {

  return typeof value === "string"
    ? value.trim().slice(0, max)
    : "";

};

// =====================================================
// GET PLAYER
// =====================================================

const getPlayer = socket => {

  return rooms
    .get(socket.data.room)
    ?.get(socket.id);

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

  socket.to(key).emit(
    "player-left",
    socket.id
  );

  socket.leave(key);

  socket.data.room = null;

  socket.data.asks = new Set();

}

// =====================================================
// SOCKET CONNECTION
// =====================================================

io.on("connection", socket => {

  console.log(
    "Connected:",
    socket.id
  );

  socket.data.room = null;

  socket.data.inCall = false;

  socket.data.asks = new Set();

  // ===================================================
  // JOIN ROOM
  // ===================================================

  socket.on("join", (data, reply) => {

    if (typeof reply !== "function") return;

    const place = data?.place;

    const code = clean(
      data?.code,
      12
    ).toUpperCase();

    const name = clean(
      data?.name,
      20
    );

    // Validate information

    if (
      !PLACES.includes(place) ||
      !code ||
      !name
    ) {

      return reply({
        error: "Invalid room information."
      });

    }

    // Validate room code

    if (!/^[A-Z0-9]+$/.test(code)) {

      return reply({
        error: "Room code must contain letters or numbers."
      });

    }

    const key = `${place}:${code}`;

    const existingMembers = rooms.get(key);

    // Maximum players

    if (
      socket.data.room !== key &&
      existingMembers?.size >= MAX_PLAYERS
    ) {

      return reply({
        error: "This room is full."
      });

    }

    // Leave previous room

    leaveRoom(socket);

    // Create room if it does not exist

    let members = rooms.get(key);

    if (!members) {

      members = new Map();

      rooms.set(key, members);

    }

    // Validate player color

    const color =
      typeof data?.color === "string" &&
      /^#[0-9a-f]{6}$/i.test(data.color)
        ? data.color
        : "#4169e1";

    // Create player

    const player = {

      id: socket.id,

      name,

      color,

      x: 0,

      z: 4,

      r: 0,

      a: "idle"

    };

    // Join Socket.IO room

    socket.join(key);

    socket.data.room = key;

    socket.data.inCall = false;

    socket.data.asks = new Set();

    // Save player

    members.set(
      socket.id,
      player
    );

    // Return existing players

    reply({

      players: [
        ...members.values()
      ].filter(p => p.id !== socket.id)

    });

    // Notify other players

    socket.to(key).emit(
      "player-joined",
      player
    );

    console.log(
      `${name} joined ${key}`
    );

  });

  // ===================================================
  // PLAYER MOVEMENT
  // ===================================================

  socket.on("move", data => {

    const key = socket.data.room;

    const player = getPlayer(socket);

    if (!key || !player || !data) return;

    if (
      ![data.x, data.z, data.r].every(
        Number.isFinite
      )
    ) {
      return;
    }

    // Limit movement

    const clamp = value =>
      Math.max(
        -18,
        Math.min(18, value)
      );

    const action = clean(
      data.a,
      12
    );

    player.x = clamp(data.x);

    player.z = clamp(data.z);

    player.r = Math.max(
      -Math.PI,
      Math.min(Math.PI, data.r)
    );

    player.a = ACTIONS.includes(action)
      ? action
      : "idle";

    // Broadcast movement

    socket.to(key).emit(
      "player-moved",
      {
        ...player
      }
    );

  });

  // ===================================================
  // CHAT SYSTEM
  // ===================================================

  socket.on("chat", message => {

    const key = socket.data.room;

    const player = getPlayer(socket);

    if (!key || !player) return;

    const now = Date.now();

    // Rate limiting

    if (
      now - (socket.data.lastChat || 0) < 700
    ) {
      return;
    }

    const body = clean(
      message,
      200
    );

    if (!body) return;

    socket.data.lastChat = now;

    io.to(key).emit(
      "chat",
      {

        id: socket.id,

        name: player.name,

        body,

        time: now

      }
    );

  });

  // ===================================================
  // FIND ROOM PARTNER
  // ===================================================

  function getPartner(id) {

    const other = io.sockets.sockets.get(id);

    if (!other || other === socket) {
      return null;
    }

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

    if (
      !other ||
      !TOGETHER.includes(action)
    ) {
      return;
    }

    const player = getPlayer(socket);

    if (!player) return;

    other.data.asks.add(
      `${socket.id}:${action}`
    );

    other.emit(
      "asked",
      {

        from: socket.id,

        name: player.name,

        action

      }
    );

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

    if (
      !other ||
      !TOGETHER.includes(action)
    ) {
      return;
    }

    const request =
      `${message.from}:${action}`;

    if (!socket.data.asks.has(request)) {
      return;
    }

    socket.data.asks.delete(request);

    other.emit(
      "together",
      {

        with: socket.id,

        action,

        mover: true

      }
    );

    socket.emit(
      "together",
      {

        with: other.id,

        action,

        mover: false

      }
    );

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

    // Find existing call participants

    const peers = [
      ...members.keys()
    ].filter(id => {

      if (id === socket.id) {
        return false;
      }

      const other =
        io.sockets.sockets.get(id);

      return (
        other &&
        other.data.inCall &&
        other.data.room === key
      );

    });

    socket.data.inCall = true;

    // Tell new participant about existing participants

    socket.emit(
      "call-peers",
      peers
    );

    // Tell existing participants about the new participant

    peers.forEach(id => {

      io.to(id).emit(
        "call-peer-joined",
        socket.id
      );

    });

    console.log(
      `Call joined: ${socket.id}. Existing participants: ${peers.length}`
    );

  });

  // ===================================================
  // LEAVE VIDEO CALL
  // ===================================================

  socket.on("call-leave", () => {

    leaveCall(socket);

  });

  // ===================================================
  // WEBRTC SIGNALING
  // ===================================================

  socket.on("signal", message => {

    const key = socket.data.room;

    const target =
      io.sockets.sockets.get(message?.to);

    if (
      !key ||
      !socket.data.inCall ||
      !target?.data.inCall ||
      target.data.room !== key
    ) {
      return;
    }

    const {
      description,
      candidate
    } = message;

    // Validate SDP type

    if (
      description &&
      ![
        "offer",
        "answer",
        "rollback"
      ].includes(description.type)
    ) {
      return;
    }

    if (!description && !candidate) {
      return;
    }

    // Forward signaling information

    target.emit(
      "signal",
      {

        from: socket.id,

        description,

        candidate

      }
    );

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

    io.to(key).emit(
      "celebrate",
      {

        name: player.name,

        mode: clean(data?.mode, 12),

        title: clean(data?.title, 60),

        text: clean(data?.text, 200),

        image

      }
    );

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

// Serve production frontend

appServer.use(
  express.static(DIST_PATH)
);

// =====================================================
// FRONTEND ROUTING FALLBACK
// =====================================================

appServer.use((req, res, next) => {

  // Unknown API endpoints

  if (
    req.path === "/api" ||
    req.path.startsWith("/api/")
  ) {

    return res.status(404).json({

      error: "API endpoint not found"

    });

  }

  // React application

  res.sendFile(
    path.join(
      DIST_PATH,
      "index.html"
    ),
    err => {

      if (err) {
        next(err);
      }

    }
  );

});

// =====================================================
// ERROR HANDLER
// =====================================================

appServer.use((err, req, res, next) => {

  console.error(
    "Server error:",
    err
  );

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

server.listen(
  PORT,
  "0.0.0.0",
  () => {

    console.log("--------------------------------");

    console.log(
      "WebYard Multiplayer Server"
    );

    console.log(
      "React frontend enabled"
    );

    console.log(
      `Running on port ${PORT}`
    );

    console.log(
      `Supported destinations: ${PLACES.length}`
    );

    console.log(
      `Maximum players: ${MAX_PLAYERS}`
    );

    console.log(
      `Frontend folder: ${DIST_PATH}`
    );

    console.log("--------------------------------");

  }
);
