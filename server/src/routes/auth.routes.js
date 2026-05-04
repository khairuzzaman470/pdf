const express = require("express");
const bcrypt = require("bcryptjs");
const { z } = require("zod");
const User = require("../models/User");
const { signAccessToken } = require("../utils/jwt");

const router = express.Router();

router.post("/register", async (req, res, next) => {
  try {
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(8).max(200),
    });

    const { email, password } = schema.parse(req.body);

    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ message: "Email already in use" });

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ email, passwordHash });

    const token = signAccessToken(user._id.toString());
    return res.status(201).json({
      token,
      user: {
        id: user._id,
        email: user.email,
        plan: user.plan,
        credits: user.credits,
      },
    });
  } catch (e) {
    return next(e);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(1).max(200),
    });

    const { email, password } = schema.parse(req.body);

    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: "Invalid credentials" });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ message: "Invalid credentials" });

    const token = signAccessToken(user._id.toString());
    return res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        plan: user.plan,
        credits: user.credits,
      },
    });
  } catch (e) {
    return next(e);
  }
});

module.exports = router;
