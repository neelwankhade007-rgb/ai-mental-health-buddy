import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { OAuth2Client } from "google-auth-library";
import { User } from "../models/User.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();
const googleClient = new OAuth2Client();

const generateToken = (id, email) => {
  return jwt.sign({ id, email }, process.env.JWT_SECRET || "vibe_catcher_secret_key", {
    expiresIn: "7d",
  });
};

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  dob: user.dob || "",
  avatar: user.avatar || "",
  authProvider: user.authProvider || "local",
});

// @route   POST /api/auth/signup
// @desc    Register a new user
// @access  Public
router.post("/signup", async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        error: "Database not connected. Please verify backend MONGODB_URI & Atlas Network IP Access settings.",
      });
    }

    const { name, email, password, dob } = req.body;

    if (!name || !email || !password || !dob) {
      return res.status(400).json({ error: "Please provide all required fields (name, email, password, and date of birth)." });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters long." });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ error: "An account with this email already exists." });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      dob,
    });

    const token = generateToken(user._id, user.email);

    res.status(201).json({
      user: formatUser(user),
      token,
      message: "Account created successfully! 🎉",
    });
  } catch (error) {
    console.error("Signup error:", error);
    if (error.code === 11000) {
      return res.status(400).json({ error: "An account with this email address already exists." });
    }
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors || {}).map((e) => e.message);
      return res.status(400).json({ error: messages.join(", ") || "Invalid user data." });
    }
    res.status(500).json({ error: error.message || "Server error during registration. Please try again." });
  }
});

// @route   POST /api/auth/login
// @desc    Authenticate user & get token
// @access  Public
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Please enter both email and password." });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(400).json({ error: "Invalid email or password." });
    }

    if (!user.password) {
      return res.status(400).json({ error: "This account uses Google Sign-In. Please continue with Google." });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: "Invalid email or password." });
    }

    const token = generateToken(user._id, user.email);

    res.json({
      user: formatUser(user),
      token,
      message: "Welcome back! 👋",
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Server error during login. Please try again." });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user profile
// @access  Private
router.get("/me", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }
    res.json({
      user: formatUser(user),
    });
  } catch (error) {
    console.error("Auth me error:", error);
    res.status(500).json({ error: "Server error fetching user profile." });
  }
});

// @route   PUT /api/auth/profile
// @desc    Update user profile (name, dob)
// @access  Private
router.put("/profile", protect, async (req, res) => {
  try {
    const { name, dob } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    if (name) user.name = name;
    if (dob !== undefined) user.dob = dob;

    await user.save();

    res.json({
      user: formatUser(user),
      message: "Profile updated successfully! ✨",
    });
  } catch (error) {
    console.error("Profile update error:", error);
    res.status(500).json({ error: "Server error updating user profile." });
  }
});

// @route   POST /api/auth/google
// @desc    Authenticate or register user via Google ID token
// @access  Public
router.post("/google", async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        error: "Database not connected. Please verify backend MONGODB_URI & Atlas Network IP Access settings.",
      });
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      return res.status(500).json({
        error: "Google OAuth is not configured on the server (missing GOOGLE_CLIENT_ID).",
      });
    }

    const { credential } = req.body;
    if (!credential) {
      return res.status(400).json({ error: "Missing Google credential token." });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: clientId,
    });

    const payload = ticket.getPayload();
    if (!payload || !payload.email || !payload.email_verified) {
      return res.status(401).json({ error: "Google account email is not verified." });
    }

    const email = payload.email.toLowerCase();
    const googleId = payload.sub;
    const name = payload.name || email.split("@")[0];
    const avatar = payload.picture || "";

    let user = await User.findOne({ $or: [{ googleId }, { email }] });

    if (user) {
      let updated = false;
      if (!user.googleId) {
        user.googleId = googleId;
        updated = true;
      }
      if (!user.avatar && avatar) {
        user.avatar = avatar;
        updated = true;
      }
      if (updated) {
        await user.save();
      }
    } else {
      user = await User.create({
        name,
        email,
        googleId,
        avatar,
        authProvider: "google",
        dob: "",
      });
    }

    const token = generateToken(user._id, user.email);

    res.json({
      user: formatUser(user),
      token,
      message: "Signed in with Google! 🎉",
    });
  } catch (error) {
    console.error("Google auth error:", error);
    res.status(401).json({ error: "Google authentication failed. Please try again." });
  }
});

export default router;
