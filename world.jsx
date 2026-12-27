import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";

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

export default function World({ place }) {
  const kind = KIND[place] || "river";
  const green = ["river", "mountain", "falls", "lake"].includes(kind);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color={green ? "#6f9e4c" : "#cfb27c"} />
      </mesh>
      <Landmark kind={kind} />
      {list(8).map(i => <Person key={i} i={i} />)}
      {[-19, 19].map(x => <Tree key={x} p={[x, 0, 4]} />)}
    </group>
  );
}