
import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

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
export default function Human({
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
