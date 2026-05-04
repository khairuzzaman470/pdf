const express = require("express");
const { requireAuth } = require("../middleware/auth");
const User = require("../models/User");
const { getStripe } = require("../config/stripe");

const router = express.Router();

router.post("/checkout", requireAuth, async (req, res, next) => {
  try {
    const stripe = getStripe();
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (!process.env.STRIPE_PRICE_ID) {
      return res.status(500).json({ message: "STRIPE_PRICE_ID not configured" });
    }

    const clientBaseUrl = process.env.CLIENT_BASE_URL;
    if (!clientBaseUrl) return res.status(500).json({ message: "CLIENT_BASE_URL not configured" });

    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({ email: user.email });
      customerId = customer.id;
      user.stripeCustomerId = customerId;
      await user.save();
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: process.env.STRIPE_PRICE_ID, quantity: 1 }],
      success_url: `${clientBaseUrl}/billing/success`,
      cancel_url: `${clientBaseUrl}/billing/cancel`,
      metadata: {
        userId: user._id.toString(),
      },
    });

    return res.json({ url: session.url });
  } catch (e) {
    return next(e);
  }
});

router.post("/portal", requireAuth, async (req, res, next) => {
  try {
    const stripe = getStripe();
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (!user.stripeCustomerId) return res.status(400).json({ message: "No Stripe customer" });

    const clientBaseUrl = process.env.CLIENT_BASE_URL;
    if (!clientBaseUrl) return res.status(500).json({ message: "CLIENT_BASE_URL not configured" });

    const portal = await stripe.billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${clientBaseUrl}/dashboard`,
    });

    return res.json({ url: portal.url });
  } catch (e) {
    return next(e);
  }
});

module.exports = router;
