
import { Router } from "express";
import { classifyController } from "../controllers/classify.controller.js";

const router = Router();

router.post("/", classifyController);

export default router;
