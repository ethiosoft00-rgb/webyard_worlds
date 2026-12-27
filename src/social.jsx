import React, { useEffect, useRef, useState } from "react";

const TOGETHER = ["dance", "wave", "clap", "jump", "bow", "party", "cheer", "spin"];
const NOTES = {
  dance: [330, 392, 440, 392, 523, 440], wave: [660, 880], jump: [300, 700], bow: [392, 262],
  party: [523, 659, 784, 1047, 784, 1047], sit: [220], swim: [500, 350, 500, 350], float: [440, 554, 659],
  spin: [400, 600, 800, 1000], backflip: [300, 900, 300], cheer: [600, 750, 900], pushup: [180, 180, 180],
  sleep: [262, 196, 165], sway: [349, 440, 349]
};

let audio;
function playSound(action) {
  const notes = action === "clap" ? [0, 0, 0, 0] : NOTES[action];
  if (!notes) return;
  audio = audio || new AudioContext();
  audio.resume();
  notes.forEach((f, i) => {
    const at = audio.currentTime + i * 0.18;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.15, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + (f ? 0.17 : 0.07));
    gain.connect(audio.destination);
    let src;
    if (f) {
      src = audio.createOscillator();
      src.frequency.value = f;
    } else {
      src = audio.createBufferSource();
      const buffer = audio.createBuffer(1, audio.sampleRate * 0.08, audio.sampleRate);
      const data = buffer.getChannelData(0);
      for (let n = 0; n < data.length; n++) data[n] = Math.random() * 2 - 1;
      src.buffer = buffer;
    }
    src.connect(gain);
    src.start(at);
    src.stop(at + 0.2);
  });
}

export default function Social({ socketRef, players, myAction, doAction, destinations, place, travel }) {
  const [tab, setTab] = useState(null);
  const [friend, setFriend] = useState("");
  const [invite, setInvite] = useState(null);
  const [note, setNote] = useState("");
  const [sound, setSound] = useState(true);
  const pending = useRef("dance");
  const act = useRef(doAction);
  const last = useRef({});
  act.current = doAction;

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return;
    const ask = data => setInvite(data);
    const reply = data => {
      setNote(data.name + (data.accepted ? " joined you!" : " said no."));
      if (data.accepted) act.current(pending.current);
    };
    socket.on("together-request", ask);
    socket.on("together-response", reply);
    return () => { socket.off("together-request", ask); socket.off("together-response", reply); };
  }, [socketRef]);

  useEffect(() => { if (sound) playSound(myAction); }, [myAction]);

  useEffect(() => {
    players.forEach(p => {
      if (sound && p.action && last.current[p.id] !== p.action) playSound(p.action);
      last.current[p.id] = p.action;
    });
  }, [players]);

  const send = action => {
    pending.current = action;
    socketRef.current?.emit("together-request", { targetId: friend, action });
    setNote("Invitation sent");
  };

  const answer = accepted => {
    socketRef.current?.emit("together-response", { targetId: invite.from, accepted });
    if (accepted) act.current(invite.action);
    setInvite(null);
  };

  return (
    <div className="panel" style={{ position: "fixed", top: 90, right: 10, zIndex: 20, maxWidth: 260, maxHeight: "55vh", overflow: "auto" }}>
      <button onClick={() => setTab(tab === "places" ? null : "places")}>🌍 Places</button>
      <button onClick={() => setTab(tab === "friends" ? null : "friends")}>👥 Friends</button>
      <button onClick={() => setSound(!sound)}>{sound ? "🔊" : "🔇"}</button>

      {invite && (
        <p>{invite.name} invites you to {invite.action}
          <button onClick={() => answer(true)}>Yes</button>
          <button onClick={() => answer(false)}>No</button></p>
      )}

      {tab === "places" && Object.entries(destinations).map(([id, d]) => (
        <button key={id} className={id === place ? "selected" : ""} style={{ display: "block", width: "100%" }}
          onClick={() => { travel(id); setTab(null); }}>{d.label}</button>
      ))}

      {tab === "friends" && (
        <div>
          {players.length === 0 && <p>No friends here yet. Share your room code.</p>}
          {players.map(p => (
            <button key={p.id} className={friend === p.id ? "selected" : ""} onClick={() => setFriend(p.id)}>{p.name}</button>
          ))}
          {players.some(p => p.id === friend) && (
            <div><p>Do together:</p>{TOGETHER.map(a => <button key={a} onClick={() => send(a)}>{a}</button>)}</div>
          )}
          {note && <p>{note}</p>}
        </div>
      )}
    </div>
  );
}