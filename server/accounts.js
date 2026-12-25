
import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const jwtSecret = process.env.JWT_SECRET;

if (!supabaseUrl || !supabaseKey || !jwtSecret) {
  throw new Error("Missing Supabase or JWT environment variables.");
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

function createToken(user) {
  return jwt.sign(
    {
      id: user.id,
      username: user.username
    },
    jwtSecret,
    { expiresIn: "7d" }
  );
}

export function authenticateToken(req, res, next) {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Authentication token is required."
    });
  }

  const token = authorization.split(" ")[1];

  try {
    req.user = jwt.verify(token, jwtSecret);
    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token."
    });
  }
}

export function accounts(app) {

  // REGISTER
  app.post("/api/register", async (req, res) => {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({
          success: false,
          message: "Username and password are required."
        });
      }

      const cleanUsername = username.trim();

      if (!/^[a-zA-Z0-9_]{3,30}$/.test(cleanUsername)) {
        return res.status(400).json({
          success: false,
          message: "Username must be 3–30 characters and use letters, numbers or underscores."
        });
      }

      if (password.length < 8 || password.length > 72) {
        return res.status(400).json({
          success: false,
          message: "Password must be between 8 and 72 characters."
        });
      }

      const { data: existingUser, error: searchError } = await supabase
        .from("webyard_users")
        .select("id")
        .ilike("username", cleanUsername)
        .maybeSingle();

      if (searchError) throw searchError;

      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: "Username is already taken."
        });
      }

      const passwordHash = await bcrypt.hash(password, 12);

      const { data: user, error } = await supabase
        .from("webyard_users")
        .insert({
          username: cleanUsername,
          password_hash: passwordHash
        })
        .select("id, username, created_at")
        .single();

      if (error) {
        if (error.code === "23505") {
          return res.status(409).json({
            success: false,
            message: "Username is already taken."
          });
        }
        throw error;
      }

      return res.status(201).json({
        success: true,
        message: "Account created successfully.",
        token: createToken(user),
        user
      });

    } catch (error) {
      console.error("Registration error:", error.message);
      return res.status(500).json({
        success: false,
        message: "Registration failed."
      });
    }
  });

  // LOGIN
  app.post("/api/login", async (req, res) => {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({
          success: false,
          message: "Username and password are required."
        });
      }

      const cleanUsername = username.trim();

      const { data: user, error } = await supabase
        .from("webyard_users")
        .select("id, username, password_hash, created_at")
        .ilike("username", cleanUsername)
        .maybeSingle();

      if (error) throw error;

      if (!user || !(await bcrypt.compare(password, user.password_hash))) {
        return res.status(401).json({
          success: false,
          message: "Incorrect username or password."
        });
      }

      return res.json({
        success: true,
        message: "Login successful.",
        token: createToken(user),
        user: {
          id: user.id,
          username: user.username,
          created_at: user.created_at
        }
      });

    } catch (error) {
      console.error("Login error:", error.message);
      return res.status(500).json({
        success: false,
        message: "Login failed."
      });
    }
  });

  // CURRENT USER
  app.get("/api/me", authenticateToken, async (req, res) => {
    try {
      const { data: user, error } = await supabase
        .from("webyard_users")
        .select("id, username, created_at")
        .eq("id", req.user.id)
        .single();

      if (error || !user) {
        return res.status(404).json({
          success: false,
          message: "User account not found."
        });
      }

      return res.json({
        success: true,
        user
      });

    } catch (error) {
      console.error("User lookup error:", error.message);
      return res.status(500).json({
        success: false,
        message: "Could not load user account."
      });
    }
  });
}
