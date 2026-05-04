const express = require("express");
const User = require("../models/User");
const { getStripe } = require("../config/stripe");

const router = express.Router();

router.post("/", async (req, res, next) => {
  try {
    const stripe = getStripe();
    const signature = req.headers["stripe-signature"];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) return res.status(500).json({ message: "STRIPE_WEBHOOK_SECRET not configured" });

    let event;
    try {
      event = stripe.webhooks.constructEvent(req.body, signature, webhookSecret);
    } catch (err) {
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const userId = session.metadata?.userId;
      if (userId) {
        const user = await User.findById(userId);
        if (user) {
          user.plan = "pro";
          user.credits = 999999;
          if (session.subscription) user.stripeSubscriptionId = session.subscription;
          await user.save();
        }
      }
    }

    if (event.type === "customer.subscription.deleted") {
      const subscription = event.data.object;
      const customerId = subscription.customer;
      const user = await User.findOne({ stripeCustomerId: customerId });
      if (user) {
        user.plan = "free";
        user.credits = Math.min(user.credits ?? 5, 5);
        user.stripeSubscriptionId = null;
        await user.save();
      }
    }

    return res.json({ received: true });
  } catch (e) {
    return next(e);
  }
});

module.exports = router;
