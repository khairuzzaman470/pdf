const multer = require("multer");
const path = require("path");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, "..", "..", "uploads"));
  },
  filename: (req, file, cb) => {
    const safe = `${Date.now()}-${Math.random().toString(16).slice(2)}.pdf`;
    cb(null, safe);
  },
});

function pdfFileFilter(req, file, cb) {
  const isPdfMime = file.mimetype === "application/pdf";
  const isPdfName = (file.originalname || "").toLowerCase().endsWith(".pdf");
  if (isPdfMime || isPdfName) return cb(null, true);
  return cb(new Error("Only PDF files are allowed"));
}

const upload = multer({
  storage,
  fileFilter: pdfFileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

module.exports = { upload };
