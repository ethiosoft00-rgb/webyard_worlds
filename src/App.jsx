
import {
  useCallback,
  useEffect,
  useRef,
  useState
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

// =====================================================
// SERVER CONNECTION
// =====================================================

const SERVER =
  import.meta.env.VITE_SERVER_URL ||
  "http://localhost:3001";

// =====================================================
// DESTINATIONS
// =====================================================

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

  // WORLD DESTINATIONS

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

// =====================================================
// PLAYER ACTIONS
// =====================================================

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

// =====================================================
// COUNTRY GROUPS
// =====================================================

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

// =====================================================
// PLAYER COMPONENT
// =====================================================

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
        0,
        player.z || 0
      ]}
      rotation={[
        0,
        player.r || 0,
        0
      ]}
    >
      <group position={[0.75, 0, 0]}>
        <Human
          animation={player.a || "idle"}
          color={player.color || "#2878d0"}
          poseData={poseData}
        />
      </group>

      {hasVideo && (
        <group position={[-0.75, 0, 0.1]}>
          <VideoPerson
            stream={stream}
            animation={player.a || "idle"}
          />
        </group>
      )}
    </group>
  );
}

// =====================================================
// PLAYER MOVEMENT
// =====================================================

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
          ...position.current,
          a: nextAction
        };

        setPosition(data);

        socketRef.current?.emit("move", data);
      }

      frame = requestAnimationFrame(update);
    };

    frame = requestAnimationFrame(update);

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [action, socketRef, setPosition]);

  return null;
}

// =====================================================
// DESTINATION SELECTOR
// =====================================================

function DestinationSelector({
  place,
  setPlace
}) {
  const [search, setSearch] = useState("");

  const filtered = Object.entries(DESTINATIONS).filter(
    ([id, item]) =>
      `${id} ${item.label} ${item.country}`
        .toLowerCase()
        .includes(search.toLowerCase())
  );

  return (
    <div className="destination-selector">

      <h2>🌍 Explore Amazing Places</h2>

      <p>
        Choose a destination and invite your friends.
      </p>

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

// =====================================================
// MAIN APPLICATION
// =====================================================

export default function App() {

  // USER INFORMATION

  const [name, setName] = useState(
    localStorage.getItem("webyard-name") || ""
  );

  const [room, setRoom] = useState(
    localStorage.getItem("webyard-room") || "YARD1"
  );

  const [place, setPlace] = useState(() => {
    const saved = localStorage.getItem("webyard-place");

    return DESTINATIONS[saved] ? saved : "beach";
  });

  // MULTIPLAYER STATE

  const [joined, setJoined] = useState(false);

  const [players, setPlayers] = useState([]);

  const [messages, setMessages] = useState([]);

  const [chat, setChat] = useState("");

  // ANIMATION

  const [action, setAction] = useState("idle");

  const [detectedAction, setDetectedAction] =
    useState("idle");

  const activeAction =
    action !== "idle" ? action : detectedAction;

  // POSITION

  const [position, setPosition] = useState({
    x: 0,
    z: 4,
    r: 0
  });

  // CAMERA AND MICROPHONE

  const [stream, setStream] = useState(null);

  const [remoteStreams, setRemoteStreams] = useState({});

  const [cameraEnabled, setCameraEnabled] =
    useState(false);

  const [micEnabled, setMicEnabled] =
    useState(false);

  // STATUS

  const [status, setStatus] =
    useState("Not connected");

  const [error, setError] = useState("");

  // BODY TRACKING

  const [poseData, setPoseData] = useState(null);

  // REFERENCES

  const socketRef = useRef(null);

  const streamRef = useRef(null);

  const videoRef = useRef(null);

  const peersRef = useRef({});

  const poseRef = useRef(null);

  const poseFrameRef = useRef(null);

  const lastPoseRef = useRef(0);

  // STABLE POSITION FUNCTION

  const setPositionStable = useCallback(data => {
    setPosition(data);
  }, []);

  // ===================================================
  // CAMERA PREVIEW
  // ===================================================

  useEffect(() => {
    if (!videoRef.current || !stream) return;

    videoRef.current.srcObject = stream;

    videoRef.current.play().catch(() => {});
  }, [stream]);

  // ===================================================
  // MEDIAPIPE INITIALIZATION
  // ===================================================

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

        setStatus("Body tracking ready");

      } catch (e) {
        console.error("Pose tracking failed:", e);

        setError(
          "Body tracking could not load. Check your internet connection."
        );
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

  // ===================================================
  // BODY LANDMARK DETECTION
  // ===================================================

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
          const result = detector.detectForVideo(
            video,
            now
          );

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
              (leftHip.visibility ?? 1) > 0.45 &&
              (rightHip.visibility ?? 1) > 0.45 &&
              (leftKnee.visibility ?? 1) > 0.45 &&
              (rightKnee.visibility ?? 1) > 0.45;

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

        } catch (e) {
          console.warn(
            "Pose detection frame failed:",
            e
          );
        }
      }

      poseFrameRef.current =
        requestAnimationFrame(detect);
    };

    poseFrameRef.current =
      requestAnimationFrame(detect);

    return () => {
      stopped = true;

      cancelAnimationFrame(poseFrameRef.current);

      video.pause();
      video.srcObject = null;

      setPoseData(null);
    };
  }, [stream]);

  // ===================================================
  // WEBRTC PEER CREATION
  // ===================================================

  const createPeer = useCallback((peerId, makeOffer) => {

    if (peersRef.current[peerId]) {
      return peersRef.current[peerId];
    }

    const socket = socketRef.current;

    if (!socket) return null;

    const peer = new RTCPeerConnection({
      iceServers: [
        {
          urls: "stun:stun.l.google.com:19302"
        },
        {
          urls: "stun:stun1.l.google.com:19302"
        }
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
          candidate: event.candidate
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
            description: peer.localDescription
          });
        })
        .catch(console.error);
    }

    return peer;

  }, []);

  // ===================================================
  // JOIN MULTIPLAYER ROOM
  // ===================================================

  const join = () => {

    if (!name.trim() || !room.trim()) {
      setError("Enter your name and room code.");
      return;
    }

    if (!DESTINATIONS[place]) {
      setError("Please choose a valid destination.");
      return;
    }

    if (socketRef.current?.connected) {
      return;
    }

    setError("");

    setStatus("Connecting to WebYard server...");

    const socket = io(SERVER, {
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 5,
      timeout: 10000
    });

    socketRef.current = socket;

    socket.on("connect", () => {

      setStatus("Joining destination...");

      socket.emit(
        "join",
        {
          name: name.trim(),
          code: room.trim().toUpperCase(),
          place,
          color: "#2878d0"
        },
        reply => {

          if (reply?.error) {
            setError(reply.error);
            setStatus("Unable to join");

            socket.disconnect();

            return;
          }

          setPlayers(reply.players || []);

          localStorage.setItem(
            "webyard-name",
            name.trim()
          );

          localStorage.setItem(
            "webyard-room",
            room.trim().toUpperCase()
          );

          localStorage.setItem(
            "webyard-place",
            place
          );

          setJoined(true);

          setError("");

          setStatus(
            "Connected to " +
            DESTINATIONS[place].label
          );
        }
      );
    });

    socket.on("connect_error", error => {
      console.error("Connection error:", error);

      setError(
        "Cannot connect to the server. Make sure backend port 3001 is running."
      );

      setStatus("Disconnected");
    });

    socket.on("disconnect", reason => {
      console.log("Socket disconnected:", reason);

      if (reason !== "io client disconnect") {
        setStatus("Connection lost");
      }
    });

    // NEW PLAYER

    socket.on("player-joined", player => {
      setPlayers(old => [
        ...old.filter(p => p.id !== player.id),
        player
      ]);
    });

    // PLAYER LEFT

    socket.on("player-left", id => {

      setPlayers(old =>
        old.filter(p => p.id !== id)
      );

      peersRef.current[id]?.close();

      delete peersRef.current[id];

      setRemoteStreams(old => {
        const copy = { ...old };

        delete copy[id];

        return copy;
      });
    });

    // PLAYER MOVEMENT

    socket.on("player-moved", player => {
      setPlayers(old =>
        old.map(p =>
          p.id === player.id
            ? { ...p, ...player }
            : p
        )
      );
    });

    // CHAT

    socket.on("chat", message => {
      setMessages(old => [
        ...old.slice(-40),
        message
      ]);
    });

    // VIDEO CALL EXISTING PARTICIPANTS

    socket.on("call-peers", peerIds => {
      peerIds.forEach(id => {
        createPeer(id, true);
      });
    });

    // VIDEO CALL NEW PARTICIPANT

    socket.on("call-peer-joined", peerId => {
      createPeer(peerId, false);
    });

    // WEBRTC SIGNALING

    socket.on("signal", async message => {

      const peer = createPeer(message.from, false);

      if (!peer) return;

      try {

        if (message.description) {

          await peer.setRemoteDescription(
            message.description
          );

          if (message.description.type === "offer") {

            const answer = await peer.createAnswer();

            await peer.setLocalDescription(answer);

            socket.emit("signal", {
              to: message.from,
              description: peer.localDescription
            });
          }
        }

        if (message.candidate && peer.remoteDescription) {
          await peer.addIceCandidate(
            message.candidate
          );
        }

      } catch (e) {
        console.error(
          "WebRTC signaling error:",
          e
        );
      }
    });
  };

  // ===================================================
  // ENABLE CAMERA AND MICROPHONE
  // ===================================================

  const enableCamera = async () => {

    try {

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          "Camera access requires localhost or HTTPS."
        );
      }

      const media =
        await navigator.mediaDevices.getUserMedia({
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

    } catch (e) {

      console.error(e);

      setError(
        "Camera/microphone permission failed: " +
        e.message
      );
    }
  };

  // ===================================================
  // TOGGLE CAMERA
  // ===================================================

  const toggleCamera = () => {

    const track =
      streamRef.current?.getVideoTracks()[0];

    if (!track) return;

    track.enabled = !track.enabled;

    setCameraEnabled(track.enabled);
  };

  // ===================================================
  // TOGGLE MICROPHONE
  // ===================================================

  const toggleMic = () => {

    const track =
      streamRef.current?.getAudioTracks()[0];

    if (!track) return;

    track.enabled = !track.enabled;

    setMicEnabled(track.enabled);
  };

  // ===================================================
  // STOP CAMERA
  // ===================================================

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

    setStatus("Camera stopped");
  };

  // ===================================================
  // SEND CHAT MESSAGE
  // ===================================================

  const sendChat = event => {

    event.preventDefault();

    if (!chat.trim()) return;

    if (!socketRef.current?.connected) {
      setError("You are not connected to the room.");
      return;
    }

    socketRef.current.emit(
      "chat",
      chat.trim()
    );

    setChat("");
  };

  // ===================================================
  // LEAVE ROOM
  // ===================================================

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

  // ===================================================
  // CHANGE ANIMATION
  // ===================================================

  const changeAction = next => {

    setAction(next);

    if (next !== "idle") {

      window.setTimeout(() => {

        setAction(old =>
          old === next ? "idle" : old
        );

      }, 2500);
    }
  };

  // ===================================================
  // CLEANUP ON UNMOUNT
  // ===================================================

  useEffect(() => {
    return () => {

      socketRef.current?.disconnect();

      streamRef.current?.getTracks().forEach(track => {
        track.stop();
      });

      Object.values(peersRef.current).forEach(peer => {
        peer.close();
      });
    };
  }, []);

  // ===================================================
  // HOME PAGE
  // ===================================================

  if (!joined) {

    return (
      <main className="home">

        <h1>🌍 WebYard</h1>

        <p>
          Travel around the world and meet friends in 3D.
        </p>

        <input
          placeholder="Your display name"
          value={name}
          onChange={e => setName(e.target.value)}
        />

        <input
          placeholder="Room code"
          value={room}
          onChange={e =>
            setRoom(e.target.value.toUpperCase())
          }
        />

        <DestinationSelector
          place={place}
          setPlace={setPlace}
        />

        <button
          type="button"
          className="selected"
          onClick={join}
          disabled={status === "Connecting to WebYard server..." ||
                    status === "Joining destination..."}
        >
          Enter WebYard
        </button>

        {status !== "Not connected" && (
          <p className="status">
            {status}
          </p>
        )}

        {error && (
          <p className="error">
            {error}
          </p>
        )}

      </main>
    );
  }

  // ===================================================
  // LOCAL PLAYER
  // ===================================================

  const localPlayer = {
    id: "local",
    name,
    color: "#2878d0",
    ...position,
    a: activeAction
  };

  const destination = DESTINATIONS[place];

  // ===================================================
  // 3D WORLD
  // ===================================================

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

        <span>
          {destination.country} · Room {room}
        </span>

        <span>
          🟢 {status}
        </span>

        <span>
          Friends: {players.length}
        </span>

        <button
          onClick={enableCamera}
          disabled={!!stream}
        >
          {stream
            ? "Camera enabled"
            : "Enable camera & mic"}
        </button>

        <button onClick={leave}>
          Leave room
        </button>

      </section>

      {/* ACTION BUTTONS */}

      <section className="panel bar">

        {ACTIONS.map(a => (

          <button
            key={a}
            className={
              activeAction === a ? "selected" : ""
            }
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

            <div key={m.id || i}>
              <b>{m.name}:</b> {m.body}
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

      {/* CAMERA PANEL */}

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
              {cameraEnabled
                ? "Turn camera off"
                : "Turn camera on"}
            </button>

            <button onClick={toggleMic}>
              {micEnabled
                ? "Mute microphone"
                : "Unmute microphone"}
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
