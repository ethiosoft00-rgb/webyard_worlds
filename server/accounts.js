
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const users = new Map();

const SECRET = process.env.JWT_SECRET || "change-this-secret-before-deployment";

const clean = (value, max = 50) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

export function accounts(app) {
  app.use((req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });

  app.post("/api/register", async (req, res) => {
    try {
      const name = clean(req.body?.name, 20);
      const email = clean(req.body?.email, 100).toLowerCase();
      const password = req.body?.password;

      if (!name || !email || typeof password !== "string" || password.length < 8) {
        return res.status(400).json({
          error: "Enter a name, valid email, and password of at least 8 characters."
        });
      }

      if (users.has(email)) {
        return res.status(409).json({ error: "This email is already registered." });
      }

      const hash = await bcrypt.hash(password, 12);
      const user = {
        id: randomUUID(),
        name,
        email,
        password: hash,
        createdAt: Date.now()
      };

      users.set(email, user);

      const token = jwt.sign(
        { id: user.id, email: user.email, name: user.name },
        SECRET,
        { expiresIn: "7d" }
      );

      res.status(201).json({
        token,
        user: { id: user.id, name: user.name, email: user.email }
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ error: "Registration failed." });
    }
  });

  app.post("/api/login", async (req, res) => {
    try {
      const email = clean(req.body?.email, 100).toLowerCase();
      const password = req.body?.password;

      const user = users.get(email);

      if (!user || typeof password !== "string") {
        return res.status(401).json({ error: "Incorrect email or password." });
      }

      const valid = await bcrypt.compare(password, user.password);

      if (!valid) {
        return res.status(401).json({ error: "Incorrect email or password." });
      }

      const token = jwt.sign(
        { id: user.id, email: user.email, name: user.name },
        SECRET,
        { expiresIn: "7d" }
      );

      res.json({
        token,
        user: { id: user.id, name: user.name, email: user.email }
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Login failed." });
    }
  });

  app.get("/api/me", (req, res) => {
    try {
      const header = req.headers.authorization || "";
      const token = header.startsWith("Bearer ") ? header.slice(7) : "";

      if (!token) {
        return res.status(401).json({ error: "Authentication required." });
      }

      const payload = jwt.verify(token, SECRET);
      res.json({ user: payload });
    } catch {
      res.status(401).json({ error: "Invalid or expired token." });
    }
  });
}

export function verifyUserToken(token) {
  try {
    return jwt.verify(token, SECRET);
  } catch {
    return null;
  }
}