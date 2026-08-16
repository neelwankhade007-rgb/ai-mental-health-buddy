import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { User } from "../models/User.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

const generateToken = (id, email) => {
  return jwt.sign({ id, email }, process.env.JWT_SECRET || "vibe_catcher_secret_key", {
    expiresIn: "7d",
  });
};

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
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        dob: user.dob || "",
      },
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

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: "Invalid email or password." });
    }

    const token = generateToken(user._id, user.email);

    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        dob: user.dob || "",
      },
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
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        dob: user.dob || "",
      },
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
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        dob: user.dob || "",
      },
      message: "Profile updated successfully! ✨",
    });
  } catch (error) {
    console.error("Profile update error:", error);
    res.status(500).json({ error: "Server error updating user profile." });
  }
});

export default router;
