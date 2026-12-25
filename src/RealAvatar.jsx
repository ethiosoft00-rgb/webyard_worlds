import VideoBody from "./VideoBody.jsx";
import { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useGLTF, useAnimations } from "@react-three/drei";
import * as THREE from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import Simple from "./Avatar3D.jsx";

const MODEL = "/models/avatar.glb";

// Camera picture shown over the model's head.
function Face({ stream }) {
  const [texture, setTexture] = useState(null);
  useEffect(() => {
    const video = Object.assign(document.createElement("video"), {
      muted: true, playsInline: true, srcObject: stream
    });
    let t;
    video.onloadedmetadata = () => {
      video.play().catch(() => {});
      t = new THREE.VideoTexture(video);
      t.colorSpace = THREE.SRGBColorSpace;
      setTexture(t);
    };
    return () => { t?.dispose(); video.srcObject = null; setTexture(null); };
  }, [stream]);

  if (!texture) return null;
  return (
    <sprite position={[0, 2.15, 0]} scale={[0.6, 0.45, 1]}>
      <spriteMaterial map={texture} toneMapped={false} />
    </sprite>
  );
  
}

function Model({ animation }) {
  const ref = useRef();
  const { scene, animations } = useGLTF(MODEL);
  const copy = useMemo(() => clone(scene), [scene]); // one copy per player
  const { actions, names } = useAnimations(animations, ref);

  useEffect(() => {
    copy.traverse(o => { if (o.isMesh) o.castShadow = true; });
  }, [copy]);

  useEffect(() => {
    const find = n => names.find(x => x.toLowerCase() === n);
    const action = actions[find(animation) || find("idle") || names[0]];
    action?.reset().fadeIn(0.25).play();
    return () => { action?.fadeOut(0.25); };
  }, [animation, actions, names]);

  return <group ref={ref}><primitive object={copy} /></group>;
}

// If the model file is missing or broken, show the simple avatar.
class Fallback extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.backup : this.props.children; }
}

export default function RealAvatar({ animation = "idle", stream }) {
  if (stream?.getVideoTracks().length) return <VideoBody stream={stream} action={animation} />;
  const backup = <Simple animation={animation} stream={stream} />;
  return (
    <Fallback backup={backup}>
      <Suspense fallback={backup}>
        <Model animation={animation} />
        {stream?.getVideoTracks().length > 0 && <Face stream={stream} />}
      </Suspense>
    </Fallback>
  );
}


