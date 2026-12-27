import React, { useState, useEffect, useRef, useCallback, useMemo, Component, Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import { io } from "socket.io-client";
import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";
import VideoPerson from "./VideoBody.jsx";
import Social from "./Social.jsx";
import * as THREE from "three";
import "./App.css";

// ===== from World.jsx =====
const World = (() => {
const KIND = {
  lalibela: "church", tana: "lake", tana_monastery: "lake", gondar: "castle", axum: "obelisk",
  simien: "mountain", harar: "town", sof_omar: "cave", omo: "river", awash: "river",
  pyramids: "pyramid", eiffel: "tower", great_wall: "wall", taj_mahal: "dome", grand_canyon: "cave",
  maldives: "lake", santorini: "town", machu_picchu: "mountain", colosseum: "arena", petra: "cave",
  mount_fuji: "mountain", victoria_falls: "falls"
};

const Box = ({ p, s, c }) => (
  <mesh position={p} castShadow receiveShadow><boxGeometry args={s} /><meshStandardMaterial color={c} /></mesh>
);
const Cone = ({ p, r, h, c, n = 16, wire = false }) => (
  <mesh position={p} rotation={[0, Math.PI / 4, 0]} castShadow>
    <coneGeometry args={[r, h, n]} /><meshStandardMaterial color={c} wireframe={wire} />
  </mesh>
);
const Ball = ({ p, r, c }) => (
  <mesh position={p}><sphereGeometry args={[r, 16, 12]} /><meshStandardMaterial color={c} /></mesh>
);
const list = n => Array.from({ length: n }, (_, i) => i);
const Tree = ({ p }) => (
  <group position={p}><Box p={[0, 0.7, 0]} s={[0.3, 1.4, 0.3]} c="#6b4423" /><Ball p={[0, 1.9, 0]} r={0.9} c="#2f7d32" /></group>
);

function Landmark({ kind }) {
  switch (kind) {
    case "pyramid": return <>{[[-8, 7], [1, 10], [9, 6]].map(([x, h]) => <Cone key={x} p={[x, h / 2, -15]} r={h * 0.75} h={h} n={4} c="#d9b36c" />)}</>;
    case "tower": return <group position={[0, 0, -13]}><Cone p={[0, 6, 0]} r={4} h={12} n={4} c="#5b4636" wire /><Box p={[0, 3, 0]} s={[4.4, 0.3, 4.4]} c="#5b4636" /><Box p={[0, 13, 0]} s={[0.2, 3, 0.2]} c="#5b4636" /></group>;
    case "wall": return <>{list(13).map(i => <Box key={i} p={[i * 3 - 18, 1 + Math.sin(i / 2), -13]} s={[3, 2, 1.5]} c="#9a8c78" />)}{[-12, 0, 12].map(x => <Box key={x} p={[x, 3, -13]} s={[2.5, 6, 2.5]} c="#857661" />)}</>;
    case "dome": return <group position={[0, 0, -13]}><Box p={[0, 2, 0]} s={[8, 4, 5]} c="#f4f1ea" /><Ball p={[0, 5, 0]} r={2.3} c="#ffffff" />{[-6, 6].map(x => <Box key={x} p={[x, 4, 0]} s={[0.7, 8, 0.7]} c="#f4f1ea" />)}<Box p={[0, 1.2, 2.55]} s={[1.6, 2.4, 0.1]} c="#6b5b4b" /></group>;
    case "arena": return <>{list(20).map(i => { const a = Math.PI + (i / 19) * Math.PI; return <Box key={i} p={[Math.cos(a) * 15, i % 6 ? 2.5 : 1.5, Math.sin(a) * 15]} s={[1.6, i % 6 ? 5 : 3, 1.6]} c="#c8a97e" />; })}</>;
    case "church": return <group position={[0, 0, -12]}><Box p={[0, 2.5, 0]} s={[3, 5, 9]} c="#a4553a" /><Box p={[0, 2.5, 0]} s={[9, 5, 3]} c="#a4553a" /><Box p={[0, 5.1, 0]} s={[0.4, 0.1, 7]} c="#5e2f20" /><Box p={[0, 5.1, 0]} s={[7, 0.1, 0.4]} c="#5e2f20" /></group>;
    case "castle": return <group position={[0, 0, -14]}><Box p={[0, 2.5, 0]} s={[12, 5, 4]} c="#9c7a5b" />{[-6.5, 6.5].map(x => <group key={x}><Box p={[x, 3.5, 0]} s={[3, 7, 3]} c="#8a6a4d" /><Ball p={[x, 7, 0]} r={1.5} c="#8a6a4d" /></group>)}</group>;
    case "obelisk": return <>{[[-7, 7], [0, 12], [7, 9]].map(([x, h]) => <group key={x}><Box p={[x, h / 2, -13]} s={[1.3, h, 0.9]} c="#7d7468" /><Ball p={[x, h, -13]} r={0.65} c="#7d7468" /></group>)}</>;
    case "mountain": return <>{[[-13, 9], [0, 14], [13, 10]].map(([x, h]) => <group key={x}><Cone p={[x, h / 2, -26]} r={h * 0.8} h={h} c="#5d6d56" /><Cone p={[x, h * 0.875, -26]} r={h * 0.21} h={h * 0.26} c="#ffffff" /></group>)}</>;
    case "town": return <>{list(14).map(i => <group key={i} position={[(i % 7) * 4.5 - 13.5, 0, i < 7 ? -11 : -16]}><Box p={[0, 1.3, 0]} s={[3.2, 2.6, 3]} c={["#f5f5f0", "#e8c39e", "#cfe3f0"][i % 3]} /><Ball p={[0, 2.6, 0]} r={1.1} c={i % 2 ? "#2a6fb5" : "#d9d3c7"} /></group>)}</>;
    case "cave": return <>{list(16).map(i => <Cone key={i} p={[i * 2.6 - 20, 3 + (i % 3), -15 - (i % 2) * 3]} r={2.4} h={6 + (i % 3) * 2} n={6} c={i % 2 ? "#b5653b" : "#c98455"} />)}</>;
    case "falls": return <><Box p={[0, 5, -17]} s={[30, 10, 2]} c="#4e5d44" />{[-6, 0, 6].map(x => <Box key={x} p={[x, 5, -15.9]} s={[3.5, 10, 0.1]} c="#dff4ff" />)}<Box p={[0, 0.02, -12]} s={[30, 0.05, 7]} c="#3b9ed8" /></>;
    case "lake": return <><Box p={[0, 0.02, -16]} s={[44, 0.05, 14]} c="#2389c9" /><Box p={[-6, 0.3, -13]} s={[3, 0.4, 1]} c="#c9a45c" />{[-10, -7, 8, 11].map(x => <Tree key={x} p={[x, 0, -20]} />)}</>;
    default: return <><Box p={[0, 0.02, -12]} s={[44, 0.05, 5]} c="#3b8fb0" />{list(12).map(i => <Tree key={i} p={[i * 3.6 - 20, 0, -17 - (i % 3) * 2]} />)}</>;
  }
}

// Townspeople who walk around the community
function Person({ i }) {
  const ref = useRef();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * (0.12 + i * 0.015) + i * 1.3;
    const r = 7 + (i % 4) * 2.2;
    ref.current.position.set(Math.cos(t) * r, Math.abs(Math.sin(t * 30)) * 0.08, Math.sin(t) * r);
  });
  return (
    <group ref={ref}>
      <Box p={[0, 0.75, 0]} s={[0.45, 0.9, 0.3]} c={["#c0392b", "#2980b9", "#f39c12", "#27ae60"][i % 4]} />
      <Ball p={[0, 1.45, 0]} r={0.25} c="#8d5a3b" />
    </group>
  );
}

function World({ place, plain }) {
  const kind = KIND[place] || "river";
  const green = ["river", "mountain", "falls", "lake"].includes(kind);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color={green ? "#6f9e4c" : "#cfb27c"} />
      </mesh>
      {!plain && <Landmark kind={kind} />}
      {[-19, 19].map(x => <Tree key={x} p={[x, 0, 4]} />)}
    </group>
  );
}

return World;
})();

// ===== from Places.jsx =====
const Scenery = (() => {
const Box = ({ p, s, c, ...props }) => (
  <mesh position={p} castShadow receiveShadow {...props}>
    <boxGeometry args={s} /><meshStandardMaterial color={c} />
  </mesh>
);
const Cyl = ({ p, a, c, rot }) => (
  <mesh position={p} rotation={rot} castShadow>
    <cylinderGeometry args={a} /><meshStandardMaterial color={c} />
  </mesh>
);
const Blob = ({ p, r, c, s }) => (
  <mesh position={p} scale={s} castShadow>
    <icosahedronGeometry args={[r, 1]} /><meshStandardMaterial color={c} flatShading />
  </mesh>
);

// Speckled texture so the ground is not one flat colour.
function Ground({ color }) {
  const map = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const g = canvas.getContext("2d");
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) {
      const v = 180 + Math.floor(Math.random() * 75);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
    }
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(9, 9);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]} receiveShadow>
      <planeGeometry args={[80, 80]} />
      <meshStandardMaterial color={color} map={map} roughness={1} />
    </mesh>
  );
}

function Water({ p, size }) {
  const geo = useRef();
  useFrame(({ clock }) => {
    const pos = geo.current.attributes.position, t = clock.elapsedTime;
    for (let i = 0; i < pos.count; i++) {
      pos.setZ(i, Math.sin(pos.getX(i) * 1.3 + t * 1.6) * 0.025 + Math.cos(pos.getY(i) * 1.7 + t) * 0.02);
    }
    pos.needsUpdate = true;
    geo.current.computeVertexNormals();
  });
  return (
    <mesh position={p} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry ref={geo} args={[...size, 64, 24]} />
      <meshStandardMaterial color="#1596cc" roughness={0.15} metalness={0.3} transparent opacity={0.88} />
    </mesh>
  );
}

const Tree = ({ position, scale = 1 }) => (
  <group position={position} scale={scale}>
    <Cyl p={[0, 1, 0]} a={[0.14, 0.26, 2, 10]} c="#6b4428" />
    <Blob p={[0, 2.6, 0]} r={1.1} c="#2f7d3f" />
    <Blob p={[0.7, 2.3, 0.2]} r={0.7} c="#3f9450" />
    <Blob p={[-0.6, 2.4, -0.3]} r={0.75} c="#256b36" />
    <Blob p={[0.1, 3.4, 0]} r={0.7} c="#47a056" />
  </group>
);

const Palm = ({ position }) => (
  <group position={position}>
    <Cyl p={[0, 1.8, 0]} a={[0.13, 0.23, 3.6, 10]} c="#8a6840" />
    {[0, 1, 2, 3, 4, 5, 6].map(i => (
      <group key={i} position={[0, 3.6, 0]} rotation={[0, i * 0.9, -0.35]}>
        <Blob p={[0.9, 0, 0]} r={1} c="#2e8b4a" s={[1, 0.08, 0.28]} />
      </group>
    ))}
    <Blob p={[0.15, 3.4, 0.1]} r={0.17} c="#5d3f22" />
  </group>
);

const Lamp = ({ position }) => (
  <group position={position}>
    <Cyl p={[0, 1.5, 0]} a={[0.06, 0.09, 3, 8]} c="#2b2f36" />
    <mesh position={[0, 3.1, 0]}>
      <sphereGeometry args={[0.2, 16, 16]} />
      <meshStandardMaterial color="#fff3c4" emissive="#ffd86b" emissiveIntensity={1.2} />
    </mesh>
  </group>
);

function Zone({ p, size = [3, 3], color = "#f5c542", action, onInteract }) {
  return (
    <mesh position={p} rotation={[-Math.PI / 2, 0, 0]} onClick={() => onInteract?.(action)}>
      <planeGeometry args={size} />
      <meshBasicMaterial color={color} transparent opacity={0.15} depthWrite={false} />
    </mesh>
  );
}

const Building = ({ position, color, height, onInteract }) => (
  <group position={position}>
    <Box p={[0, height / 2, 0]} s={[3.4, height, 3.4]} c={color} />
    <Box p={[0, height + 0.15, 0]} s={[3.7, 0.3, 3.7]} c="#303b50" />
    <Box p={[0, 0.8, 1.73]} s={[0.9, 1.6, 0.08]} c="#24344c" />
    {Array.from({ length: Math.floor(height) - 2 }, (_, row) =>
      [-1.05, 0, 1.05].map(x => (
        <Box key={`${row}${x}`} p={[x, 2.4 + row, 1.72]} s={[0.6, 0.6, 0.06]} c="#8fc8ea" />
      ))
    )}
    <Zone p={[0, 0.02, 2.6]} size={[2, 1.5]} action="building" onInteract={onInteract} />
  </group>
);

const Bench = ({ position, onInteract }) => (
  <group position={position}>
    {[-0.18, 0, 0.18].map(z => <Box key={z} p={[0, 0.5, z]} s={[2, 0.08, 0.15]} c="#8d5a30" />)}
    {[0.8, 1.05].map(y => <Box key={y} p={[0, y, -0.3]} s={[2, 0.17, 0.08]} c="#8d5a30" />)}
    {[-0.85, 0.85].map(x => (
      <group key={x}>
        <Box p={[x, 0.25, 0]} s={[0.1, 0.5, 0.5]} c="#333333" />
        <Box p={[x, 0.82, -0.32]} s={[0.1, 0.65, 0.06]} c="#333333" />
      </group>
    ))}
    <Zone p={[0, 0.03, 0.4]} size={[2.4, 1.8]} action="sit" onInteract={onInteract} />
  </group>
);

const Desk = ({ onInteract }) => (
  <group>
    <Box p={[0, 0.85, 0]} s={[2.2, 0.12, 1.1]} c="#80552f" />
    {[-1, 1].map(x => <Box key={x} p={[x, 0.4, 0]} s={[0.1, 0.8, 0.9]} c="#49331f" />)}
    <Box p={[0, 1.3, -0.3]} s={[0.9, 0.55, 0.06]} c="#1a1f28" />
    <Box p={[0, 0.98, -0.3]} s={[0.1, 0.16, 0.1]} c="#1a1f28" />
    <Zone p={[0, 0.02, 0.9]} size={[2.5, 2]} action="work" color="#38a8ff" onInteract={onInteract} />
  </group>
);

const SPOTS = [[-12, -10], [-12, 0], [-12, 10], [12, -10], [12, 0], [12, 10], [-7, -14], [7, -14], [-16, -4], [16, 5]];
const GROUND = { city: "#7b828c", forest: "#4f8f50", beach: "#ecd39c", park: "#73b764", pool: "#d9d2c3" };

function Scenery({ place = "beach", onInteract }) {
  const act = { onInteract };
  return (
    <group>
      <Ground color={GROUND[place] || GROUND.park} />

      {place === "city" && <>
        <Box p={[0, -0.08, 5]} s={[45, 0.04, 4]} c="#3a3e45" />
        {Array.from({ length: 11 }, (_, i) => <Box key={i} p={[i * 4 - 20, -0.05, 5]} s={[1.6, 0.02, 0.14]} c="#f4f4f4" />)}
        <Building position={[-8, 0, -8]} color="#c6c9d0" height={6} {...act} />
        <Building position={[8, 0, -8]} color="#d2bca2" height={8} {...act} />
        <Building position={[-9, 0, 11]} color="#b2c9d6" height={5} {...act} />
        <Building position={[9, 0, 11]} color="#d3d1c4" height={7} {...act} />
        <Desk {...act} />
        {[-12, -4, 4, 12].map(x => <Lamp key={x} position={[x, 0, 2.5]} />)}
      </>}

      {(place === "forest" || place === "park") && <>
        {SPOTS.map(([x, z], i) => <Tree key={i} position={[x, 0, z]} scale={i % 2 ? 0.85 : 1.15} />)}
        <Bench position={[0, 0, 3]} {...act} />
        {SPOTS.map(([x, z], i) => <Blob key={i} p={[x * 0.75, 0.2, z * 0.8]} r={0.4} c="#3c8a43" />)}
      </>}
      {place === "forest" && <>
        {SPOTS.map(([x, z], i) => <Tree key={i} position={[x * 1.4, 0, z * 1.3 - 3]} />)}
        <Zone p={[0, 0.02, -3]} action="explore" color="#46c46a" {...act} />
      </>}
      {place === "park" && <>
        <Box p={[0, -0.08, 0]} s={[2.4, 0.04, 45]} c="#cbb994" />
        <Bench position={[-5, 0, -4]} {...act} />
        <Lamp position={[-2, 0, -2]} /><Lamp position={[2, 0, 6]} />
        <Zone p={[4, 0.02, -3]} action="dance" {...act} />
      </>}

      {place === "beach" && <>
        <Water p={[0, -0.02, -18]} size={[80, 21]} />
        {[-13, -10, 11, 14].map((x, i) => <Palm key={x} position={[x, 0, i % 2 ? 4 : -4]} />)}
        {[-8, 8].map(x => (
          <group key={x} position={[x, 0, -3]}>
            <Cyl p={[0, 1.2, 0]} a={[0.05, 0.05, 2.4, 8]} c="#72502f" />
            <mesh position={[0, 2.5, 0]} castShadow>
              <coneGeometry args={[1.3, 0.55, 12]} /><meshStandardMaterial color="#f0663c" />
            </mesh>
            <Box p={[0.8, 0.05, 0.6]} s={[0.9, 0.08, 2]} c="#3f8fd1" />
          </group>
        ))}
        <Bench position={[0, 0, 2]} {...act} />
        <Zone p={[0, 0.06, -10]} size={[12, 4]} action="swim" color="#159fd1" {...act} />
        <Zone p={[0, 0.02, -5]} size={[8, 3]} action="float" color="#38a8ff" {...act} />
      </>}

      {place === "pool" && <>
        <Water p={[0, 0.02, 0]} size={[12, 8]} />
        {[-4.2, 4.2].map(z => <Box key={z} p={[0, 0.02, z]} s={[13, 0.18, 0.5]} c="#ffffff" />)}
        {[-6.25, 6.25].map(x => <Box key={x} p={[x, 0.02, 0]} s={[0.5, 0.18, 8]} c="#ffffff" />)}
        {[-0.3, 0.3].map(x => <Cyl key={x} p={[5 + x, 0.45, -4.1]} a={[0.04, 0.04, 0.9, 8]} c="#cfd5da" />)}
        <Zone p={[0, 0.1, 0]} size={[11, 7]} action="swim" color="#ffffff" {...act} />
        <Bench position={[-9, 0, 4]} {...act} />
        <Bench position={[9, 0, 4]} {...act} />
        {[-11, 11].map(x => <Palm key={x} position={[x, 0, -6]} />)}
      </>}
    </group>
  );
}

return Scenery;
})();

// ===== from HumanBody.jsx =====
const Human = (() => {
const SKIN = "#c98f68";
const HAIR = "#211a1c";
const PANTS = "#26334b";
const SHOE = "#171b25";

const { sin, cos, abs, PI } = Math;

const clamp = THREE.MathUtils.clamp;

function createPose(animation, t) {
  const p = {
    y: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    hx: 0,
    hz: 0,
    L: [0, -0.07, -0.12],
    R: [0, -0.07, -0.12],
    LL: [0, 0],
    RL: [0, 0]
  };

  const both = (x, inward, elbow) => {
    p.L = [x, inward, elbow];
    p.R = [x, -inward, elbow];
  };

  switch (animation) {
    case "walk":
    case "run": {
      const running = animation === "run";
      const speed = running ? 11 : 7;
      const amount = running ? 0.85 : 0.48;
      const w = t * speed;
      const s = sin(w) * amount;

      p.LL = [s, Math.max(0, cos(w + PI)) * 0.8];
      p.RL = [-s, Math.max(0, cos(w)) * 0.8];

      p.L = [-s * 0.8, -0.07, -0.25];
      p.R = [s * 0.8, -0.07, -0.25];

      p.y = abs(cos(w * 2)) * (running ? 0.07 : 0.025);
      p.rx = running ? 0.16 : 0.03;
      break;
    }

    case "sit":
    case "work": {
      p.y = -0.38;
      p.LL = [-1.3, 1.35];
      p.RL = [-1.3, 1.35];

      both(-0.35, 0.1, -0.9);

      if (animation === "work") {
        p.rx = 0.1;
        p.hx = 0.2;
        p.L = [-0.45, 0.1, -1.2 + sin(t * 9) * 0.1];
        p.R = [-0.45, 0.1, -1.2 + cos(t * 11) * 0.1];
      }
      break;
    }

    case "jump":
      p.y = abs(sin(t * 6)) * 0.5;
      both(-2.6, -0.2, -0.2);
      p.LL = [-0.5, 0.9];
      p.RL = [-0.5, 0.9];
      break;

    case "swim":
      p.y = -0.35 + sin(t * 3) * 0.05;
      p.rx = 1.35;
      p.hx = -0.5;

      p.L = [sin(t * 4) * 0.8, -0.15, -0.3];
      p.R = [-sin(t * 4) * 0.8, -0.15, -0.3];

      p.LL = [sin(t * 5) * 0.3, 0.2];
      p.RL = [-sin(t * 5) * 0.3, 0.2];
      break;

    case "float":
      p.y = -0.35 + sin(t * 1.5) * 0.06;
      p.rx = -1.35;
      both(0, -1.2, -0.1);
      break;

    case "dance":
      p.ry = sin(t * 3) * 0.4;
      p.rz = sin(t * 6) * 0.08;
      p.y = abs(sin(t * 6)) * 0.08;

      p.L = [-0.6 + sin(t * 6) * 0.5, -0.5, -1.4];
      p.R = [-0.6 - sin(t * 6) * 0.5, 0.5, -1.4];

      p.LL = [-abs(sin(t * 3)) * 0.3, 0.5];
      p.RL = [-abs(cos(t * 3)) * 0.3, 0.5];
      break;

    case "wave":
      p.R = [-2.3 + sin(t * 9) * 0.15, -0.5, -0.5 + sin(t * 9) * 0.4];
      break;

    case "clap":
      p.L = [-0.7, -0.25 + abs(sin(t * 9)) * 0.2, -1.1];
      p.R = [-0.7, 0.25 - abs(sin(t * 9)) * 0.2, -1.1];
      break;

    case "bow":
      p.rx = 0.7 * abs(sin(t * 1.2));
      p.hx = 0.2;
      break;

    case "party":
      p.y = abs(sin(t * 7)) * 0.15;
      both(-2.8 + sin(t * 8) * 0.25, -0.35, -0.3);
      break;

    case "handshake":
      p.R = [-0.6 + sin(t * 8) * 0.09, 0.47, -0.8];
      break;

    case "highfive":
      p.R = [-2.2, 0.3, -0.3];
      break;

    case "hug":
      both(-1.35, 0.35, -1.0);
      p.rx = 0.08;
      p.hz = 0.25;
      break;

    case "kiss":
      both(-0.7, 0.15, -0.7);
      p.rx = 0.1;
      p.hz = 0.22;
      break;

    case "holdhands":
      p.L = [0, -0.25, 0];
      break;

    case "holdhands2":
      p.R = [0, -0.25, 0];
      break;

    default:
      p.y = sin(t * 2) * 0.008;
  }

  return p;
}

// Webcam texture for the character's face.
function VideoFace({ stream }) {
  const [texture, setTexture] = useState(null);

  useEffect(() => {
    const videoTrack = stream?.getVideoTracks().find(track => track.enabled);

    if (!videoTrack) {
      setTexture(null);
      return;
    }

    const video = document.createElement("video");
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;

    let tex;

    video.play().then(() => {
      if (!videoTrack.enabled) return;

      tex = new THREE.VideoTexture(video);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;

      setTexture(tex);
    }).catch(error => {
      console.warn("Could not start face video:", error);
    });

    return () => {
      if (tex) tex.dispose();
      video.pause();
      video.srcObject = null;
    };
  }, [stream]);

  if (!texture) return null;

  return (
    <mesh position={[0, 0, 0.166]}>
      <circleGeometry args={[0.115, 32]} />
      <meshBasicMaterial
        map={texture}
        toneMapped={false}
      />
    </mesh>
  );
}

// Reusable sphere.
function Ball({
  at = [0, 0, 0],
  r = 0.1,
  scale = [1, 1, 1],
  color = SKIN
}) {
  return (
    <mesh position={at} scale={scale} castShadow receiveShadow>
      <sphereGeometry args={[r, 20, 20]} />
      <meshStandardMaterial
        color={color}
        roughness={0.75}
      />
    </mesh>
  );
}

// Reusable body segment.
function Bone({
  top,
  bottom,
  length,
  color
}) {
  return (
    <group>
      <mesh
        position={[0, -length / 2, 0]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[top, bottom, length, 16]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>

      <Ball
        r={top}
        color={color}
      />
    </group>
  );
}

function Body({
  animation = "idle",
  stream,
  color = "#2878d0"
}) {
  const joints = useRef({});

  const setJoint = name => element => {
    joints.current[name] = element;
  };

  useFrame(({ clock }, delta) => {
    const p = createPose(animation, clock.elapsedTime);

    const smooth = (object, property, value) => {
      if (!object) return;

      object[property] = THREE.MathUtils.damp(
        object[property],
        value,
        14,
        delta
      );
    };

    const turn = (name, x = 0, y = 0, z = 0) => {
      const joint = joints.current[name];

      if (!joint) return;

      smooth(joint.rotation, "x", x);
      smooth(joint.rotation, "y", y);
      smooth(joint.rotation, "z", z);
    };

    smooth(
      joints.current.body?.position,
      "y",
      0.92 + p.y
    );

    turn("body", p.rx, p.ry, p.rz);
    turn("head", p.hx, 0, p.hz);

    const sides = [
      { sign: -1, arm: "L", leg: "LL" },
      { sign: 1, arm: "R", leg: "RL" }
    ];

    sides.forEach(({ sign, arm, leg }) => {
      const [armX, inward, elbow] = p[arm];

      turn(
        "arm" + sign,
        armX,
        0,
        -sign * inward
      );

      turn("elbow" + sign, elbow);

      turn("leg" + sign, p[leg][0]);
      turn("knee" + sign, p[leg][1]);
    });
  });

  return (
    <group
      ref={setJoint("body")}
      position={[0, 0.92, 0]}
    >
      {/* Hips */}
      <Ball
        at={[0, 0, 0]}
        r={0.17}
        scale={[1.05, 0.8, 0.75]}
        color={PANTS}
      />

      {/* Chest */}
      <mesh
        position={[0, 0.3, 0]}
        scale={[1, 1, 0.65]}
        castShadow
      >
        <cylinderGeometry args={[0.23, 0.16, 0.52, 20]} />
        <meshStandardMaterial color={color} />
      </mesh>

      <Ball
        at={[0, 0.52, 0]}
        r={0.23}
        scale={[1.1, 0.45, 0.65]}
        color={color}
      />

      {/* Neck */}
      <mesh position={[0, 0.66, 0]}>
        <cylinderGeometry args={[0.065, 0.075, 0.14, 16]} />
        <meshStandardMaterial color={SKIN} />
      </mesh>

      {/* Head */}
      <group
        ref={setJoint("head")}
        position={[0, 0.7, 0]}
      >
        <group position={[0, 0.14, 0]}>
          <Ball
            r={0.16}
            scale={[0.95, 1.15, 1]}
          />

          {/* Hair */}
          <mesh
            position={[0, 0.045, -0.02]}
            scale={[0.98, 1.1, 1.04]}
            rotation={[-0.35, 0, 0]}
          >
            <sphereGeometry
              args={[0.167, 24, 16, 0, Math.PI * 2, 0, 1.45]}
            />
            <meshStandardMaterial color={HAIR} />
          </mesh>

          {/* Eyes, eyebrows and ears */}
          {[-1, 1].map(side => (
            <group key={side}>
              <Ball
                at={[side * 0.055, 0.015, 0.143]}
                r={0.022}
                color="#f4f1ee"
              />

              <Ball
                at={[side * 0.055, 0.015, 0.163]}
                r={0.011}
                color="#2a1a12"
              />

              <Ball
                at={[side * 0.055, 0.055, 0.15]}
                r={0.026}
                scale={[1.3, 0.25, 0.5]}
                color={HAIR}
              />

              <Ball
                at={[side * 0.153, 0, 0]}
                r={0.035}
                scale={[0.45, 1, 0.8]}
              />
            </group>
          ))}

          {/* Nose */}
          <Ball
            at={[0, -0.03, 0.158]}
            r={0.025}
            scale={[0.8, 1.2, 1]}
          />

          {/* Mouth */}
          <Ball
            at={[0, -0.085, 0.14]}
            r={0.03}
            scale={[1.5, 0.35, 0.6]}
            color="#9c4f4f"
          />

          {/* Optional webcam face */}
          <VideoFace stream={stream} />
        </group>
      </group>

      {/* Arms */}
      {[-1, 1].map(side => (
        <group
          key={side}
          ref={setJoint("arm" + side)}
          position={[side * 0.26, 0.5, 0]}
        >
          <Bone
            top={0.075}
            bottom={0.05}
            length={0.32}
            color={color}
          />

          <group
            ref={setJoint("elbow" + side)}
            position={[0, -0.32, 0]}
          >
            <Bone
              top={0.05}
              bottom={0.034}
              length={0.3}
              color={SKIN}
            />

            <Ball
              at={[0, -0.35, 0]}
              r={0.055}
              scale={[0.6, 1.1, 0.9]}
            />

            <Ball
              at={[-side * 0.015, -0.33, 0.05]}
              r={0.022}
              scale={[1, 1.8, 1]}
            />
          </group>
        </group>
      ))}

      {/* Legs */}
      {[-1, 1].map(side => (
        <group
          key={side}
          ref={setJoint("leg" + side)}
          position={[side * 0.1, 0, 0]}
        >
          <Bone
            top={0.095}
            bottom={0.065}
            length={0.44}
            color={PANTS}
          />

          <group
            ref={setJoint("knee" + side)}
            position={[0, -0.44, 0]}
          >
            <Bone
              top={0.065}
              bottom={0.048}
              length={0.41}
              color={PANTS}
            />

            <Ball
              at={[0, -0.43, 0.06]}
              r={0.08}
              scale={[0.9, 0.6, 1.8]}
              color={SHOE}
            />
          </group>
        </group>
      ))}
    </group>
  );
}

// Main component used by App.jsx.
function Human({
  animation = "idle",
  color = "#2878d0",
  stream
}) {
  return (
    <Body
      animation={animation}
      color={color}
      stream={stream}
    />
  );
}

return Human;
})();

// ===== Real photos and facts from Wikipedia =====
function PlaceInfo({ title, name, onGo }) {
  const [open, setOpen] = useState(true);
  const [info, setInfo] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const get = url => fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
    get("https://en.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(title))
      .then(setInfo)
      .catch(() => setFailed(true));
    const query = new URLSearchParams({
      action: "query", format: "json", origin: "*", redirects: "1", titles: title,
      generator: "images", gimlimit: "50", prop: "imageinfo", iiprop: "url", iiurlwidth: "1920"
    });
    get("https://en.wikipedia.org/w/api.php?" + query)
      .then(data => setPhotos(Object.values(data.query?.pages || {})
        .filter(page => /\.jpe?g$/i.test(page.title))
        .map(page => page.imageinfo?.[0])
        .filter(Boolean)))
      .catch(console.error);
  }, [title]);

  const button = { padding: "8px 14px", margin: 4, border: 0, borderRadius: 12, cursor: "pointer" };

  if (!open) {
    return (
      <button style={{ ...button, position: "fixed", left: 12, top: "40%", zIndex: 60 }}
        onClick={() => setOpen(true)}>📷 Real photos</button>
    );
  }

  const photo = photos[index];
  const src = photo?.thumburl || info?.thumbnail?.source;
  const step = n => setIndex(i => (i + n + photos.length) % photos.length);

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 60, overflow: "auto", background: "#0b1220f2", color: "#fff", textAlign: "center", padding: 16 }}>
      <button style={button} onClick={() => setOpen(false)}>✖ Close and explore in 3D</button>
      {src && (
        <button style={{ ...button, background: "#22c55e", color: "#fff" }}
          onClick={() => { onGo(src); setOpen(false); }}>🚶 Go into this photo</button>
      )}
      <h2>{name}</h2>
      {src && <img src={src} alt={name} style={{ maxWidth: "100%", maxHeight: "60vh", borderRadius: 16 }} />}
      {photos.length > 1 && (
        <div>
          <button style={button} onClick={() => step(-1)}>◀ Previous</button>
          {index + 1} / {photos.length}
          <button style={button} onClick={() => step(1)}>Next ▶</button>
        </div>
      )}
      {photo && <p><a style={{ color: "#9cd3ff" }} href={photo.descriptionurl} target="_blank" rel="noreferrer">Photo credit and licence</a></p>}
      <p style={{ maxWidth: 800, margin: "12px auto", lineHeight: 1.6 }}>
        {info?.extract || (failed ? "Could not load information. Check your internet." : "Loading...")}
      </p>
      {info?.content_urls && (
        <a style={{ color: "#9cd3ff" }} href={info.content_urls.desktop.page} target="_blank" rel="noreferrer">Read more on Wikipedia</a>
      )}
    </div>
  );
}

// ===== Real photo around the 3D world =====
function Backdrop({ url }) {
  const [texture, setTexture] = useState(null);

  useEffect(() => {
    let loaded;
    let cancelled = false;
    new THREE.TextureLoader().load(url, t => {
      if (cancelled) return t.dispose();
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.MirroredRepeatWrapping;
      const copies = Math.max(1, 126 / (22 * (t.image.width / t.image.height)));
      t.repeat.x = -copies; // not mirrored in the middle
      t.offset.x = 0.5 + copies / 2;
      loaded = t;
      setTexture(t);
    });
    return () => { cancelled = true; loaded?.dispose(); setTexture(null); };
  }, [url]);

  const radius = 30;
  const arc = 4.2;
  const height = 22;

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <circleGeometry args={[radius, 64]} />
        <meshStandardMaterial color="#8a8f6a" />
      </mesh>
      {texture && (
        <mesh position={[0, height / 2 - 1, 0]}>
          <cylinderGeometry args={[radius, radius, height, 64, 1, true, Math.PI - arc / 2, arc]} />
          <meshBasicMaterial map={texture} side={THREE.BackSide} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

// ===== Visit the real place (Google Maps) =====
// For a 360 view: in Google Maps open a 360 photo of the place, choose
// Share > Embed a map, and paste only the src="..." link between the quotes.
const TOURS = {
  tana: "",
  lalibela: "",
  gondar: ""
};

function RealVisit({ place, query }) {
  const [open, setOpen] = useState(false);
  const map = "https://maps.google.com/maps?t=k&z=14&output=embed&q=" + encodeURIComponent(query);
  const button = { padding: "8px 14px", border: 0, borderRadius: 12, cursor: "pointer", background: "#22c55e", color: "#fff" };

  if (!open) {
    return (
      <button style={{ ...button, position: "fixed", left: 12, top: "49%", zIndex: 59 }}
        onClick={() => setOpen(true)}>🧭 Visit the real place</button>
    );
  }

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 70, display: "flex", flexDirection: "column", background: "#0b1220" }}>
      <button style={{ ...button, margin: 8 }} onClick={() => setOpen(false)}>✖ Back to my friends</button>
      <iframe title={query} src={TOURS[place] || map} style={{ flex: 1, border: 0 }} allowFullScreen />
    </div>
  );
}

// ===== Community: computer-controlled neighbours =====
const SHIRTS = ["#c0392b", "#f39c12", "#27ae60", "#8e44ad", "#16a085", "#d35400"];
const GATHERING = [
  ["dance", -6, -5, 0.5], ["dance", -4.5, -6, 0], ["clap", -7.5, -3.5, 2.8],
  ["wave", 7.5, -3, -0.4], ["party", 6.5, -5, -0.8], ["sit", 8, 2, -1.6], ["bow", -8, 2, 1.6]
];

function Walker({ i }) {
  const ref = useRef();
  useFrame(({ clock }) => {
    const speed = 0.1 + i * 0.012;
    const t = clock.elapsedTime * speed + i * 1.1;
    const r = 8 + (i % 3) * 3;
    ref.current.position.set(Math.cos(t) * r, 0, Math.sin(t) * r);
    ref.current.rotation.y = -t; // face the way they walk
  });
  return (
    <group ref={ref}>
      <Human animation="walk" color={SHIRTS[i % SHIRTS.length]} />
    </group>
  );
}

function Community() {
  return (
    <group>
      {[0, 1, 2, 3, 4, 5].map(i => <Walker key={i} i={i} />)}
      {GATHERING.map(([action, x, z, turn], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, turn, 0]}>
          <Human animation={action} color={SHIRTS[(i + 2) % SHIRTS.length]} />
        </group>
      ))}
    </group>
  );
}

// ===== Decorated workspaces =====
const THEMES = {
  library: { floor: "#8a5a3b", wall: "#5b3a29", rug: "#8e2f2f" },
  garden: { floor: "#7fae63", wall: "#dcebd0", rug: "#c9b48a" },
  cafe: { floor: "#b98d63", wall: "#e9d3b5", rug: "#2f6f73" }
};

const Block = ({ p, s, c }) => (
  <mesh position={p} castShadow receiveShadow>
    <boxGeometry args={s} /><meshStandardMaterial color={c} />
  </mesh>
);

const FlowerPot = ({ p, color }) => (
  <group position={p}>
    <mesh position={[0, 0.15, 0]} castShadow>
      <cylinderGeometry args={[0.18, 0.13, 0.3, 12]} /><meshStandardMaterial color="#b5653b" />
    </mesh>
    {[[0, 0.55, 0], [0.14, 0.45, 0.05], [-0.13, 0.48, -0.04]].map((q, i) => (
      <group key={i}>
        <Block p={[q[0], 0.35, q[2]]} s={[0.03, 0.3, 0.03]} c="#2f7d32" />
        <mesh position={q}><sphereGeometry args={[0.09, 10, 10]} /><meshStandardMaterial color={color} /></mesh>
      </group>
    ))}
  </group>
);

const Table = ({ x, z }) => (
  <group position={[x, 0, z]}>
    <Block p={[0, 0.82, 0]} s={[2.2, 0.1, 1]} c="#80552f" />
    {[-1, 1].map(i => <Block key={i} p={[i, 0.4, 0]} s={[0.1, 0.8, 0.8]} c="#49331f" />)}
    <Block p={[0, 1.2, -0.3]} s={[0.8, 0.5, 0.05]} c="#111827" />
    <Block p={[0, 0.91, -0.3]} s={[0.1, 0.1, 0.1]} c="#111827" />
    <Block p={[0, 0.89, 0.15]} s={[0.6, 0.03, 0.22]} c="#d1d5db" />
    <FlowerPot p={[0.8, 0.87, -0.15]} color="#f472b6" />
    <Block p={[0, 0.42, 0.85]} s={[0.6, 0.08, 0.6]} c="#2b3a55" />
    <Block p={[0, 0.9, 1.14]} s={[0.6, 0.7, 0.08]} c="#2b3a55" />
    <Block p={[0, 0.2, 0.85]} s={[0.1, 0.4, 0.1]} c="#222222" />
  </group>
);

const Shelf = ({ x }) => (
  <group position={[x, 0, -13.5]}>
    <Block p={[0, 2, 0]} s={[3.6, 4, 0.5]} c="#4a2f1d" />
    {[0.7, 1.7, 2.7, 3.5].map(y => Array.from({ length: 12 }, (_, i) => (
      <Block key={y + "-" + i} p={[i * 0.27 - 1.5, y, 0.3]} s={[0.2, 0.55 + (i % 3) * 0.08, 0.15]}
        c={["#c0392b", "#2980b9", "#f1c40f", "#27ae60", "#8e44ad"][(i + Math.round(y)) % 5]} />
    )))}
  </group>
);

function Workspace({ theme }) {
  const t = THEMES[theme] || THEMES.library;
  return (
    <group>
      <Block p={[0, -0.1, 0]} s={[32, 0.1, 30]} c={t.floor} />
      <Block p={[0, -0.04, -1]} s={[18, 0.02, 12]} c={t.rug} />
      <Block p={[0, 2.5, -14.2]} s={[32, 5, 0.3]} c={t.wall} />
      {[-16, 16].map(x => <Block key={x} p={[x, 0.6, 0]} s={[0.3, 1.2, 30]} c={t.wall} />)}
      {[-6, 0, 6].map(x => <Table key={x} x={x} z={1} />)}
      {[-6, 0, 6].map(x => <Table key={x} x={x} z={-5} />)}
      {[-6, 0, 6].map((x, i) => (
        <group key={x} position={[x, 0, -4.15]} rotation={[0, Math.PI, 0]}>
          <Human animation="work" color={["#c0392b", "#27ae60", "#8e44ad"][i]} />
        </group>
      ))}
      {[-11, -4, 4, 11].map(x => <Shelf key={x} x={x} />)}
      {[-13, -10, 10, 13].map((x, i) => (
        <group key={x} position={[x, 0, 4]} scale={2}>
          <FlowerPot p={[0, 0, 0]} color={["#ef4444", "#facc15", "#a855f7", "#fb7185"][i]} />
        </group>
      ))}
    </group>
  );
}

// ===== Study together: shared focus timer and my tasks =====
function FocusPanel({ inPage }) {
  const [now, setNow] = useState(Date.now());
  const [task, setTask] = useState("");
  const [tasks, setTasks] = useState(() => {
    try { return JSON.parse(localStorage.getItem("webyard-tasks")) || []; } catch { return []; }
  });

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => { localStorage.setItem("webyard-tasks", JSON.stringify(tasks)); }, [tasks]);

  // Based on the clock, so everyone sees the same countdown.
  const second = Math.floor(now / 1000) % 1800;
  const focus = second < 1500;
  const left = (focus ? 1500 : 1800) - second;

  const add = e => {
    e.preventDefault();
    if (!task.trim()) return;
    setTasks(old => [...old, { id: Date.now(), text: task.trim(), done: false }]);
    setTask("");
  };

  return (
    <div className="panel" style={inPage
      ? { position: "static", width: 260, flexDirection: "column" }
      : { position: "fixed", right: 12, top: 210, width: 230, maxHeight: "45vh", overflow: "auto", flexDirection: "column", zIndex: 20 }}>
      <b>{focus ? "📖 Focus together" : "☕ Break time"}</b>
      <span style={{ fontSize: 30 }}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span>
      <form onSubmit={add}>
        <input value={task} onChange={e => setTask(e.target.value)} placeholder="My task..." maxLength={60} />
      </form>
      {tasks.map(t => (
        <label key={t.id} style={{ textDecoration: t.done ? "line-through" : "none" }}>
          <input type="checkbox" checked={t.done}
            onChange={() => setTasks(old => old.map(o => (o.id === t.id ? { ...o, done: !o.done } : o)))} />
          {" "}{t.text}
        </label>
      ))}
      {tasks.some(t => t.done) && <button onClick={() => setTasks(old => old.filter(t => !t.done))}>Clear finished</button>}
    </div>
  );
}

// ===== Decorated ground: tables, rocks and flowers =====
const PETAL = ["#ef4444", "#facc15", "#a855f7", "#fb7185", "#ffffff"];

const PicnicTable = ({ x, z }) => (
  <group position={[x, 0, z]}>
    <mesh position={[0, 0.75, 0]} castShadow>
      <cylinderGeometry args={[0.8, 0.8, 0.08, 24]} /><meshStandardMaterial color="#8d5a30" />
    </mesh>
    <Block p={[0, 0.37, 0]} s={[0.14, 0.74, 0.14]} c="#49331f" />
    {[-1.25, 1.25].map(i => (
      <group key={i}>
        <Block p={[i, 0.42, 0]} s={[0.55, 0.08, 0.55]} c="#a9713f" />
        <Block p={[i, 0.2, 0]} s={[0.12, 0.4, 0.12]} c="#49331f" />
      </group>
    ))}
    <FlowerPot p={[0, 0.79, 0]} color="#f472b6" />
  </group>
);

const Rocks = ({ x, z }) => (
  <group position={[x, 0, z]}>
    {[[0, 0.3, 0, 0.6], [0.7, 0.18, 0.3, 0.35], [-0.6, 0.15, 0.4, 0.28]].map(([a, b, c, r], i) => (
      <mesh key={i} position={[a, b, c]} scale={[1.2, 0.75, 1]} castShadow>
        <dodecahedronGeometry args={[r]} /><meshStandardMaterial color="#8b8f96" flatShading />
      </mesh>
    ))}
  </group>
);

function Decor({ hasWater }) {
  const dry = ([, z]) => !hasWater || z > -7;
  const ring = (count, radius) => Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2;
    return [Math.cos(a) * radius, Math.sin(a) * radius];
  });
  return (
    <group>
      {/* stone path */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <ringGeometry args={[6.6, 7.4, 64]} /><meshStandardMaterial color="#d6cdb8" />
      </mesh>
      {[[-4.5, 3.5], [4.5, 3.5], [-4.5, -3.5], [4.5, -3.5]].map(([x, z]) => <PicnicTable key={x + "," + z} x={x} z={z} />)}
      {[[-16, 3], [16, -3], [-11, -12], [11, -12], [-13, 9], [13, 9]].filter(dry).map(([x, z]) => <Rocks key={x + "," + z} x={x} z={z} />)}
      {ring(36, 6.2).map(([x, z], i) => <FlowerPot key={"a" + i} p={[x, 0, z]} color={PETAL[i % 5]} />)}
      {ring(28, 16.5).filter(dry).map(([x, z], i) => (
        <group key={"b" + i} position={[x, 0, z]} scale={1.8}>
          <FlowerPot p={[0, 0, 0]} color={PETAL[(i + 2) % 5]} />
        </group>
      ))}
    </group>
  );
}

// ===== Real 3D models of places =====
// Put a .glb file in public/models and add a line here. size = width, z = distance back.
const MODELS = {
  // petra: { file: "/models/petra.glb", size: 24, z: -14 },
};

function PlaceModel({ file, size, z }) {
  const { scene } = useGLTF(file);
  const model = useMemo(() => {
    const copy = scene.clone(true);
    const box = new THREE.Box3().setFromObject(copy);
    const dims = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const scale = size / Math.max(dims.x, dims.z);
    copy.scale.multiplyScalar(scale);
    copy.position.sub(new THREE.Vector3(center.x, box.min.y, center.z).multiplyScalar(scale));
    return copy;
  }, [scene, size]);
  return <group position={[0, 0, z]}><primitive object={model} /></group>;
}

// If a model file is missing or broken, keep the app running.
class ModelGuard extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

// ===== Video window you can make bigger or smaller =====
function VideoWindow({ stream, label }) {
  const ref = useRef();
  const [width, setWidth] = useState(220);

  useEffect(() => {
    ref.current.srcObject = stream;
    ref.current.play().catch(() => {});
  }, [stream]);

  return (
    <div style={{ width, maxWidth: "90vw", background: "#1d2a40", color: "#fff", borderRadius: 12, padding: 6 }}>
      <b>{label}</b>
      <video ref={ref} autoPlay muted playsInline style={{ width: "100%", maxHeight: "70vh", borderRadius: 8 }} />
      <button onClick={() => setWidth(w => Math.max(140, w - 100))}>➖</button>
      <button onClick={() => setWidth(w => Math.min(1200, w + 100))}>➕</button>
      <button onClick={() => ref.current.requestFullscreen?.()}>⛶ Full screen</button>
    </div>
  );
}

// ===== Celebration =====
const Celebration = (() => {
// Your special days: [name, month, day]. Add more lines here.
const DATES = [
  ["Wude's birthday", 3, 12],
  ["Our anniversary", 2, 12]
];

const MODES = {
  love: ["❤️ Love", ["❤️", "🌹", "💕"], "💖"],
  birthday: ["🎂 Birthday", ["🎈", "🎁", "🎉"], "🎂"],
  flowers: ["🌸 Flowers", ["🌸", "🌺", "🌷", "🌻"], "💐"],
  rockets: ["🚀 Rockets", ["✨", "⭐", "🎊"], "🎆"]
};

const CSS = `
.petals,.show { position:fixed; inset:0; overflow:hidden; pointer-events:none; z-index:50; }
.petals span { position:absolute; top:-40px; animation:fall linear infinite; }
@keyframes fall { to { transform:translate(60px,110vh) rotate(360deg); } }
.flower { position:absolute; width:45vmin; bottom:-4vmin; animation:bloom 2s ease-out both, sway 3s 2s ease-in-out infinite alternate; }
@keyframes bloom { from { transform:scale(0) rotate(-180deg); } }
@keyframes sway { to { transform:rotate(12deg) scale(1.08); } }
.rocket { position:absolute; bottom:-80px; font-size:9vmin; animation:fly 1.6s ease-in infinite; }
@keyframes fly { to { transform:translateY(-85vh); opacity:0; } }
.spark { position:absolute; font-size:4vmin; opacity:0; animation:burst 1.6s ease-out infinite; }
@keyframes burst { 0% { opacity:1; transform:translate(0,0); } 100% { opacity:0; transform:translate(var(--x),var(--y)); } }
.card { position:fixed; z-index:53; top:50%; left:50%; transform:translate(-50%,-50%); width:min(420px,86vw); max-height:86vh; overflow:auto;
  padding:18px; text-align:center; border-radius:24px; border:6px double #ffd76a; color:#fff; background:linear-gradient(135deg,#c2185bee,#6a1b9aee);
  box-shadow:0 0 40px #ff6fae; font-family:Georgia,serif; overflow-wrap:anywhere; }
.card img { max-width:100%; max-height:40vh; border-radius:14px; }
.card h2 { font-size:clamp(26px,5vw,42px); margin:8px; }
.big { font-size:14vmin; }
.cbox { position:fixed; left:50%; top:130px; transform:translateX(-50%); z-index:52; text-align:center; }
.cbox button,.cbox input,.cbox textarea,.card button { margin:3px; padding:8px 10px; border:0; border-radius:14px; }
.cbox button,.card button { background:linear-gradient(90deg,#e0306f,#8b4dff); color:#fff; cursor:pointer; }
.cmenu { background:#1d2a40f2; color:#fff; padding:10px; border-radius:16px; width:min(340px,90vw); max-height:60vh; overflow:auto; }
.cmenu input,.cmenu textarea { width:90%; }
`;

function Petals({ items = MODES.flowers[1], page = true }) {
  const list = useMemo(() => Array.from({ length: 35 }, () => ({
    left: Math.random() * 100, size: 18 + Math.random() * 22,
    time: 5 + Math.random() * 6, delay: -Math.random() * 10
  })), []);
  return (
    <>
      <style>{CSS + (page ? "body,.home { background:linear-gradient(135deg,#ffd6e7,#d9ccff,#c9ecff) !important; }" : "")}</style>
      <div className="petals">
        {list.map((p, i) => (
          <span key={i} style={{ left: `${p.left}%`, fontSize: p.size, animationDuration: `${p.time}s`, animationDelay: `${p.delay}s` }}>
            {items[i % items.length]}
          </span>
        ))}
      </div>
    </>
  );
}

const Flower = ({ side, color }) => (
  <svg className="flower" viewBox="-100 -100 200 200" style={{ [side]: "-4vmin" }}>
    {Array.from({ length: 10 }, (_, i) => (
      <ellipse key={i} cy="-55" rx="24" ry="44" fill={color} opacity="0.9" transform={`rotate(${i * 36})`} />
    ))}
    <circle r="28" fill="#ffd54a" />
  </svg>
);

function Rockets() {
  return [15, 35, 65, 85].map((left, n) => (
    <div key={left}>
      <span className="rocket" style={{ left: `${left}%`, animationDelay: `${n * 0.4}s` }}>🚀</span>
      {Array.from({ length: 12 }, (_, i) => (
        <span key={i} className="spark" style={{
          left: `${left}%`, top: `${15 + (n % 2) * 12}%`, animationDelay: `${n * 0.4 + 1.2}s`,
          "--x": `${Math.cos(i / 12 * 6.28) * 14}vmin`, "--y": `${Math.sin(i / 12 * 6.28) * 14}vmin`
        }}>✨</span>
      ))}
    </div>
  ));
}

let audio;
let lastSent = "";
// Rocket whoosh, then a bang. Made in the browser, so no sound files are needed.
function rocketSound() {
  audio ||= new AudioContext();
  audio.resume();
  for (let n = 0; n < 5; n++) {
    const start = audio.currentTime + n * 0.9;
    const tone = audio.createOscillator(), soft = audio.createGain();
    tone.frequency.setValueAtTime(200, start);
    tone.frequency.exponentialRampToValueAtTime(1400, start + 0.7);
    soft.gain.setValueAtTime(0.08, start);
    soft.gain.exponentialRampToValueAtTime(0.001, start + 0.7);
    tone.connect(soft).connect(audio.destination);
    tone.start(start);
    tone.stop(start + 0.7);
    const bang = audio.createBufferSource(), loud = audio.createGain();
    const buffer = audio.createBuffer(1, audio.sampleRate * 0.6, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
    bang.buffer = buffer;
    loud.gain.value = 0.3;
    bang.connect(loud).connect(audio.destination);
    bang.start(start + 0.7);
  }
}

function daysUntil(month, day) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const next = new Date(today.getFullYear(), month - 1, day);
  if (next < today) next.setFullYear(next.getFullYear() + 1);
  return Math.round((next - today) / 86400000);
}

// Makes a photo small enough to send.
async function shrink(file) {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, 700 / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = picture.width * scale;
  canvas.height = picture.height * scale;
  canvas.getContext("2d").drawImage(picture, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.7);
}

// Posts are kept in the browser database until you delete them.
function store(mode, work) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("webyard-celebrations", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("posts", { keyPath: "id" });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("posts", mode);
      const request = work(tx.objectStore("posts"));
      tx.oncomplete = () => { db.close(); resolve(request.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}
const savePost = post =>
  store("readwrite", posts => posts.put({ ...post, id: Date.now() + Math.random() })).catch(console.error);

// The photo, words and video drift around the whole screen.
function Scattered({ post }) {
  const videoSrc = useMemo(() => {
    if (!post.video) return "";
    return typeof post.video === "string" ? post.video : URL.createObjectURL(post.video);
  }, [post]);

  const items = useMemo(() => {
    const list = [];
    if (post.image) for (let i = 0; i < 5; i++) list.push("image");
    for (let i = 0; i < 3; i++) list.push("title", "text");
    return list.map((type, i) => ({
      type,
      style: {
        left: `${(i * 37 + Math.random() * 15) % 75}%`,
        top: `${(i * 23 + Math.random() * 15) % 72}%`,
        "--dx": `${Math.random() * 36 - 18}vw`,
        "--dy": `${Math.random() * 36 - 18}vh`,
        animationDuration: `${4 + Math.random() * 5}s`,
        animationDelay: `${-Math.random() * 5}s`
      }
    }));
  }, [post]);

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 53, overflow: "hidden", pointerEvents: "none" }}>
      <style>{`
        .drift { position:absolute; animation:drift ease-in-out infinite alternate; text-align:center; color:#fff;
          font-family:Georgia,serif; text-shadow:0 2px 8px #6a1b9a, 0 0 14px #c2185b; max-width:40vw; overflow-wrap:anywhere; }
        @keyframes drift { from { transform:translate(0,0) rotate(-12deg) scale(.85); } to { transform:translate(var(--dx),var(--dy)) rotate(12deg) scale(1.15); } }
      `}</style>
      {items.map((item, i) => (
        <div key={i} className="drift" style={item.style}>
          {item.type === "image" && <img src={post.image} alt="" style={{ width: "18vw", minWidth: 110, borderRadius: 16, border: "4px solid #ffd76a" }} />}
          {item.type === "title" && <h2 style={{ fontSize: "clamp(24px,4vw,52px)", margin: 0 }}>{post.title}</h2>}
          {item.type === "text" && <p style={{ fontSize: "clamp(18px,2.5vw,32px)", margin: 0 }}>{post.text}</p>}
        </div>
      ))}
      {videoSrc && (
        <div className="drift" style={{ left: "32%", top: "25%", "--dx": "12vw", "--dy": "10vh", animationDuration: "9s", pointerEvents: "auto" }}>
          <video src={videoSrc} controls autoPlay loop playsInline style={{ width: "34vw", minWidth: 220, borderRadius: 16 }} />
        </div>
      )}
    </div>
  );
}

function Celebration({ socket, name, doAction }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [image, setImage] = useState("");
  const [video, setVideo] = useState(null);
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState([]);
  const [who, setWho] = useState("");
  const [look, setLook] = useState("🌹 Roses");

  const [show, setShow] = useState(null);
  const listening = useRef(null);

  // While a celebration is showing, call the name and fire rockets again and again.
  useEffect(() => {
    if (!show) return;
    const call = () => {
      if (!show.who || !window.speechSynthesis) return;
      speechSynthesis.cancel();
      speechSynthesis.speak(new SpeechSynthesisUtterance(show.who));
    };
    call();
    const timer = setInterval(() => { rocketSound(); call(); }, 6000);
    return () => {
      clearInterval(timer);
      window.speechSynthesis?.cancel();
      audio?.close();
      audio = null;
    };
  }, [show]);

  const reload = () => store("readonly", posts => posts.getAll())
    .then(list => setSaved(list.reverse()))
    .catch(console.error);
  useEffect(() => { if (open) reload(); }, [open]);

  useEffect(() => {
    const receive = post => { if (post.title + post.text === lastSent) { lastSent = ""; return; } setShow(post); savePost(post); rocketSound(); doAction("party"); };
    const timer = setInterval(() => {
      const s = socket?.current;
      if (s && listening.current !== s) {
        s.on("celebrate", receive);
        listening.current = s;
      }
    }, 500);
    return () => {
      clearInterval(timer);
      listening.current?.off("celebrate", receive);
      listening.current = null;
    };
  }, [socket]);

  function send(mode, preview) {
    const post = { mode, who: who.trim(), look, image, video: video?.src || "", name: name || "A friend", title: title || "My love", text: text || "I love you ❤️" };
    setShow(post);
    try { rocketSound(); } catch (error) { console.error(error); }
    setOpen(false);
    doAction("party");
    if (preview) return;
    savePost({ ...post, video: video ? video.file : "" });
    lastSent = post.title + post.text;
    // Large videos stay on this computer, so the connection does not drop.
    socket?.current?.emit("celebrate", video && !video.shareable ? { ...post, video: "" } : post);
  }

  const mode = show && (MODES[show.mode] || MODES.love);

  return (
    <>
      <style>{CSS}</style>
      <div className="cbox" style={open ? { inset: 0, transform: "none", overflow: "auto", padding: 20, background: "linear-gradient(135deg,#3b0764f5,#831843f5)" } : undefined}>
        <button onClick={() => setOpen(!open)}>🎊 Celebrate</button>
        {open && (
          <div className="cmenu" style={{ margin: "12px auto", width: "min(560px,92vw)", maxHeight: "none" }}>
            <h2>🎉 Celebration page</h2>
            {DATES.map(([name, month, day]) => (
              <button key={name} onClick={() => setTitle(name)}>
                {name}: {daysUntil(month, day) || "TODAY 🎉"} {daysUntil(month, day) ? "days left" : ""}
              </button>
            ))}
            <input placeholder="Title, e.g. My love" maxLength={60} value={title} onChange={e => setTitle(e.target.value)} />
            <input placeholder="Name to call, e.g. Wude" maxLength={14} value={who} onChange={e => setWho(e.target.value)} />
            <div>
              {Object.keys(NAME_STYLES).map(id => (
                <button key={id} style={{ outline: look === id ? "3px solid #ffd76a" : "none" }} onClick={() => setLook(id)}>{id}</button>
              ))}
            </div>
            <textarea placeholder="Your message" maxLength={200} value={text} onChange={e => setText(e.target.value)} />
            <input type="file" accept="image/*" onChange={async e => {
              const file = e.target.files[0];
              if (file) setImage(await shrink(file));
            }} />
            <div>🎬 Video (up to 600 KB to share with friends)</div>
            <input type="file" accept="video/*" onChange={e => {
              const file = e.target.files[0];
              if (!file) return;
              if (file.size > 600 * 1024) {
                setVideo({ src: URL.createObjectURL(file), file, shareable: false });
                setNote("This video is large: only you will see it.");
                return;
              }
              const reader = new FileReader();
              reader.onload = () => { setVideo({ src: reader.result, file, shareable: true }); setNote("Video ready to share."); };
              reader.readAsDataURL(file);
            }} />
            <small>{note}</small>
            <button onClick={() => send("love", true)}>👁 Preview</button>
            {Object.entries(MODES).map(([id, m]) => (
              <button key={id} onClick={() => send(id)}>{m[0]}</button>
            ))}
            <h3>📚 Saved celebrations ({saved.length})</h3>
            {saved.map(post => (
              <div key={post.id} style={{ display: "flex", alignItems: "center", gap: 6, margin: "6px 0" }}>
                {post.image && <img src={post.image} alt="" style={{ width: 48, height: 48, objectFit: "cover", borderRadius: 8 }} />}
                <span style={{ flex: 1 }}>{post.title} · {post.name}</span>
                <button onClick={() => { setShow(post); rocketSound(); doAction("party"); setOpen(false); }}>▶ See again</button>
                <button onClick={() => {
                  if (window.confirm("Delete this celebration?")) store("readwrite", posts => posts.delete(post.id)).then(reload);
                }}>🗑 Delete</button>
              </div>
            ))}
          </div>
        )}
      </div>
      {show && (
        <>
          <Petals items={mode[1]} page={false} />
          <div className="show">
            <Flower side="left" color="#ff4f8b" />
            <Flower side="right" color="#b56bff" />
            <Rockets />
          </div>
          <Scattered key={show.id || show.title + show.text} post={show} />
          {show.who && <NameLoop name={show.who} look={show.look} />}
          <button style={{ position: "fixed", left: "50%", bottom: 90, transform: "translateX(-50%)", zIndex: 90, padding: "12px 22px", border: 0, borderRadius: 16, cursor: "pointer", background: "#c2185b", color: "#fff" }}
            onClick={() => { setShow(null); doAction("idle"); }}>⏹ Stop (from {show.name})</button>
        </>
      )}
    </>
  );
}

return Celebration;
})();

// ===== Music: a classical tune and your own songs =====
// "Ode to Joy" by Beethoven, played by the browser: [note frequency, beats]
const E = 329.63, F = 349.23, G = 392, D = 293.66, C = 261.63;
const TUNE = [[E,1],[E,1],[F,1],[G,1],[G,1],[F,1],[E,1],[D,1],[C,1],[C,1],[D,1],[E,1],[E,1.5],[D,0.5],[D,2],
  [E,1],[E,1],[F,1],[G,1],[G,1],[F,1],[E,1],[D,1],[C,1],[C,1],[D,1],[E,1],[D,1.5],[C,0.5],[C,2]];

function Music() {
  const [classical, setClassical] = useState(false);
  const [song, setSong] = useState(null);

  useEffect(() => {
    if (!classical) return;
    const audio = new AudioContext();
    let timer;
    const play = () => {
      let start = audio.currentTime + 0.1;
      TUNE.forEach(([frequency, beats]) => {
        const length = beats * 0.5;
        const tone = audio.createOscillator(), volume = audio.createGain();
        tone.type = "triangle";
        tone.frequency.value = frequency;
        volume.gain.setValueAtTime(0.001, start);
        volume.gain.exponentialRampToValueAtTime(0.12, start + 0.04);
        volume.gain.exponentialRampToValueAtTime(0.001, start + length);
        tone.connect(volume).connect(audio.destination);
        tone.start(start);
        tone.stop(start + length);
        start += length;
      });
      timer = setTimeout(play, (start - audio.currentTime + 1) * 1000);
    };
    play();
    return () => { clearTimeout(timer); audio.close(); };
  }, [classical]);

  useEffect(() => () => { if (song) URL.revokeObjectURL(song.url); }, [song]);

  return (
    <div style={{ position: "fixed", left: "50%", top: 70, transform: "translateX(-50%)", zIndex: 80, background: "#1d2a40ee", color: "#fff", borderRadius: 14, padding: 6, display: "flex", gap: 8, alignItems: "center" }}>
      <button onClick={() => setClassical(on => !on)}>{classical ? "⏹ Stop classical" : "🎻 Classical"}</button>
      <label style={{ cursor: "pointer" }}>
        🎵 Add music
        <input type="file" accept="audio/*" style={{ display: "none" }} onChange={e => {
          const file = e.target.files[0];
          if (!file) return;
          setClassical(false);
          setSong({ name: file.name, url: URL.createObjectURL(file) });
        }} />
      </label>
      {song && <audio src={song.url} title={song.name} controls autoPlay loop style={{ height: 32, width: 220 }} />}
    </div>
  );
}

// ===== Full work page =====
function WorkDesk({ action, doAction, onClose }) {
  const [notes, setNotes] = useState(() => localStorage.getItem("webyard-notes") || "");
  useEffect(() => { localStorage.setItem("webyard-notes", notes); }, [notes]);

  const download = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([notes], { type: "text/plain" }));
    link.download = "my-notes.txt";
    link.click();
    URL.revokeObjectURL(link.href);
  };
  const button = { padding: "8px 14px", border: 0, borderRadius: 12, cursor: "pointer" };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 75, overflow: "auto", padding: "130px 16px 16px", background: "#f4ecdf", color: "#1f2937" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
        {["work", "sit", "clap", "dance", "idle"].map(a => (
          <button key={a} style={{ ...button, background: action === a ? "#2563eb" : "#334155", color: "#fff" }}
            onClick={() => doAction(a)}>{a}</button>
        ))}
        <button style={button} onClick={download}>💾 Download notes</button>
        <button style={button} onClick={onClose}>✖ Back to 3D</button>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 16, justifyContent: "center", marginTop: 16 }}>
        <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Write your notes or assignment here..."
          style={{ width: "min(800px,100%)", height: "60vh", padding: 20, fontSize: 18, lineHeight: 1.6, borderRadius: 14, border: "1px solid #cbb994" }} />
        <FocusPanel inPage />
      </div>
    </div>
  );
}

// ===== A name written with flowers, hearts and other things =====
const NAME_STYLES = {
  "🌹 Roses": ["🌹", "🌸", "🌺", "🌷"],
  "❤️ Hearts": ["❤️", "💖", "💕"],
  "⭐ Stars": ["⭐", "✨", "🌟"],
  "🎈 Balloons": ["🎈"],
  "🦋 Butterflies": ["🦋"]
};

// Draw the name on a hidden canvas and return the dots that form its letters.
function nameDots(name) {
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 200;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  let size = 170;
  do { g.font = `900 ${size}px Arial, sans-serif`; size -= 5; } while (g.measureText(name).width > 580 && size > 20);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(name, 300, 100);
  const pixels = g.getImageData(0, 0, 600, 200).data;
  let dots;
  let step = 9;
  do {
    dots = [];
    for (let y = 0; y < 200; y += step) {
      for (let x = 0; x < 600; x += step) {
        if (pixels[(y * 600 + x) * 4 + 3] > 128) dots.push({ x: x / 6, y: y / 2 });
      }
    }
    step++;
  } while (dots.length > 320);
  return dots;
}

function NameLoop({ name, look }) {
  const dots = useMemo(() => {
    const items = NAME_STYLES[look] || NAME_STYLES["🌹 Roses"];
    return nameDots(name).map((dot, i) => ({
      ...dot,
      item: items[i % items.length],
      fromX: Math.random() * 160 - 80,
      fromY: Math.random() * 160 - 80,
      delay: Math.random() * 0.6
    }));
  }, [name, look]);

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 54, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", pointerEvents: "none" }}>
      <style>{`
        @keyframes gather {
          0%, 100% { opacity:0; transform:translate(var(--x),var(--y)) scale(3) rotate(-360deg); }
          30%, 80% { opacity:1; transform:translate(0,0) scale(1) rotate(0deg); }
        }
        @keyframes beat { to { transform:translate(0,-6px) scale(1.35) rotate(15deg); } }
      `}</style>
      <div style={{ position: "relative", width: "min(90vw,150vh)", aspectRatio: "3 / 1" }}>
        {dots.map((d, i) => (
          <span key={i} style={{ position: "absolute", left: `${d.x}%`, top: `${d.y}%`, fontSize: "min(1.8vw,3vh)", "--x": `${d.fromX}vw`, "--y": `${d.fromY}vh`, animation: `gather 6s ${d.delay}s ease-in-out infinite both` }}>
            <span style={{ display: "inline-block", animation: `beat 0.9s ${(d.x / 100).toFixed(2)}s ease-in-out infinite alternate` }}>{d.item}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

// ===== App =====
const SERVER = import.meta.env.VITE_SERVER_URL || window.location.origin;

// id, label, country, 3D scene, Wikipedia article used for the real photo
const DESTINATIONS = Object.fromEntries([
  ["city", "🏙️ City", "Virtual Environments", "city"],
  ["forest", "🌲 Forest", "Virtual Environments", "forest"],
  ["beach", "🏖️ Beach", "Virtual Environments", "beach"],
  ["park", "🌳 Park", "Virtual Environments", "park"],
  ["pool", "🏊 Swimming Pool", "Virtual Environments", "pool"],
  ["lalibela", "⛪ Rock-Hewn Churches of Lalibela", "Ethiopia", "city", "Church of Saint George, Lalibela"],
  ["tana", "🏝️ Lake Tana", "Ethiopia", "beach", "Lake Tana"],
  ["tana_monastery", "⛪ Lake Tana Monasteries", "Ethiopia", "forest", "Ura Kidane Mehret"],
  ["gondar", "🏰 Fasil Ghebbi, Gondar", "Ethiopia", "city", "Fasil Ghebbi"],
  ["axum", "🗿 Ancient Axum", "Ethiopia", "city", "Aksum"],
  ["simien", "🏔️ Simien Mountains", "Ethiopia", "forest", "Simien Mountains"],
  ["harar", "🏘️ Old City of Harar", "Ethiopia", "city", "Harar"],
  ["sof_omar", "🪨 Sof Omar Caves", "Ethiopia", "forest", "Sof Omar Caves"],
  ["omo", "🌿 Omo Valley", "Ethiopia", "forest", "Omo River"],
  ["awash", "💦 Awash National Park", "Ethiopia", "forest", "Awash National Park"],
  ["pyramids", "🔺 Pyramids of Giza", "Egypt", "city", "Giza pyramid complex"],
  ["eiffel", "🗼 Eiffel Tower, Paris", "France", "city", "Eiffel Tower"],
  ["great_wall", "🐉 Great Wall of China", "China", "forest", "Great Wall of China"],
  ["taj_mahal", "🕌 Taj Mahal", "India", "city", "Taj Mahal"],
  ["grand_canyon", "🏜️ Grand Canyon", "United States", "forest", "Grand Canyon"],
  ["maldives", "🌴 Maldives Islands", "Maldives", "beach", "Maldives"],
  ["santorini", "🏘️ Santorini", "Greece", "beach", "Santorini"],
  ["machu_picchu", "⛰️ Machu Picchu", "Peru", "forest", "Machu Picchu"],
  ["colosseum", "🏛️ Colosseum, Rome", "Italy", "city", "Colosseum"],
  ["petra", "🏛️ Petra", "Jordan", "city", "Petra"],
  ["mount_fuji", "🗻 Mount Fuji", "Japan", "forest", "Mount Fuji"],
  ["victoria_falls", "💦 Victoria Falls", "Zambia and Zimbabwe", "forest", "Victoria Falls"]
,
  ["work_library", "📚 Study Library", "Virtual Environments", "library"],
  ["work_garden", "🌸 Garden Office", "Virtual Environments", "garden"],
  ["work_cafe", "☕ Cafe Workspace", "Virtual Environments", "cafe"]
].map(([id, label, country, scene, wiki]) => [id, { label, country, scene, wiki }]));

const GROUPS = ["Ethiopia", "Egypt", "France", "China", "India", "United States", "Maldives",
  "Greece", "Peru", "Italy", "Jordan", "Japan", "Zambia and Zimbabwe", "Virtual Environments"];

const ACTIONS = ["idle", "dance", "wave", "clap", "jump", "bow", "party", "sit", "swim", "float",
  "spin", "work", "backflip", "cheer", "pushup", "sleep", "sway"];

// Extra body movements, turning around the middle of the body
function Motion({ action, children }) {
  const ref = useRef();
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.elapsedTime;
    g.rotation.set(0, 0, 0);
    g.position.set(0, 1, 0);
    if (action === "spin") g.rotation.y = t * 6;
    if (action === "backflip") { g.rotation.x = -t * 5; g.position.y = 2; }
    if (action === "cheer") g.position.y = 1 + Math.abs(Math.sin(t * 8)) * 0.6;
    if (action === "pushup") { g.rotation.x = 1.35; g.position.y = 0.45 + Math.abs(Math.sin(t * 4)) * 0.25; }
    if (action === "sleep") { g.rotation.x = -Math.PI / 2; g.position.y = 0.17; } // lie on the back
    if (action === "sway") g.rotation.z = Math.sin(t * 3) * 0.3;
  });
  return (
    <group ref={ref} position={[0, 1, 0]}>
      <group position={[0, -1, 0]}>{children}</group>
    </group>
  );
}

// ===== Water you can swim in =====
const WATER = {
  pool: { inside: (x, z) => Math.abs(x) < 6 && Math.abs(z) < 4, enter: () => ({ x: 0, z: 0 }) },
  beach: { inside: (x, z) => z < -7.5, enter: x => ({ x, z: -11 }) },
  lake: { inside: (x, z) => z < -9, enter: x => ({ x, z: -14 }) }
};
const inWaterAction = a => a === "swim" || a === "float";

function Player({ player, stream, water, poseData = null }) {
  const hasVideo = !!stream?.getVideoTracks().some(track => track.enabled);
  const animation = player.action || player.a || "idle";
  return (
    <group
      position={[player.x || 0,
        (player.y || 0) - (inWaterAction(animation) && water?.inside(player.x || 0, player.z || 0) ? 0.57 : 0),
        player.z || 0]}
      rotation={[0, player.rotation ?? player.r ?? 0, 0]}
    >
      <Motion action={animation}>
        <group position={[0.75, 0, 0]}>
          <Human animation={animation} color={player.color || "#2878d0"} poseData={poseData} />
        </group>
        {hasVideo && (
          <group position={[-0.75, 0, 0.1]}>
            <VideoPerson stream={stream} animation={animation} />
          </group>
        )}
      </Motion>
    </group>
  );
}

function Movement({ socketRef, action, setPosition, water, office }) {
  const keys = useRef({});
  const position = useRef({ x: 0, z: 4, r: 0 });
  const lastSent = useRef(0);

  useEffect(() => {
    const down = e => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement) return;
      keys.current[e.key.toLowerCase()] = true;
    };
    const up = e => { keys.current[e.key.toLowerCase()] = false; };
    const clear = () => { keys.current = {}; };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, []);

  // Choosing swim or float takes you into the water
  useEffect(() => {
    const p = position.current;
    if (inWaterAction(action) && water && !water.inside(p.x, p.z)) Object.assign(p, water.enter(p.x));
  }, [action, water]);

  useEffect(() => {
    const p = position.current;
    if (!office || (action !== "work" && action !== "sit")) return;
    // +0.75 because the avatar is drawn beside the player position
    const x = [-6, 0, 6].reduce((a, b) => (Math.abs(b - p.x) < Math.abs(a - p.x) ? b : a));
    Object.assign(p, { x: x + 0.75, z: 1.85, r: Math.PI });
  }, [action, office]);

  useEffect(() => {
    let frame;
    let previous = performance.now();
    const clamp = v => Math.max(-18, Math.min(18, v));
    const update = now => {
      const dt = Math.min((now - previous) / 1000, 0.05);
      previous = now;
      const k = keys.current;
      const p = position.current;
      const dx = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0);
      const dz = (k.s || k.arrowdown ? 1 : 0) - (k.w || k.arrowup ? 1 : 0);
      const moving = dx !== 0 || dz !== 0;
      if (moving) {
        const step = ((k.shift ? 7 : 3.5) * dt) / Math.hypot(dx, dz);
        p.x = clamp(p.x + dx * step);
        p.z = clamp(p.z + dz * step);
        p.r = Math.atan2(dx, dz);
      }
      const next = moving && !inWaterAction(action) ? (k.shift ? "run" : "walk") : action;
      if (now - lastSent.current > 100) {
        lastSent.current = now;
        setPosition({ ...p, a: next });
        socketRef.current?.emit("move", { x: p.x, y: 0, z: p.z, rotation: p.r, action: next });
      }
      frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [action, socketRef, setPosition]);

  return null;
}

function DestinationSelector({ place, setPlace }) {
  const [search, setSearch] = useState("");
  const filtered = Object.entries(DESTINATIONS).filter(([id, item]) =>
    `${id} ${item.label} ${item.country}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="destination-selector">
      <h2>🌍 Explore Amazing Places</h2>
      <p>Choose a destination and invite your friends.</p>
      <input value={search} onChange={e => setSearch(e.target.value)}
        placeholder="Search destinations or countries..." />
      {GROUPS.map(country => {
        const items = filtered.filter(([, item]) => item.country === country);
        if (!items.length) return null;
        return (
          <section key={country} className="destination-group">
            <h3>{country === "Ethiopia" ? "🇪🇹 " : "🌎 "}{country}</h3>
            <div className="destination-options">
              {items.map(([id, item]) => (
                <button type="button" key={id} className={place === id ? "selected" : ""}
                  onClick={() => setPlace(id)}>{item.label}</button>
              ))}
            </div>
          </section>
        );
      })}
      {filtered.length === 0 && <p>No destinations found.</p>}
    </div>
  );
}

export default function App() {
  const [username, setUsername] = useState(() => localStorage.getItem("webyard-name") || "");
  const [room, setRoom] = useState(() => localStorage.getItem("webyard-room") || "YARD1");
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
  const [position, setPosition] = useState({ x: 0, z: 4, r: 0 });
  const [stream, setStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState({});
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [micEnabled, setMicEnabled] = useState(false);
  const [poseData, setPoseData] = useState(null);
  const [status, setStatus] = useState("Not connected");
  const [error, setError] = useState("");
  const [backdrop, setBackdrop] = useState(null);
  const [camWidth, setCamWidth] = useState(260);
  const [deskOpen, setDeskOpen] = useState(false);

  const socketRef = useRef(null);
  const streamRef = useRef(null);
  const videoRef = useRef(null);
  const peersRef = useRef({});
  const poseRef = useRef(null);

  const placeRef = useRef(place);
  placeRef.current = place;
  const activeAction = action !== "idle" ? action : detectedAction;
  const setPositionStable = useCallback(data => setPosition(data), []);

  useEffect(() => {
    if (!videoRef.current || !stream) return;
    videoRef.current.srcObject = stream;
    videoRef.current.play().catch(() => {});
  }, [stream]);

  // Load body tracking
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm");
        const detector = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task"
          },
          runningMode: "VIDEO",
          numPoses: 1
        });
        if (cancelled) detector.close();
        else poseRef.current = detector;
      } catch (err) {
        console.error("Pose tracking failed:", err);
      }
    })();
    return () => {
      cancelled = true;
      poseRef.current?.close();
      poseRef.current = null;
    };
  }, []);

  // Detect body movements from the camera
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
    let frame;
    let last = 0;

    const detect = now => {
      if (poseRef.current && video.readyState >= 2 && now - last > 100) {
        last = now;
        try {
          const marks = poseRef.current.detectForVideo(video, now).landmarks?.[0];
          if (marks?.length >= 33) {
            setPoseData(marks.map(p => ({ x: p.x, y: p.y, z: p.z, visibility: p.visibility ?? 1 })));
            const seen = i => (marks[i].visibility ?? 1) > 0.45;
            const raised = (wrist, shoulder) =>
              seen(wrist) && seen(shoulder) && marks[wrist].y < marks[shoulder].y - 0.08;
            const left = raised(15, 11);
            const right = raised(16, 12);
            const crouch = [23, 24, 25, 26].every(seen) &&
              marks[25].y < marks[23].y + 0.12 && marks[26].y < marks[24].y + 0.12;
            setDetectedAction(left && right ? "party" : left || right ? "wave" : crouch ? "sit" : "idle");
          } else {
            setPoseData(null);
            setDetectedAction("idle");
          }
        } catch (err) {
          console.warn("Pose detection failed:", err);
        }
      }
      frame = requestAnimationFrame(detect);
    };
    frame = requestAnimationFrame(detect);

    return () => {
      cancelAnimationFrame(frame);
      video.pause();
      video.srcObject = null;
      setPoseData(null);
    };
  }, [stream]);

  const dropRemote = useCallback(id => {
    setRemoteStreams(old => {
      const copy = { ...old };
      delete copy[id];
      return copy;
    });
  }, []);

  const closePeer = useCallback(id => {
    peersRef.current[id]?.close();
    delete peersRef.current[id];
    dropRemote(id);
  }, [dropRemote]);

  const createPeer = useCallback((peerId, makeOffer) => {
    if (peersRef.current[peerId]) return peersRef.current[peerId];
    const socket = socketRef.current;
    if (!socket) return null;

    const peer = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }]
    });
    peersRef.current[peerId] = peer;
    streamRef.current?.getTracks().forEach(t => peer.addTrack(t, streamRef.current));

    peer.ontrack = e => {
      const incoming = e.streams[0] || new MediaStream([e.track]);
      setRemoteStreams(old => ({ ...old, [peerId]: incoming }));
    };
    peer.onicecandidate = e => {
      if (e.candidate) socket.emit("signal", { to: peerId, signal: { candidate: e.candidate } });
    };
    peer.onconnectionstatechange = () => {
      if (["failed", "closed"].includes(peer.connectionState)) closePeer(peerId);
    };
    if (makeOffer) {
      peer.createOffer()
        .then(offer => peer.setLocalDescription(offer))
        .then(() => socket.emit("signal", { to: peerId, signal: { description: peer.localDescription } }))
        .catch(console.error);
    }
    return peer;
  }, [closePeer]);

  const join = () => {
    const name = username.trim();
    const code = room.trim().toUpperCase();
    if (!name) return setError("Enter your display name.");
    if (name.length > 24) return setError("Display name must be 24 characters or fewer.");
    if (!/^[A-Z0-9]{3,12}$/.test(code)) return setError("Room code must contain 3–12 letters or numbers.");
    if (!DESTINATIONS[place]) return setError("Choose a valid destination.");

    socketRef.current?.disconnect();
    setError("");
    setStatus("Connecting to WebYard...");

    const socket = io(SERVER, {
      path: "/api/socket-io/socket.io",
      transports: ["websocket"],
      timeout: 15000,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setStatus("Connected. Joining room...");
      socket.emit("join", { name, code, place: placeRef.current, color: "#2878d0" });
    });
    socket.on("joined", result => {
      setPlayers(result.players || []);
      localStorage.setItem("webyard-name", name);
      localStorage.setItem("webyard-room", code);
      localStorage.setItem("webyard-place", placeRef.current);
      setJoined(true);
      setError("");
      setStatus("Connected to " + DESTINATIONS[placeRef.current].label);
    });
    socket.on("room-error", message => {
      setError(message);
      setStatus("Could not join room");
    });
    socket.on("connect_error", err => {
      setError(err.message);
      setStatus("Connection failed");
    });
    socket.on("disconnect", reason => setStatus("Disconnected: " + reason));
    socket.on("player-joined", player =>
      setPlayers(old => [...old.filter(p => p.id !== player.id), player]));
    socket.on("player-left", data => {
      const id = typeof data === "string" ? data : data.id;
      setPlayers(old => old.filter(p => p.id !== id));
      closePeer(id);
    });
    socket.on("player-moved", player =>
      setPlayers(old => old.map(p => (p.id === player.id ? { ...p, ...player } : p))));
    socket.on("chat", message => setMessages(old => [...old.slice(-40), message]));
    socket.on("call-peers", peer => { if (peer?.id) createPeer(peer.id, true); });
    socket.on("call-left", data => { if (data?.id) closePeer(data.id); });
    socket.on("signal", async message => {
      const peer = createPeer(message.from, false);
      if (!peer) return;
      try {
        const signal = message.signal || {};
        if (signal.description) {
          await peer.setRemoteDescription(signal.description);
          if (signal.description.type === "offer") {
            await peer.setLocalDescription(await peer.createAnswer());
            socket.emit("signal", { to: message.from, signal: { description: peer.localDescription } });
          }
        }
        if (signal.candidate) await peer.addIceCandidate(signal.candidate);
      } catch (err) {
        console.error("WebRTC signaling error:", err);
      }
    });
  };

  const enableCamera = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera requires HTTPS or localhost.");
      const media = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
        audio: true
      });
      streamRef.current = media;
      setStream(media);
      setCameraEnabled(true);
      setMicEnabled(true);
      Object.values(peersRef.current).forEach(peer =>
        media.getTracks().forEach(t => peer.addTrack(t, media)));
      socketRef.current?.emit("call-join");
      setStatus("Camera and microphone connected");
      setError("");
    } catch (err) {
      setError("Camera/microphone permission failed: " + err.message);
    }
  };

  const toggle = (kind, setter) => {
    const track = streamRef.current?.getTracks().find(t => t.kind === kind);
    if (!track) return;
    track.enabled = !track.enabled;
    setter(track.enabled);
  };

  const stopCamera = () => {
    socketRef.current?.emit("call-leave");
    Object.values(peersRef.current).forEach(peer => peer.close());
    peersRef.current = {};
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    setStream(null);
    setPoseData(null);
    setDetectedAction("idle");
    setRemoteStreams({});
    setCameraEnabled(false);
    setMicEnabled(false);
  };

  const sendChat = e => {
    e.preventDefault();
    if (!chat.trim()) return;
    socketRef.current?.emit("chat", { message: chat.trim() });
    setChat("");
  };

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

  const changeAction = next => {
    setAction(next);
    if (next === "work") setDeskOpen(true);
  };

  const travel = id => {
    if (id === place) return;
    stopCamera();
    setPlayers([]);
    setMessages([]);
    placeRef.current = id;
    setPlace(id);
    socketRef.current?.emit("join", { name: username.trim(), code: room.trim().toUpperCase(), place: id, color: "#2878d0" });
  };

  if (!joined) {
    return (
      <main className="home">
        <h1>🌍 WebYard</h1>
        <p>Travel around the world and meet friends in 3D.</p>
        <input placeholder="Your display name" value={username} maxLength={24}
          onChange={e => setUsername(e.target.value)} />
        <input placeholder="Room code" value={room} maxLength={12}
          onChange={e => setRoom(e.target.value.toUpperCase())} />
        <DestinationSelector place={place} setPlace={setPlace} />
        <button className="selected" onClick={join}>Enter WebYard</button>
        {error && <p className="error">{error}</p>}
        <p>{status}</p>
      </main>
    );
  }

  const localPlayer = { id: "local", name: username, color: "#2878d0", ...position, a: activeAction };
  const destination = DESTINATIONS[place];
  const water = backdrop?.place === place ? null
    : place === "pool" ? WATER.pool
    : place === "beach" ? WATER.beach
    : ["tana", "tana_monastery", "maldives"].includes(place) ? WATER.lake
    : null;

  return (
    <main className="world">
      <Canvas shadows camera={{ position: [0, 7, 15], fov: 55 }}>
        <color attach="background" args={["#a9c9e8"]} />
        <ambientLight intensity={1.2} />
        <directionalLight position={[8, 12, 5]} intensity={2} castShadow />
        {backdrop?.place === place
          ? <Backdrop url={backdrop.url} />
          : place.startsWith("work_")
          ? <Workspace theme={destination.scene} />
          : destination.country === "Virtual Environments"
            ? <Scenery place={destination.scene} />
            : <World place={place} plain={!!MODELS[place]} />}
        {!place.startsWith("work_") && <Community />}
        {MODELS[place] && backdrop?.place !== place && (
          <ModelGuard key={place}>
            <Suspense fallback={null}><PlaceModel {...MODELS[place]} /></Suspense>
          </ModelGuard>
        )}
        {!place.startsWith("work_") && place !== "pool" && <Decor hasWater={!!water} />}
        <Player player={localPlayer} stream={stream} water={water} poseData={poseData} />
        {players.map(p => <Player key={p.id} player={p} water={water} stream={remoteStreams[p.id]} />)}
        <Movement socketRef={socketRef} action={activeAction} setPosition={setPositionStable} water={water} office={place.startsWith("work_")} />
        <OrbitControls target={[0, 1, 0]} maxPolarAngle={Math.PI / 2.05} />
      </Canvas>

      <section className="panel top">
        <b>🌍 {destination.label}</b>
        <span>{destination.country}</span>
        <span>Room: {room}</span>
        <span>🟢 {status}</span>
        <span>Friends: {players.length}</span>
        <span>👤 {username}</span>
        <button onClick={enableCamera} disabled={!!stream}>
          {stream ? "Camera enabled" : "Enable camera & mic"}
        </button>
        <button onClick={leave}>Leave room</button>
      </section>

      <section className="panel bar">
        {ACTIONS.map(a => (
          <button key={a} className={activeAction === a ? "selected" : ""}
            onClick={() => changeAction(a)}>{a}</button>
        ))}
      </section>

      <section className="panel chat">
        <h3>💬 Room Chat</h3>
        <div className="messages">
          {messages.slice(-8).map((m, i) => <div key={i}><b>{m.name}:</b> {m.message}</div>)}
        </div>
        <form onSubmit={sendChat}>
          <input value={chat} onChange={e => setChat(e.target.value)} placeholder="Write a message..." />
          <button type="submit">Send</button>
        </form>
      </section>

      {stream && (
        <section className="panel camera-panel" style={{ width: camWidth, maxWidth: "90vw", maxHeight: "85vh", overflow: "auto", zIndex: 30 }}>
          <h3>📹 My Real Camera</h3>
          <video ref={videoRef} autoPlay muted playsInline style={{ width: "100%", height: "auto", maxWidth: "none", maxHeight: "none" }} />
          <div>
            <button onClick={() => setCamWidth(w => Math.max(180, w - 100))}>➖ Smaller</button>
            <button onClick={() => setCamWidth(w => Math.min(1200, w + 100))}>➕ Bigger</button>
            <button onClick={() => videoRef.current.requestFullscreen?.()}>⛶ Full screen</button>
          </div>
          <div className="camera-buttons">
            <button onClick={() => toggle("video", setCameraEnabled)}>
              {cameraEnabled ? "Turn camera off" : "Turn camera on"}
            </button>
            <button onClick={() => toggle("audio", setMicEnabled)}>
              {micEnabled ? "Mute microphone" : "Unmute microphone"}
            </button>
            <button onClick={stopCamera}>Stop camera and call</button>
          </div>
          <small>{poseData ? "Body landmarks detected" : "Waiting for full body detection"}</small>
        </section>
      )}

      {destination.wiki && <PlaceInfo key={place} title={destination.wiki} name={destination.label}
        onGo={url => setBackdrop({ place, url })} />}

      {destination.wiki && <RealVisit key={"visit-" + place} place={place} query={destination.wiki} />}

      {place.startsWith("work_") && !deskOpen && <FocusPanel />}
      <Music />
      {deskOpen && <WorkDesk action={activeAction} doAction={changeAction} onClose={() => setDeskOpen(false)} />}

      <div style={{ position: "fixed", right: 12, bottom: 100, zIndex: 25, display: "flex", flexWrap: "wrap-reverse", justifyContent: "flex-end", gap: 8, maxWidth: "70vw" }}>
        {players.filter(p => remoteStreams[p.id]?.getVideoTracks().length).map(p => (
          <VideoWindow key={p.id} stream={remoteStreams[p.id]} label={p.name || "Friend"} />
        ))}
      </div>

      {backdrop?.place === place && (
        <button style={{ position: "fixed", left: 340, top: 12, zIndex: 40, padding: "10px 14px", borderRadius: 12, border: 0, cursor: "pointer" }}
          onClick={() => setBackdrop(null)}>🧊 Back to 3D place</button>
      )}

      <Celebration socket={socketRef} name={username} doAction={changeAction} />

      <Social socketRef={socketRef} players={players} myAction={activeAction} doAction={changeAction}
        destinations={DESTINATIONS} place={place} travel={travel} />

      <div className="help">
        WASD / Arrows: Move · Shift: Run
        <br />
        Raise one hand: Wave · Raise both hands: Party · Crouch: Sit
      </div>

      {error && <div className="panel error-box">{error}</div>}
    </main>
  );
}