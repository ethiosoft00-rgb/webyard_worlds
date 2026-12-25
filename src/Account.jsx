import { useEffect, useState } from "react";

const SERVER = import.meta.env.VITE_SERVER_URL || "http://localhost:3001";

async function post(path, body, token) {
  const res = await fetch(SERVER + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: token || "" },
    body: JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

export function Login({ onLogin }) {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const go = (create) =>
    post("/auth", { name, password, create }).then(onLogin).catch((e) => setError(e.message));
  return (
    <div className="home">
      <h1>WebYard Metaverse</h1>
      <input placeholder="Username" value={name} onChange={(e) => setName(e.target.value)} />
      <input type="password" placeholder="Password (8+ characters)" value={password} onChange={(e) => setPassword(e.target.value)} />
      <div>
        <button className="selected" onClick={() => go(false)}>Log in</button>
        <button onClick={() => go(true)}>Create account</button>
      </div>
      <p>{error}</p>
    </div>
  );
}

export function Friends({ token, room, onJoin }) {
  const [data, setData] = useState({ friends: [], requests: [] });
  const [name, setName] = useState("");
  const send = (extra) => post("/friends", { room, ...extra }, token).then(setData).catch(console.error);
  useEffect(() => {
    send();
    const timer = setInterval(send, 4000);
    return () => clearInterval(timer);
  }, [room?.place, room?.code]);
  return (
    <div className="panel" style={{ position: "fixed", right: 12, bottom: 100, flexDirection: "column", width: 220 }}>
      <b>Friends</b>
      <input placeholder="Friend's username" value={name} onChange={(e) => setName(e.target.value)} />
      <button onClick={() => { send({ add: name }); setName(""); }}>Send request</button>
      {data.requests.map((n) => (
        <button key={n} onClick={() => send({ accept: n })}>Accept {n}</button>
      ))}
      {data.friends.map((f) => (
        <span key={f.name}>
          {f.online ? "🟢" : "⚪"} {f.name}{" "}
          {onJoin && f.room && <button onClick={() => onJoin(f.room)}>Join</button>}
        </span>
      ))}
    </div>
  );
}