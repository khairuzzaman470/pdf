const User = require("../models/User");
const Usage = require("../models/Usage");

async function chargeUsage({ userId, tool, credits = 1, meta = {} }) {
  const user = await User.findById(userId);
  if (!user) {
    const err = new Error("User not found");
    err.statusCode = 404;
    throw err;
  }

  let charged = 0;
  if (user.plan === "free") {
    if ((user.credits ?? 0) < credits) {
      const err = new Error("Not enough credits. Upgrade to Pro.");
      err.statusCode = 402;
      throw err;
    }
    user.credits -= credits;
    charged = credits;
    await user.save();
  }

  await Usage.create({ userId: user._id, tool, creditsCharged: charged, meta });

  return {
    user,
    creditsCharged: charged,
  };
}

module.exports = { chargeUsage };
