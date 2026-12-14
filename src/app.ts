
import express from "express";
import classifyRoutes from "./routes/classify.routes.js";
import { errorHandler } from "./middleware/error.middleware.js";

const app = express();

app.use(express.json({ limit: "16kb" }));

app.get("/", (req, res) => {
  res.json({ message: "Kwikstart API is running" });
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/classify", classifyRoutes);

app.use(errorHandler);

export default app;
