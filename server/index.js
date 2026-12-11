import "dotenv/config";
import cors from "cors";
import express from "express";
import authRouter from "./routes/auth.js";
import catalogRouter from "./routes/catalog.js";
import ordersRouter from "./routes/orders.js";

const app = express();
const port = Number(process.env.PORT || 3001);
const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:5173").trim();

const allowedOrigins = new Set([
  frontendUrl,
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
]);

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin requests, curl/server tools, and configured frontend origins
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Origin not allowed by CORS."));
    },
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  })
);

app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "minilikha-server" });
});

app.use("/api", catalogRouter);
app.use("/api/auth", authRouter);
app.use("/api/orders", ordersRouter);

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API route not found." });
});

// Centralized JSON error handler
app.use((err, _req, res, _next) => {
  console.error("[MINILIKHA Server Error]", err);
  const status = err.status || 500;
  res.status(status).json({
    error: err.message || "Internal server error.",
  });
});

app.listen(port, () => {
  console.log(`MINILIKHA API server running at http://localhost:${port}`);
});
