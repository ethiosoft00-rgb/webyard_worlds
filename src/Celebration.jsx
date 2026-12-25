import { useEffect, useMemo, useRef, useState } from "react";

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

export function Petals({ items = MODES.flowers[1], page = true }) {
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

export default function Celebration({ socket }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [image, setImage] = useState("");
  const [show, setShow] = useState(null);
  const listening = useRef(null);

  useEffect(() => {
    const receive = post => { if (post.title + post.text === lastSent) { lastSent = ""; return; } setShow(post); rocketSound(); };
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
    const post = { mode, image, name: "You", title: title || "My love", text: text || "I love you ❤️" };
    setShow(post);
    try { rocketSound(); } catch (error) { console.error(error); }
    setOpen(false);
    if (preview) return;
    lastSent = post.title + post.text;
    socket?.current?.emit("celebrate", post);
  }

  const mode = show && (MODES[show.mode] || MODES.love);

  return (
    <>
      <style>{CSS}</style>
      <div className="cbox">
        <button onClick={() => setOpen(!open)}>🎊 Celebrate</button>
        {open && (
          <div className="cmenu">
            {DATES.map(([name, month, day]) => (
              <button key={name} onClick={() => setTitle(name)}>
                {name}: {daysUntil(month, day) || "TODAY 🎉"} {daysUntil(month, day) ? "days left" : ""}
              </button>
            ))}
            <input placeholder="Title, e.g. My love" maxLength={60} value={title} onChange={e => setTitle(e.target.value)} />
            <textarea placeholder="Your message" maxLength={200} value={text} onChange={e => setText(e.target.value)} />
            <input type="file" accept="image/*" onChange={async e => {
              const file = e.target.files[0];
              if (file) setImage(await shrink(file));
            }} />
            <button onClick={() => send("love", true)}>👁 Preview</button>
            {Object.entries(MODES).map(([id, m]) => (
              <button key={id} onClick={() => send(id)}>{m[0]}</button>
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
          <div className="card">
            <div className="big">{mode[2]}</div>
            <h2>{show.title}</h2>
            {show.image && <img src={show.image} alt="Shared by your partner" />}
            <p>{show.text}</p>
            <small>From {show.name}</small><br />
            <button onClick={() => setShow(null)}>Close</button>
          </div>
        </>
      )}
    </>
  );
}
