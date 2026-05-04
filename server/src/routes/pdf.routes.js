const express = require("express");
const path = require("path");
const fs = require("fs");
const archiver = require("archiver");
const { z } = require("zod");
const { requireAuth } = require("../middleware/auth");
const { upload } = require("../middleware/upload");
const { safeUnlink } = require("../utils/files");
const { chargeUsage } = require("../services/usage.service");
const {
  mergePdfs,
  splitPdfRange,
  compressPdf,
  rotatePdf,
  watermarkPdf,
  protectPdf,
  unlockPdf,
} = require("../services/pdf.service");

const router = express.Router();

function sendFile(res, filePath, downloadName = "output.pdf") {
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename=\"${downloadName}\"`);
  const stream = fs.createReadStream(filePath);
  stream.pipe(res);
}

router.post(
  "/merge",
  requireAuth,
  upload.array("files", 10),
  async (req, res, next) => {
    const inputs = (req.files || []).map((f) => f.path);
    try {
      if (inputs.length < 2) return res.status(400).json({ message: "Upload at least 2 PDF files" });

      await chargeUsage({ userId: req.user.id, tool: "merge", credits: 1, meta: { count: inputs.length } });

      const out = await mergePdfs(inputs);
      res.on("finish", async () => {
        await Promise.all(inputs.map(safeUnlink));
        await safeUnlink(out);
      });

      return sendFile(res, out, "merged.pdf");
    } catch (e) {
      await Promise.all(inputs.map(safeUnlink));
      return next(e);
    }
  }
);

router.post(
  "/split",
  requireAuth,
  upload.single("file"),
  async (req, res, next) => {
    const input = req.file?.path;
    try {
      if (!input) return res.status(400).json({ message: "Missing file" });

      const schema = z.object({
        ranges: z
          .string()
          .min(1)
          .transform((s) => {
            const parts = s
              .split(",")
              .map((p) => p.trim())
              .filter(Boolean);
            return parts.map((p) => {
              const [a, b] = p.split("-").map((x) => parseInt(x, 10));
              return { from: a, to: b };
            });
          })
          .refine((arr) => arr.every((r) => Number.isFinite(r.from) && Number.isFinite(r.to) && r.from >= 1 && r.to >= r.from), {
            message: "Invalid ranges format. Example: 1-2,3-5",
          }),
      });

      const { ranges } = schema.parse(req.body);

      await chargeUsage({ userId: req.user.id, tool: "split", credits: 1, meta: { ranges } });

      const outFiles = await splitPdfRange(input, ranges);

      if (outFiles.length === 1) {
        const out = outFiles[0];
        res.on("finish", async () => {
          await safeUnlink(input);
          await safeUnlink(out);
        });
        return sendFile(res, out, "split.pdf");
      }

      res.setHeader("Content-Type", "application/zip");
      res.setHeader("Content-Disposition", "attachment; filename=\"split.zip\"");
      const archive = archiver("zip", { zlib: { level: 9 } });

      archive.on("error", (err) => next(err));
      archive.pipe(res);

      outFiles.forEach((p, idx) => {
        archive.file(p, { name: `split-${idx + 1}.pdf` });
      });

      res.on("finish", async () => {
        await safeUnlink(input);
        await Promise.all(outFiles.map(safeUnlink));
      });

      await archive.finalize();
      return;
    } catch (e) {
      await safeUnlink(input);
      return next(e);
    }
  }
);

router.post(
  "/compress",
  requireAuth,
  upload.single("file"),
  async (req, res, next) => {
    const input = req.file?.path;
    try {
      if (!input) return res.status(400).json({ message: "Missing file" });

      await chargeUsage({ userId: req.user.id, tool: "compress", credits: 1 });
      const out = await compressPdf(input);

      res.on("finish", async () => {
        await safeUnlink(input);
        await safeUnlink(out);
      });
      return sendFile(res, out, "compressed.pdf");
    } catch (e) {
      await safeUnlink(input);
      return next(e);
    }
  }
);

router.post(
  "/rotate",
  requireAuth,
  upload.single("file"),
  async (req, res, next) => {
    const input = req.file?.path;
    try {
      if (!input) return res.status(400).json({ message: "Missing file" });

      const schema = z.object({
        degrees: z.coerce.number().refine((n) => [90, 180, 270, -90].includes(n), {
          message: "degrees must be one of 90, 180, 270, -90",
        }),
      });

      const { degrees } = schema.parse(req.body);

      await chargeUsage({ userId: req.user.id, tool: "rotate", credits: 1, meta: { degrees } });
      const out = await rotatePdf(input, degrees);

      res.on("finish", async () => {
        await safeUnlink(input);
        await safeUnlink(out);
      });
      return sendFile(res, out, "rotated.pdf");
    } catch (e) {
      await safeUnlink(input);
      return next(e);
    }
  }
);

router.post(
  "/watermark",
  requireAuth,
  upload.single("file"),
  async (req, res, next) => {
    const input = req.file?.path;
    try {
      if (!input) return res.status(400).json({ message: "Missing file" });

      const schema = z.object({
        text: z.string().min(1).max(120),
      });

      const { text } = schema.parse(req.body);

      await chargeUsage({ userId: req.user.id, tool: "watermark", credits: 1, meta: { text } });
      const out = await watermarkPdf(input, text);

      res.on("finish", async () => {
        await safeUnlink(input);
        await safeUnlink(out);
      });
      return sendFile(res, out, "watermarked.pdf");
    } catch (e) {
      await safeUnlink(input);
      return next(e);
    }
  }
);

router.post(
  "/protect",
  requireAuth,
  upload.single("file"),
  async (req, res, next) => {
    const input = req.file?.path;
    try {
      if (!input) return res.status(400).json({ message: "Missing file" });

      const schema = z.object({
        password: z.string().min(4).max(64),
      });

      const { password } = schema.parse(req.body);

      await chargeUsage({ userId: req.user.id, tool: "protect", credits: 1 });
      const out = await protectPdf(input, password);

      res.on("finish", async () => {
        await safeUnlink(input);
        await safeUnlink(out);
      });
      return sendFile(res, out, "protected.pdf");
    } catch (e) {
      await safeUnlink(input);
      return next(e);
    }
  }
);

router.post(
  "/unlock",
  requireAuth,
  upload.single("file"),
  async (req, res, next) => {
    const input = req.file?.path;
    try {
      if (!input) return res.status(400).json({ message: "Missing file" });

      const schema = z.object({
        password: z.string().min(1).max(64),
      });

      const { password } = schema.parse(req.body);

      await chargeUsage({ userId: req.user.id, tool: "unlock", credits: 1 });
      const out = await unlockPdf(input, password);

      res.on("finish", async () => {
        await safeUnlink(input);
        await safeUnlink(out);
      });
      return sendFile(res, out, "unlocked.pdf");
    } catch (e) {
      await safeUnlink(input);
      return next(e);
    }
  }
);

module.exports = router;
