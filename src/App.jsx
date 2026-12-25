import React, {
  useState,
  useEffect,
  useRef,
  useCallback
} from "react";

import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { io } from "socket.io-client";

import {
  FilesetResolver,
  PoseLandmarker
} from "@mediapipe/tasks-vision";

import Human from "./HumanBody.jsx";
import VideoPerson from "./VideoBody.jsx";
import Scenery from "./Places.jsx";

import "./App.css";

// ==========================================
// SERVER CONFIGURATION
// ==========================================

const SERVER =
  import.meta.env.VITE_SERVER_URL ||
  window.location.origin;

// ==========================================
// DESTINATIONS
// ==========================================

const DESTINATIONS = {
  city: {
    label: "🏙️ City",
    country: "Virtual Environments",
    scene: "city"
  },
  forest: {
    label: "🌲 Forest",
    country: "Virtual Environments",
    scene: "forest"
  },
  beach: {
    label: "🏖️ Beach",
    country: "Virtual Environments",
    scene: "beach"
  },
  park: {
    label: "🌳 Park",
    country: "Virtual Environments",
    scene: "park"
  },
  pool: {
    label: "🏊 Swimming Pool",
    country: "Virtual Environments",
    scene: "pool"
  },

  // ETHIOPIA

  lalibela: {
    label: "⛪ Rock-Hewn Churches of Lalibela",
    country: "Ethiopia",
    scene: "city"
  },
  tana: {
    label: "🏝️ Lake Tana",
    country: "Ethiopia",
    scene: "beach"
  },
  tana_monastery: {
    label: "⛪ Lake Tana Monasteries",
    country: "Ethiopia",
    scene: "forest"
  },
  gondar: {
    label: "🏰 Fasil Ghebbi, Gondar",
    country: "Ethiopia",
    scene: "city"
  },
  axum: {
    label: "🗿 Ancient Axum",
    country: "Ethiopia",
    scene: "city"
  },
  simien: {
    label: "🏔️ Simien Mountains",
    country: "Ethiopia",
    scene: "forest"
  },
  harar: {
    label: "🏘️ Old City of Harar",
    country: "Ethiopia",
    scene: "city"
  },
  sof_omar: {
    label: "🪨 Sof Omar Caves",
    country: "Ethiopia",
    scene: "forest"
  },
  omo: {
    label: "🌿 Omo Valley",
    country: "Ethiopia",
    scene: "forest"
  },
  awash: {
    label: "💦 Awash National Park",
    country: "Ethiopia",
    scene: "forest"
  },

  // WORLD

  pyramids: {
    label: "🔺 Pyramids of Giza",
    country: "Egypt",
    scene: "city"
  },
  eiffel: {
    label: "🗼 Eiffel Tower, Paris",
    country: "France",
    scene: "city"
  },
  great_wall: {
    label: "🐉 Great Wall of China",
    country: "China",
    scene: "forest"
  },
  taj_mahal: {
    label: "🕌 Taj Mahal",
    country: "India",
    scene: "city"
  },
  grand_canyon: {
    label: "🏜️ Grand Canyon",
    country: "United States",
    scene: "forest"
  },
  maldives: {
    label: "🌴 Maldives Islands",
    country: "Maldives",
    scene: "beach"
  },
  santorini: {
    label: "🏘️ Santorini",
    country: "Greece",
    scene: "beach"
  },
  machu_picchu: {
    label: "⛰️ Machu Picchu",
    country: "Peru",
    scene: "forest"
  },
  colosseum: {
    label: "🏛️ Colosseum, Rome",
    country: "Italy",
    scene: "city"
  },
  petra: {
    label: "🏛️ Petra",
    country: "Jordan",
    scene: "city"
  },
  mount_fuji: {
    label: "🗻 Mount Fuji",
    country: "Japan",
    scene: "forest"
  },
  victoria_falls: {
    label: "💦 Victoria Falls",
    country: "Zambia and Zimbabwe",
    scene: "forest"
  }
};

const GROUPS = [
  "Ethiopia",
  "Egypt",
  "France",
  "China",
  "India",
  "United States",
  "Maldives",
  "Greece",
  "Peru",
  "Italy",
  "Jordan",
  "Japan",
  "Zambia and Zimbabwe",
  "Virtual Environments"
];

const ACTIONS = [
  "idle",
  "dance",
  "wave",
  "clap",
  "jump",
  "bow",
  "party",
  "sit",
  "swim",
  "float"
];

// ==========================================
// PLAYER COMPONENT
// ==========================================

function Player({
  player,
  stream,
  poseData = null
}) {
  const hasVideo = !!stream?.getVideoTracks()
    .some(track => track.enabled);

  return (
    <group
      position={[
        player.x || 0,
        player.y || 0,
        player.z || 0
      ]}
      rotation={[
        0,
        player.rotation ?? player.r ?? 0,
        0
      ]}
    >
      <group position={[0.75, 0, 0]}>
        <Human
          animation={player.action || player.a || "idle"}
          color={player.color || "#2878d0"}
          poseData={poseData}
        />
      </group>

      {hasVideo && (
        <group position={[-0.75, 0, 0.1]}>
          <VideoPerson
            stream={stream}
            animation={player.action || player.a || "idle"}
          />
        </group>
      )}
    </group>
  );
}

// ==========================================
// MOVEMENT COMPONENT
// ==========================================

function Movement({
  socketRef,
  action,
  setPosition
}) {
  const keys = useRef({});

  const position = useRef({
    x: 0,
    z: 4,
    r: 0
  });

  const lastSent = useRef(0);

  useEffect(() => {
    const down = event => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement
      ) {
        return;
      }

      keys.current[event.key.toLowerCase()] = true;
    };

    const up = event => {
      keys.current[event.key.toLowerCase()] = false;
    };

    const clear = () => {
      keys.current = {};
    };

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);

    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, []);

  useEffect(() => {
    let frame;
    let previous = performance.now();

    const update = now => {
      const dt = Math.min(
        (now - previous) / 1000,
        0.05
      );

      previous = now;

      const k = keys.current;

      let dx = 0;
      let dz = 0;

      if (k.w || k.arrowup) dz -= 1;
      if (k.s || k.arrowdown) dz += 1;
      if (k.a || k.arrowleft) dx -= 1;
      if (k.d || k.arrowright) dx += 1;

      const moving = dx !== 0 || dz !== 0;
      const speed = (k.shift ? 7 : 3.5) * dt;

      if (moving) {
        const length = Math.hypot(dx, dz);

        position.current.x +=
          (dx / length) * speed;

        position.current.z +=
          (dz / length) * speed;

        position.current.r = Math.atan2(dx, dz);
      }

      position.current.x = Math.max(
        -18,
        Math.min(18, position.current.x)
      );

      position.current.z = Math.max(
        -18,
        Math.min(18, position.current.z)
      );

      const nextAction = moving
        ? (k.shift ? "run" : "walk")
        : action;

      if (now - lastSent.current > 100) {
        lastSent.current = now;

        const data = {
          x: position.current.x,
          y: 0,
          z: position.current.z,
          rotation: position.current.r,
          action: nextAction
        };

        setPosition({
          ...position.current,
          a: nextAction
        });

        socketRef.current?.emit("move", data);
      }

      frame = requestAnimationFrame(update);
    };

    frame = requestAnimationFrame(update);

    return () => cancelAnimationFrame(frame);
  }, [action, socketRef, setPosition]);

  return null;
}

// ==========================================
// DESTINATION SELECTOR
// ==========================================

function DestinationSelector({
  place,
  setPlace
}) {
  const [search, setSearch] = useState("");

  const filtered = Object.entries(DESTINATIONS)
    .filter(([id, item]) =>
      `${id} ${item.label} ${item.country}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );

  return (
    <div className="destination-selector">
      <h2>🌍 Explore Amazing Places</h2>

      <p>Choose a destination and invite your friends.</p>

      <input
        value={search}
        onChange={e => setSearch(e.target.value)}
        placeholder="Search destinations or countries..."
      />

      {GROUPS.map(country => {
        const items = filtered.filter(
          ([, item]) => item.country === country
        );

        if (!items.length) return null;

        return (
          <section
            key={country}
            className="destination-group"
          >
            <h3>
              {country === "Ethiopia" ? "🇪🇹 " : "🌎 "}
              {country}
            </h3>

            <div className="destination-options">
              {items.map(([id, item]) => (
                <button
                  type="button"
                  key={id}
                  className={
                    place === id ? "selected" : ""
                  }
                  onClick={() => setPlace(id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </section>
        );
      })}

      {filtered.length === 0 && (
        <p>No destinations found.</p>
      )}
    </div>
  );
}

// ==========================================
// MAIN APPLICATION
// ==========================================

export default function App() {
  // ========================================
  // GAME STATE
  // ========================================

  const [username, setUsername] = useState(
    () => localStorage.getItem("webyard-name") || ""
  );

  const [room, setRoom] = useState(
    localStorage.getItem("webyard-room") || "YARD1"
  );

  const [place, setPlace] = useState(() => {
    const saved = localStorage.getItem("webyard-place");

    return DESTINATIONS[saved] ? saved : "beach";
  });

  const [joined, setJoined] = useState(false);

  const [players, setPlayers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [chat, setChat] = useState("");

  const [action, setAction] = useState("idle");
  const [detectedAction, setDetectedAction] = useState("idle");

  const [position, setPosition] = useState({
    x: 0,
    z: 4,
    r: 0
  });

  // ========================================
  // CAMERA STATE
  // ========================================

  const [stream, setStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState({});

  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [micEnabled, setMicEnabled] = useState(false);

  const [poseData, setPoseData] = useState(null);

  // ========================================
  // GENERAL STATE
  // ========================================

  const [status, setStatus] = useState("Not connected");
  const [error, setError] = useState("");

  // ========================================
  // REFERENCES
  // ========================================

  const socketRef = useRef(null);
  const streamRef = useRef(null);
  const videoRef = useRef(null);

  const peersRef = useRef({});
  const poseRef = useRef(null);

  const lastPoseRef = useRef(0);
  const poseFrameRef = useRef(null);

  const activeAction =
    action !== "idle" ? action : detectedAction;

  const setPositionStable = useCallback(data => {
    setPosition(data);
  }, []);

  // ========================================
  // CAMERA PREVIEW
  // ========================================

  useEffect(() => {
    if (!videoRef.current || !stream) return;

    videoRef.current.srcObject = stream;

    videoRef.current.play().catch(() => {});
  }, [stream]);

  // ========================================
  // MEDIAPIPE INITIALIZATION
  // ========================================

  useEffect(() => {
    let cancelled = false;

    async function initializePose() {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm"
        );

        const detector = await PoseLandmarker.createFromOptions(
          vision,
          {
            baseOptions: {
              modelAssetPath:
                "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task"
            },
            runningMode: "VIDEO",
            numPoses: 1
          }
        );

        if (cancelled) {
          detector.close();
          return;
        }

        poseRef.current = detector;
      } catch (error) {
        console.error("Pose tracking failed:", error);
      }
    }

    initializePose();

    return () => {
      cancelled = true;

      if (poseFrameRef.current) {
        cancelAnimationFrame(poseFrameRef.current);
      }

      poseRef.current?.close();
      poseRef.current = null;
    };
  }, []);

  // ========================================
  // BODY LANDMARK DETECTION
  // ========================================

  useEffect(() => {
    if (!stream) {
      setPoseData(null);
      setDetectedAction("idle");
      return;
    }

    const video = document.createElement("video");

    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;

    video.play().catch(console.error);

    let stopped = false;

    const detect = now => {
      if (stopped) return;

      const detector = poseRef.current;

      if (
        detector &&
        video.readyState >= 2 &&
        now - lastPoseRef.current > 100
      ) {
        lastPoseRef.current = now;

        try {
          const result = detector.detectForVideo(video, now);
          const landmarks = result.landmarks?.[0];

          if (landmarks?.length >= 33) {
            const cleanLandmarks = landmarks.map(point => ({
              x: point.x,
              y: point.y,
              z: point.z,
              visibility: point.visibility ?? 1
            }));

            setPoseData(cleanLandmarks);

            const leftShoulder = landmarks[11];
            const rightShoulder = landmarks[12];

            const leftWrist = landmarks[15];
            const rightWrist = landmarks[16];

            const leftHip = landmarks[23];
            const rightHip = landmarks[24];

            const leftKnee = landmarks[25];
            const rightKnee = landmarks[26];

            const leftRaised =
              (leftWrist.visibility ?? 1) > 0.45 &&
              (leftShoulder.visibility ?? 1) > 0.45 &&
              leftWrist.y < leftShoulder.y - 0.08;

            const rightRaised =
              (rightWrist.visibility ?? 1) > 0.45 &&
              (rightShoulder.visibility ?? 1) > 0.45 &&
              rightWrist.y < rightShoulder.y - 0.08;

            const bothVisible =
              [leftHip, rightHip, leftKnee, rightKnee]
                .every(point => (point.visibility ?? 1) > 0.45);

            const crouching =
              bothVisible &&
              leftKnee.y < leftHip.y + 0.12 &&
              rightKnee.y < rightHip.y + 0.12;

            let detected = "idle";

            if (leftRaised && rightRaised) {
              detected = "party";
            } else if (leftRaised || rightRaised) {
              detected = "wave";
            } else if (crouching) {
              detected = "sit";
            }

            setDetectedAction(detected);
          } else {
            setPoseData(null);
            setDetectedAction("idle");
          }
        } catch (error) {
          console.warn("Pose detection failed:", error);
        }
      }

      poseFrameRef.current = requestAnimationFrame(detect);
    };

    poseFrameRef.current = requestAnimationFrame(detect);

    return () => {
      stopped = true;

      cancelAnimationFrame(poseFrameRef.current);

      video.pause();
      video.srcObject = null;

      setPoseData(null);
    };
  }, [stream]);

  // ========================================
  // WEBRTC PEER CREATION
  // ========================================

  const createPeer = useCallback((peerId, makeOffer) => {
    if (peersRef.current[peerId]) {
      return peersRef.current[peerId];
    }

    const socket = socketRef.current;
    if (!socket) return null;

    const peer = new RTCPeerConnection({
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" }
      ]
    });

    peersRef.current[peerId] = peer;

    streamRef.current?.getTracks().forEach(track => {
      peer.addTrack(track, streamRef.current);
    });

    peer.ontrack = event => {
      const incoming =
        event.streams[0] ||
        new MediaStream([event.track]);

      setRemoteStreams(old => ({
        ...old,
        [peerId]: incoming
      }));
    };

    peer.onicecandidate = event => {
      if (event.candidate) {
        socket.emit("signal", {
          to: peerId,
          signal: {
            candidate: event.candidate
          }
        });
      }
    };

    peer.onconnectionstatechange = () => {
      if (
        peer.connectionState === "failed" ||
        peer.connectionState === "closed"
      ) {
        peer.close();
        delete peersRef.current[peerId];

        setRemoteStreams(old => {
          const copy = { ...old };
          delete copy[peerId];
          return copy;
        });
      }
    };

    if (makeOffer) {
      peer.createOffer()
        .then(offer => peer.setLocalDescription(offer))
        .then(() => {
          socket.emit("signal", {
            to: peerId,
            signal: {
              description: peer.localDescription
            }
          });
        })
        .catch(console.error);
    }

    return peer;
  }, []);
    // ========================================
  // JOIN MULTIPLAYER ROOM
  // ========================================

  const join = () => {
    const cleanName = username.trim();
    const cleanRoom = room.trim().toUpperCase();

    if (!cleanName) {
      setError("Enter your display name.");
      return;
    }

    if (cleanName.length > 24) {
      setError("Display name must be 24 characters or fewer.");
      return;
    }

    if (!/^[A-Z0-9]{3,12}$/.test(cleanRoom)) {
      setError("Room code must contain 3–12 letters or numbers.");
      return;
    }

    if (!DESTINATIONS[place]) {
      setError("Choose a valid destination.");
      return;
    }

    socketRef.current?.disconnect();

    setError("");
    setStatus("Connecting to WebYard...");

    const socket = io(SERVER, {
      path: "/api/socket-io/socket.io",
      transports: ["websocket"],
      timeout: 15000,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setStatus("Connected. Joining room...");

      socket.emit("join", {
        name: cleanName,
        code: cleanRoom,
        place,
        color: "#2878d0"
      });

      console.log("WebYard connected:", socket.id);
    });

    socket.on("joined", result => {
      setPlayers(result.players || []);

      localStorage.setItem("webyard-name", cleanName);
      localStorage.setItem("webyard-room", cleanRoom);
      localStorage.setItem("webyard-place", place);

      setJoined(true);
      setError("");
      setStatus("Connected to " + DESTINATIONS[place].label);
    });

    socket.on("room-error", message => {
      setError(message);
      setStatus("Could not join room");
    });

    socket.on("connect_error", error => {
      console.error("Socket error:", error);
      setError(error.message);
      setStatus("Connection failed");
    });

    socket.on("disconnect", reason => {
      setStatus("Disconnected: " + reason);
    });

    socket.on("player-joined", player => {
      setPlayers(old => [
        ...old.filter(p => p.id !== player.id),
        player
      ]);
    });

    socket.on("player-left", data => {
      const id = typeof data === "string" ? data : data.id;

      setPlayers(old => old.filter(p => p.id !== id));

      peersRef.current[id]?.close();
      delete peersRef.current[id];

      setRemoteStreams(old => {
        const copy = { ...old };
        delete copy[id];
        return copy;
      });
    });

    socket.on("player-moved", player => {
      setPlayers(old =>
        old.map(p =>
          p.id === player.id ? { ...p, ...player } : p
        )
      );
    });

    socket.on("chat", message => {
      setMessages(old => [...old.slice(-40), message]);
    });

    socket.on("call-peers", peer => {
      if (peer?.id) createPeer(peer.id, true);
    });

    socket.on("call-left", data => {
      const id = data?.id;
      if (!id) return;

      peersRef.current[id]?.close();
      delete peersRef.current[id];

      setRemoteStreams(old => {
        const copy = { ...old };
        delete copy[id];
        return copy;
      });
    });

    socket.on("signal", async message => {
      const peer = createPeer(message.from, false);
      if (!peer) return;

      try {
        const signal = message.signal || {};

        if (signal.description) {
          await peer.setRemoteDescription(signal.description);

          if (signal.description.type === "offer") {
            const answer = await peer.createAnswer();

            await peer.setLocalDescription(answer);

            socket.emit("signal", {
              to: message.from,
              signal: {
                description: peer.localDescription
              }
            });
          }
        }

        if (signal.candidate) {
          await peer.addIceCandidate(signal.candidate);
        }
      } catch (error) {
        console.error("WebRTC signaling error:", error);
      }
    });
  };

  // ========================================
  // ENABLE CAMERA AND MICROPHONE
  // ========================================

  const enableCamera = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera requires HTTPS or localhost.");
      }

      const media = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user"
        },
        audio: true
      });

      streamRef.current = media;
      setStream(media);

      setCameraEnabled(true);
      setMicEnabled(true);

      Object.values(peersRef.current).forEach(peer => {
        media.getTracks().forEach(track => {
          peer.addTrack(track, media);
        });
      });

      socketRef.current?.emit("call-join");

      setStatus("Camera and microphone connected");
      setError("");
    } catch (error) {
      console.error(error);

      setError(
        "Camera/microphone permission failed: " + error.message
      );
    }
  };

  // ========================================
  // CAMERA TOGGLE
  // ========================================

  const toggleCamera = () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;

    track.enabled = !track.enabled;
    setCameraEnabled(track.enabled);
  };

  // ========================================
  // MICROPHONE TOGGLE
  // ========================================

  const toggleMic = () => {
    const track = streamRef.current?.getAudioTracks()[0];
    if (!track) return;

    track.enabled = !track.enabled;
    setMicEnabled(track.enabled);
  };

  // ========================================
  // STOP CAMERA
  // ========================================

  const stopCamera = () => {
    socketRef.current?.emit("call-leave");

    Object.values(peersRef.current).forEach(peer => {
      peer.close();
    });

    peersRef.current = {};

    streamRef.current?.getTracks().forEach(track => {
      track.stop();
    });

    streamRef.current = null;

    setStream(null);
    setPoseData(null);
    setDetectedAction("idle");
    setRemoteStreams({});

    setCameraEnabled(false);
    setMicEnabled(false);
  };

  // ========================================
  // SEND CHAT
  // ========================================

  const sendChat = event => {
    event.preventDefault();

    if (!chat.trim()) return;

    socketRef.current?.emit("chat", {
      message: chat.trim()
    });

    setChat("");
  };

  // ========================================
  // LEAVE ROOM
  // ========================================

  const leave = () => {
    stopCamera();

    socketRef.current?.disconnect();
    socketRef.current = null;

    setJoined(false);
    setPlayers([]);
    setMessages([]);

    setStatus("Not connected");
    setError("");
  };

  // ========================================
  // CHANGE ANIMATION
  // ========================================

  const changeAction = next => {
    setAction(next);

    if (next !== "idle") {
      window.setTimeout(() => {
        setAction(old => old === next ? "idle" : old);
      }, 2500);
    }
  };

  // ========================================
  // DESTINATION PAGE
  // ========================================

  if (!joined) {
    return (
      <main className="home">
        <h1>🌍 WebYard</h1>

        <p>
          Travel around the world and meet friends in 3D.
        </p>

        <input
          placeholder="Your display name"
          value={username}
          onChange={e => setUsername(e.target.value)}
          maxLength={24}
        />

        <input
          placeholder="Room code"
          value={room}
          onChange={e => setRoom(e.target.value.toUpperCase())}
          maxLength={12}
        />

        <DestinationSelector
          place={place}
          setPlace={setPlace}
        />

        <button
          className="selected"
          onClick={join}
        >
          Enter WebYard
        </button>

        {error && (
          <p className="error">{error}</p>
        )}

        <p>{status}</p>
      </main>
    );
  }

  // ========================================
  // LOCAL PLAYER
  // ========================================

  const localPlayer = {
    id: "local",
    name: username,
    color: "#2878d0",
    ...position,
    a: activeAction
  };

  const destination = DESTINATIONS[place];

  // ========================================
  // MAIN 3D WORLD
  // ========================================

  return (
    <main className="world">
      <Canvas
        shadows
        camera={{
          position: [0, 7, 15],
          fov: 55
        }}
      >
        <color
          attach="background"
          args={["#a9c9e8"]}
        />

        <ambientLight intensity={1.2} />

        <directionalLight
          position={[8, 12, 5]}
          intensity={2}
          castShadow
        />

        <Scenery place={destination.scene} />

        <Player
          player={localPlayer}
          stream={stream}
          poseData={poseData}
        />

        {players.map(player => (
          <Player
            key={player.id}
            player={player}
            stream={remoteStreams[player.id]}
          />
        ))}

        <Movement
          socketRef={socketRef}
          action={activeAction}
          setPosition={setPositionStable}
        />

        <OrbitControls
          target={[0, 1, 0]}
          maxPolarAngle={Math.PI / 2.05}
        />
      </Canvas>

      {/* TOP PANEL */}

      <section className="panel top">
        <b>🌍 {destination.label}</b>

        <span>{destination.country}</span>
        <span>Room: {room}</span>
        <span>🟢 {status}</span>
        <span>Friends: {players.length}</span>
        <span>👤 {username}</span>

        <button
          onClick={enableCamera}
          disabled={!!stream}
        >
          {stream ? "Camera enabled" : "Enable camera & mic"}
        </button>

        <button onClick={leave}>
          Leave room
        </button>
      </section>

      {/* ACTION BAR */}

      <section className="panel bar">
        {ACTIONS.map(a => (
          <button
            key={a}
            className={activeAction === a ? "selected" : ""}
            onClick={() => changeAction(a)}
          >
            {a}
          </button>
        ))}
      </section>

      {/* CHAT */}

      <section className="panel chat">
        <h3>💬 Room Chat</h3>

        <div className="messages">
          {messages.slice(-8).map((m, i) => (
            <div key={i}>
              <b>{m.name}:</b> {m.message}
            </div>
          ))}
        </div>

        <form onSubmit={sendChat}>
          <input
            value={chat}
            onChange={e => setChat(e.target.value)}
            placeholder="Write a message..."
          />

          <button type="submit">
            Send
          </button>
        </form>
      </section>

      {/* CAMERA */}

      {stream && (
        <section className="panel camera-panel">
          <h3>📹 My Real Camera</h3>

          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
          />

          <div className="camera-buttons">
            <button onClick={toggleCamera}>
              {cameraEnabled ? "Turn camera off" : "Turn camera on"}
            </button>

            <button onClick={toggleMic}>
              {micEnabled ? "Mute microphone" : "Unmute microphone"}
            </button>

            <button onClick={stopCamera}>
              Stop camera and call
            </button>
          </div>

          <small>
            {poseData
              ? "Body landmarks detected"
              : "Waiting for full body detection"}
          </small>
        </section>
      )}

      {/* HELP */}

      <div className="help">
        WASD / Arrows: Move · Shift: Run
        <br />
        Raise one hand: Wave · Raise both hands: Party · Crouch: Sit
      </div>

      {error && (
        <div className="panel error-box">
          {error}
        </div>
      )}
    </main>
  );
}