const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { PDFDocument, StandardFonts, rgb, degrees } = require("pdf-lib");

function outPath(ext = "pdf") {
  return path.join(__dirname, "..", "..", "uploads", `${Date.now()}-${Math.random().toString(16).slice(2)}.${ext}`);
}

async function loadPdfOrThrow(filePath) {
  try {
    const bytes = await fs.promises.readFile(filePath);
    return await PDFDocument.load(bytes);
  } catch (err) {
    const e = new Error("Invalid or unsupported PDF file. Please upload a standard PDF.");
    e.statusCode = 400;
    throw e;
  }
}

async function mergePdfs(inputPaths) {
  const merged = await PDFDocument.create();

  for (const p of inputPaths) {
    const doc = await loadPdfOrThrow(p);
    const pages = await merged.copyPages(doc, doc.getPageIndices());
    for (const page of pages) merged.addPage(page);
  }

  const out = outPath("pdf");
  const mergedBytes = await merged.save();
  await fs.promises.writeFile(out, mergedBytes);
  return out;
}

async function splitPdfRange(inputPath, ranges) {
  const doc = await loadPdfOrThrow(inputPath);
  const pageCount = doc.getPageCount();
  const outFiles = [];

  for (const r of ranges) {
    const outDoc = await PDFDocument.create();
    const from = Math.max(1, r.from);
    const to = Math.min(pageCount, r.to);

    if (from > pageCount || to < from) {
      const err = new Error(`Invalid range ${r.from}-${r.to}. This PDF has ${pageCount} page(s).`);
      err.statusCode = 400;
      throw err;
    }

    const indices = [];
    for (let i = from; i <= to; i += 1) indices.push(i - 1);
    const pages = await outDoc.copyPages(doc, indices);
    for (const p of pages) outDoc.addPage(p);
    const out = outPath("pdf");
    await fs.promises.writeFile(out, await outDoc.save());
    outFiles.push(out);
  }

  return outFiles;
}

async function rotatePdf(inputPath, rotationDeg) {
  const bytes = await fs.promises.readFile(inputPath);
  const doc = await PDFDocument.load(bytes);
  for (const page of doc.getPages()) {
    const cur = page.getRotation().angle;
    page.setRotation(degrees((cur + rotationDeg) % 360));
  }
  const out = outPath("pdf");
  await fs.promises.writeFile(out, await doc.save());
  return out;
}

async function watermarkPdf(inputPath, text) {
  const bytes = await fs.promises.readFile(inputPath);
  const doc = await PDFDocument.load(bytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);

  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    page.drawText(text, {
      x: 40,
      y: height / 2,
      size: 48,
      font,
      color: rgb(0.75, 0.75, 0.75),
      rotate: degrees(35),
      opacity: 0.35,
    });
  }

  const out = outPath("pdf");
  await fs.promises.writeFile(out, await doc.save());
  return out;
}

async function basicCompressPdf(inputPath) {
  const bytes = await fs.promises.readFile(inputPath);
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const out = outPath("pdf");
  await fs.promises.writeFile(out, await doc.save({ useObjectStreams: true }));
  return out;
}

function runExternal(cmd, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stderr = "";
    child.stderr.on("data", (d) => {
      stderr += d.toString();
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) return resolve();
      return reject(new Error(stderr || `${cmd} exited with code ${code}`));
    });
  });
}

async function compressPdf(inputPath) {
  if (process.env.GS_PATH) {
    const out = outPath("pdf");
    const gs = process.env.GS_PATH;
    if (fs.existsSync(gs)) {
      try {
        await runExternal(gs, [
          "-sDEVICE=pdfwrite",
          "-dCompatibilityLevel=1.4",
          "-dPDFSETTINGS=/ebook",
          "-dNOPAUSE",
          "-dQUIET",
          "-dBATCH",
          `-sOutputFile=${out}`,
          inputPath,
        ]);
        return out;
      } catch (err) {
        // Fall back to built-in compression when Ghostscript fails.
      }
    }
  }
  return basicCompressPdf(inputPath);
}

async function protectPdf(inputPath, password) {
  const qpdf = process.env.QPDF_PATH;
  if (!qpdf) {
    const err = new Error("Protect requires QPDF_PATH configured on server");
    err.statusCode = 501;
    throw err;
  }
  const out = outPath("pdf");
  await runExternal(qpdf, ["--encrypt", password, password, "256", "--", inputPath, out]);
  return out;
}

async function unlockPdf(inputPath, password) {
  const qpdf = process.env.QPDF_PATH;
  if (!qpdf) {
    const err = new Error("Unlock requires QPDF_PATH configured on server");
    err.statusCode = 501;
    throw err;
  }
  const out = outPath("pdf");
  await runExternal(qpdf, [`--password=${password}`, "--decrypt", "--", inputPath, out]);
  return out;
}

module.exports = {
  mergePdfs,
  splitPdfRange,
  compressPdf,
  rotatePdf,
  watermarkPdf,
  protectPdf,
  unlockPdf,
};
