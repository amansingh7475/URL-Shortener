import bcrypt from "bcryptjs";
import { Router } from "express";
import { clearAuthCookie, createToken, setAuthCookie } from "../config/auth";
import { User } from "../models/user";
import { requireAuth } from "../middleware/auth";
import { authRateLimiter } from "../config/rateLimit";

const router = Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function publicUser(user: { _id: unknown; name: string; email: string; createdAt?: Date; updatedAt?: Date }) {
  return { id: String(user._id), name: user.name, email: user.email, createdAt: user.createdAt, updatedAt: user.updatedAt };
}

function validateCredentials(name: unknown, email: unknown, password: unknown, requireName: boolean): string | null {
  if (requireName && (typeof name !== "string" || name.trim().length < 2)) return "Name must be at least 2 characters";
  if (typeof email !== "string" || !emailPattern.test(email.trim())) return "Please provide a valid email address";
  if (typeof password !== "string" || password.length < 8) return "Password must be at least 8 characters";
  return null;
}

router.post("/register", authRateLimiter, async (request, response, next) => {
  const { name, email, password } = request.body as { name?: unknown; email?: unknown; password?: unknown };
  const validationError = validateCredentials(name, email, password, true);
  if (validationError) {
    response.status(400).json({ success: false, message: validationError });
    return;
  }

  try {
    const normalizedEmail = (email as string).trim().toLowerCase();
    const existingUser = await User.exists({ email: normalizedEmail });
    if (existingUser) {
      response.status(409).json({ success: false, message: "An account with that email already exists" });
      return;
    }

    const hashedPassword = await bcrypt.hash(password as string, 12);
    const user = await User.create({ name: (name as string).trim(), email: normalizedEmail, password: hashedPassword });
    setAuthCookie(response, createToken(String(user._id)));
    response.status(201).json({ success: true, data: { user: publicUser(user) } });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      response.status(409).json({ success: false, message: "An account with that email already exists" });
      return;
    }
    next(error);
  }
});

router.post("/login", authRateLimiter, async (request, response, next) => {
  const { email, password } = request.body as { email?: unknown; password?: unknown };
  const validationError = validateCredentials(undefined, email, password, false);
  if (validationError) {
    response.status(400).json({ success: false, message: validationError });
    return;
  }

  try {
    const user = await User.findOne({ email: (email as string).trim().toLowerCase() }).select("+password");
    const passwordMatches = user ? await bcrypt.compare(password as string, user.password) : false;
    if (!user || !passwordMatches) {
      response.status(401).json({ success: false, message: "Invalid email or password" });
      return;
    }

    setAuthCookie(response, createToken(String(user._id)));
    response.json({ success: true, data: { user: publicUser(user) } });
  } catch (error) {
    next(error);
  }
});

router.get("/me", requireAuth, async (request, response, next) => {
  try {
    const user = await User.findById(request.userId);
    if (!user) {
      clearAuthCookie(response);
      response.status(404).json({ success: false, message: "User not found" });
      return;
    }
    response.json({ success: true, data: { user: publicUser(user) } });
  } catch (error) {
    next(error);
  }
});

router.post("/logout", (_request, response) => {
  clearAuthCookie(response);
  response.json({ success: true, message: "Logged out successfully" });
});

export default router;
