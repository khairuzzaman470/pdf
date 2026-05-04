const mongoose = require("mongoose");

const UsageSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    tool: {
      type: String,
      enum: ["merge", "split", "compress", "rotate", "watermark", "protect", "unlock"],
      required: true,
    },
    creditsCharged: { type: Number, required: true },
    meta: { type: Object, default: {} },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Usage", UsageSchema);
