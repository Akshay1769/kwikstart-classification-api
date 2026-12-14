
import type { RequestHandler } from "express";
import { randomUUID } from "node:crypto";
import {
  classifyRequestSchema,
  classificationSchema
} from "../validators/classify.schema.js";
import { classifyWithLLM } from "../services/openai.service.js";
import { AppError } from "../utils/app-errors.js";

export const classifyController: RequestHandler = async (req, res, next) => {
  const startedAt = Date.now();
  const requestId = randomUUID();

  res.setHeader("x-request-id", requestId);

  try {
    console.log("REQUEST BODY:", req.body);
    const input = classifyRequestSchema.safeParse(req.body);

    if (!input.success) {
      throw new AppError(
        422,
        "INVALID_INPUT",
        "Message is required and must contain between 1 and 2000 characters."
      );
    }

    const result = await classifyWithLLM(
      input.data.message,
      input.data.merchant_id
    );

    const validated = classificationSchema.safeParse(result);

    if (!validated.success) {
      throw new AppError(
        502,
        "INVALID_LLM_OUTPUT",
        "The classification service returned an invalid response."
      );
    }

    const classification = validated.data;

    const response = {
      ...classification,
      needs_human:
        classification.confidence < 0.6 ||
        classification.category === "OTHER"
          ? true
          : classification.needs_human
    };

    console.info(
      JSON.stringify({
        event: "classification_complete",
        request_id: requestId,
        duration_ms: Date.now() - startedAt,
        category: response.category
      })
    );

    return res.status(200).json(response);
  } catch (error) {
    return next(error);
  }
};
