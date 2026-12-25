
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { FilesetResolver, ImageSegmenter } from "@mediapipe/tasks-vision";
import * as THREE from "three";

const WASM =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm";

const MODEL =
  "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite";

export default function VideoPerson({
  stream,
  animation = "idle"
}) {
  const sprite = useRef();

  const state = useRef({
    video: null,
    segmenter: null,
    busy: false,
    failed: false,
    lastFrame: 0
  });

  const { canvas, ctx, source, sourceCtx, texture } = useMemo(() => {
    const canvas = document.createElement("canvas");
    const source = document.createElement("canvas");

    canvas.width = source.width = 320;
    canvas.height = source.height = 240;

    const ctx = canvas.getContext("2d", {
      willReadFrequently: true
    });

    const sourceCtx = source.getContext("2d", {
      willReadFrequently: true
    });

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    return { canvas, ctx, source, sourceCtx, texture };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const current = state.current;

    if (!stream) return;

    const video = document.createElement("video");
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    video.autoplay = true;

    current.video = video;
    current.failed = false;
    current.busy = false;
    current.lastFrame = 0;

    video.play().catch(console.error);

    async function initialize() {
      try {
        const vision = await FilesetResolver.forVisionTasks(WASM);

        const segmenter = await ImageSegmenter.createFromOptions(
          vision,
          {
            baseOptions: {
              modelAssetPath: MODEL
            },
            runningMode: "VIDEO",
            outputConfidenceMasks: true,
            outputCategoryMask: false
          }
        );

        if (cancelled) {
          segmenter.close();
          return;
        }

        current.segmenter = segmenter;
        console.log("WebYard background removal ready");
      } catch (error) {
        current.failed = true;
        console.error("Background removal error:", error);
      }
    }

    initialize();

    return () => {
      cancelled = true;
      current.segmenter?.close();
      current.segmenter = null;

      video.pause();
      video.srcObject = null;
      current.video = null;
      current.busy = false;
    };
  }, [stream]);

  useEffect(() => {
    return () => texture.dispose();
  }, [texture]);

  function displayVideo(width, height) {
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(source, 0, 0, width, height);
    texture.needsUpdate = true;

    if (sprite.current) {
      sprite.current.visible = true;
      sprite.current.scale.set(
        2.2 * width / height,
        2.2,
        1
      );
    }
  }

  // Simple movement animation for the real video person.
  useFrame(({ clock }) => {
    if (!sprite.current) return;

    const t = clock.elapsedTime;
    const wave = Math.sin(t * 7);

    let y = 0;
    let x = 0;
    let rotation = 0;

    if (animation === "walk" || animation === "run") {
      y = Math.abs(wave) * 0.08;
    }

    if (animation === "sit") y = -0.35;

    if (animation === "dance") {
      x = wave * 0.2;
      rotation = wave * 0.12;
    }

    if (animation === "wave" || animation === "clap") {
      rotation = wave * 0.06;
    }

    if (animation === "jump" || animation === "party") {
      y = Math.abs(wave) * 0.35;
    }

    if (animation === "bow") rotation = 0.35;

    if (animation === "swim") {
      y = -0.7 + wave * 0.06;
      rotation = wave * 0.15;
    }

    if (animation === "float") {
      y = -0.8 + Math.sin(t * 2) * 0.06;
    }

    sprite.current.position.set(x, y, 0);
    sprite.current.material.rotation = rotation;
  });

  // Process the camera image and remove its background.
  useFrame(() => {
    const current = state.current;
    const video = current.video;

    if (!video || video.readyState < 2 || !video.videoWidth) {
      return;
    }

    const now = performance.now();

    if (now - current.lastFrame < 66 || current.busy) return;

    current.lastFrame = now;

    const width = 320;
    const height = Math.max(
      1,
      Math.round(width * video.videoHeight / video.videoWidth)
    );

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = source.width = width;
      canvas.height = source.height = height;
    }

    sourceCtx.drawImage(video, 0, 0, width, height);

    if (!current.segmenter || current.failed) {
      displayVideo(width, height);
      return;
    }

    current.busy = true;

    try {
      current.segmenter.segmentForVideo(video, now, result => {
        try {
          const mask = result.confidenceMasks?.[0];

          if (!mask) {
            displayVideo(width, height);
            return;
          }

          const values = mask.getAsFloat32Array();
          const image = sourceCtx.getImageData(
            0, 0, width, height
          );

          const pixels = image.data;

          for (let y = 0; y < height; y++) {
            const my = Math.min(
              mask.height - 1,
              Math.floor(y * mask.height / height)
            );

            for (let x = 0; x < width; x++) {
              const mx = Math.min(
                mask.width - 1,
                Math.floor(x * mask.width / width)
              );

              const maskIndex = my * mask.width + mx;
              const pixelIndex = (y * width + x) * 4;

              const confidence = Math.max(
                0,
                Math.min(1, values[maskIndex] ?? 0)
              );

              pixels[pixelIndex + 3] =
                Math.round(confidence * 255);
            }
          }

          ctx.clearRect(0, 0, width, height);
          ctx.putImageData(image, 0, 0);
          texture.needsUpdate = true;

          if (sprite.current) {
            sprite.current.visible = true;
            sprite.current.scale.set(
              2.2 * width / height,
              2.2,
              1
            );
          }
        } catch (error) {
          console.error("Mask processing error:", error);
          displayVideo(width, height);
        } finally {
          result.close?.();
          current.busy = false;
        }
      });
    } catch (error) {
      console.error("Segmentation error:", error);
      current.failed = true;
      current.busy = false;
      displayVideo(width, height);
    }
  });

  return (
    <sprite
      ref={sprite}
      center={[0.5, 0]}
      visible={false}
    >
      <spriteMaterial
        map={texture}
        transparent
        alphaTest={0.05}
        toneMapped={false}
      />
    </sprite>
  );
}
