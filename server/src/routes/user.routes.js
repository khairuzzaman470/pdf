const express = require("express");
const { requireAuth } = require("../middleware/auth");
const User = require("../models/User");
const Usage = require("../models/Usage");

const router = express.Router();

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    return res.json({
      id: user._id,
      email: user.email,
      plan: user.plan,
      credits: user.credits,
    });
  } catch (e) {
    return next(e);
  }
});

router.get("/usage", requireAuth, async (req, res, next) => {
  try {
    const items = await Usage.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(100);
    return res.json({ items });
  } catch (e) {
    return next(e);
  }
});

module.exports = router;
