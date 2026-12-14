import "./env.js";

import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";

import { errorHandler } from "./lib/http.js";
import { adminRouter } from "./routes/admin.routes.js";
import { authRouter } from "./routes/auth.routes.js";
import { classifierRouter } from "./routes/classifier.routes.js";
import { healthRouter } from "./routes/health.routes.js";
import { lotsRouter } from "./routes/lots.routes.js";
import { meRouter } from "./routes/me.routes.js";
import { officerRouter } from "./routes/officer.routes.js";
import { ordersRouter } from "./routes/orders.routes.js";
import { uploadsRouter } from "./routes/uploads.routes.js";

const PORT = Number(process.env.PORT ?? 4000);
const FRONTEND_ORIGIN =
  process.env.FRONTEND_ORIGIN ?? "http://localhost:3000";

const app = express();

app.use(
  cors({
    origin: FRONTEND_ORIGIN,
    credentials: true,
  }),
);
app.use(express.json());
app.use(cookieParser());

app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/me", meRouter);
app.use("/api/lots", lotsRouter);
app.use("/api/orders", ordersRouter);
app.use("/api/admin", adminRouter);
app.use("/api/officer", officerRouter);
app.use("/api/classify", classifierRouter);
app.use("/api/uploads", uploadsRouter);

app.use("/api", (_request, response) => {
  response.status(404).json({ error: "Not found" });
});

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`EcoWaste API listening on http://localhost:${PORT}`);
});
