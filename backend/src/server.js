import "dotenv/config"; // must be first: db.js reads DATABASE_URL when it loads
import express from "express";
import cookieParser from "cookie-parser";
import { connectDB, disconnectDB } from "./config/db.js";

import authRoutes from "./routes/authRoutes.js";
import quotationRoutes from "./routes/quotationRoutes.js";

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET is missing or too short (use at least 32 characters). Check backend/.env");
  process.exit(1);
}

await connectDB();

const app = express();
app.disable("x-powered-by");

// PDFs travel as base64 inside JSON (~33% bigger), so allow more than the 100kb default.
app.use(express.json({ limit: "15mb" }));
app.use(cookieParser());

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/quotations", quotationRoutes);

app.use((_req, res) => res.status(404).json({ message: "Not found." }));

// Express 5 forwards errors from async handlers here automatically.
app.use((err, _req, res, _next) => {
  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "The request is too large." });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON." });
  }
  console.error("Unhandled error:", err);
  res.status(500).json({ message: "Something went wrong on the server." });
});

const PORT = process.env.PORT || 5001;
const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

const shutdown = (code) => {
  server.close(async () => {
    await disconnectDB();
    process.exit(code);
  });
};

process.on("unhandledRejection", (err) => {
  console.error("Unhandled Rejection:", err);
  shutdown(1);
});

process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err);
  shutdown(1);
});

process.on("SIGTERM", () => {
  console.log("SIGTERM received, shutting down gracefully");
  shutdown(0);
});
