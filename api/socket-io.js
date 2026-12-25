
import http from "node:http";
import { Server } from "socket.io";

const server = http.createServer();

const allowedOrigins = [
  "https://webyard-worlds.vercel.app",
  "http://localhost:5173",
  "http://localhost:5174",
  ...(process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(",").map((url) => url.trim())
    : [])
];

const io = new Server(server, {
  path: "/api/socket-io/socket.io",
  transports: ["websocket"],
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"]
  },
  maxHttpBufferSize: 1e6
});

const MAX_PLAYERS = 8;

const PLACES = [
  "city", "forest", "beach", "park", "pool",
  "lalibela", "lake-tana", "lake-tana-monasteries",
  "gondar", "axum", "simien-mountains", "harar",
  "sof-omar-caves", "omo-valley", "awash",
  "pyramids", "eiffel-tower", "great-wall",
  "taj-mahal", "grand-canyon", "maldives",
  "santorini", "machu-picchu", "colosseum",
  "petra", "mount-fuji", "victoria-falls",

  // Frontend destination aliases
  "tana", "tana_monastery", "simien", "sof_omar"
];

const ACTIONS = [
  "idle", "walk", "run", "dance", "wave",
  "clap", "jump", "bow", "party", "sit",
  "swim", "float"
];

// Room data is stored in this function instance.
// Shared storage will be needed for reliable multi-instance rooms.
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

function getTargetInSameRoom(socket, targetId) {
  if (!socket.data.roomKey || !targetId) return null;

  const target = io.sockets.sockets.get(targetId);

  if (!target || target.data.roomKey !== socket.data.roomKey) {
    return null;
  }

  return target;
}

io.on("connection", (socket) => {
  console.log("WebYard connected:", socket.id);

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
      socket.emit(
        "room-error",
        "Room code must be 3–12 letters or numbers."
      );
      return;
    }

    // Leave the old room before checking the new room capacity.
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
      color: String(data.color || "#4f8cff").slice(0, 20),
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

    player.action = ACTIONS.includes(action)
      ? action
      : "idle";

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

    const target = getTargetInSameRoom(
      socket,
      String(data.targetId || "")
    );

    if (!target) return;

    target.emit("together-request", {
      from: socket.id,
      name: player.name,
      action: ACTIONS.includes(data.action)
        ? data.action
        : "dance"
    });
  });

  // TOGETHER RESPONSE
  socket.on("together-response", (data = {}) => {
    const player = getCurrentPlayer(socket);

    if (!player) return;

    const target = getTargetInSameRoom(
      socket,
      String(data.targetId || "")
    );

    if (!target) return;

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

    const target = getTargetInSameRoom(
      socket,
      String(data.to || "")
    );

    if (!target) return;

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

  // LEAVE ROOM
  socket.on("leave", () => {
    leaveCurrentRoom(socket);
  });

  // DISCONNECT
  socket.on("disconnect", () => {
    leaveCurrentRoom(socket);

    console.log("WebYard disconnected:", socket.id);
  });
});

console.log("WebYard Socket.IO backend initialized.");

export default server;
