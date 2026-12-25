import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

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

export default function Scenery({ place = "beach", onInteract }) {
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