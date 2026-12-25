import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { FilesetResolver, ImageSegmenter } from "@mediapipe/tasks-vision";

let loading; // one background remover shared by all players
const loadSegmenter = () =>
  (loading ||= FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
  ).then(files => ImageSegmenter.createFromOptions(files, {
    baseOptions: {
      modelAssetPath: "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite"
    },
    runningMode: "IMAGE",
    outputConfidenceMasks: true,
    outputCategoryMask: false
  })));

const ICONS = {
  wave: "👋", clap: "👏", dance: "💃", jump: "🦘", bow: "🙇", party: "🎉",
  handshake: "🤝", hug: "🤗", highfive: "✋", kiss: "💋",
  holdhands: "🤝", holdhands2: "🤝"
};

export default function VideoPerson({ stream, animation }) {
  const sprite = useRef();
  const segmenter = useRef();
  const last = useRef(0);

  const s = useMemo(() => {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    const canvas = document.createElement("canvas");
    canvas.width = 480;
    canvas.height = 360;
    const mask = document.createElement("canvas");
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { video, canvas, mask, texture };
  }, []);

  useEffect(() => {
    s.video.srcObject = stream;
    s.video.play().catch(() => {});
    loadSegmenter()
      .then(x => { segmenter.current = x; })
      .catch(console.error);
    return () => { s.video.srcObject = null; };
  }, [stream, s]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;

    // Move the video person to match the action
    const p = sprite.current;
    p.position.y = 1.1;
    p.material.rotation = 0;
    if (animation === "jump" || animation === "party") p.position.y += Math.abs(Math.sin(t * 6)) * 0.4;
    if (animation === "walk" || animation === "run") p.position.y += Math.abs(Math.sin(t * 8)) * 0.08;
    if (animation === "dance" || animation === "wave") p.material.rotation = Math.sin(t * 5) * 0.12;
    if (animation === "sit" || animation === "work" || animation === "bow") p.position.y = 0.8;

    // Redraw the cut-out about 20 times a second
    if (t - last.current < 0.05 || s.video.readyState < 2) return;
    last.current = t;

    const { canvas, video, mask } = s;
    const ctx = canvas.getContext("2d");
    ctx.globalCompositeOperation = "copy";
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    segmenter.current?.segment(canvas, result => {
      const m = result.confidenceMasks[result.confidenceMasks.length - 1];
      const values = m.getAsFloat32Array();
      mask.width = m.width;
      mask.height = m.height;
      const image = new ImageData(m.width, m.height);
      values.forEach((v, i) => { image.data[i * 4 + 3] = v * 255; });
      mask.getContext("2d").putImageData(image, 0, 0);
      ctx.globalCompositeOperation = "destination-in";
      ctx.drawImage(mask, 0, 0, canvas.width, canvas.height);
    });
    s.texture.needsUpdate = true;
  });

  return (
    <group>
      <sprite ref={sprite} position={[0, 1.1, 0]} scale={[2.9, 2.2, 1]}>
        <spriteMaterial map={s.texture} transparent alphaTest={0.1} />
      </sprite>
      {ICONS[animation] && (
        <Html position={[0.8, 2.2, 0]} center>
          <div style={{ fontSize: 48 }}>{ICONS[animation]}</div>
        </Html>
      )}
    </group>
  );
}