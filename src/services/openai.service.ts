
import OpenAI from "openai";
import { classificationSchema } from "../validators/classify.schema.js";
import type { Classification } from "../validators/classify.schema.js";
import { AppError } from "../utils/app-errors.js";

const outputSchema = {
  type: "object",
  properties: {
    category: {
      type: "string",
      enum: [
        "ORDER_STATUS",
        "CANCELLATION",
        "RETURN_REFUND",
        "ADDRESS_CHANGE",
        "PAYMENT_ISSUE",
        "PRODUCT_QUERY",
        "OTHER"
      ]
    },
    confidence: {
      type: "number",
      minimum: 0,
      maximum: 1
    },
    order_id: {
      type: ["string", "null"]
    },
    needs_human: {
      type: "boolean"
    },
    reason: {
      type: "string"
    }
  },
  required: [
    "category",
    "confidence",
    "order_id",
    "needs_human",
    "reason"
  ],
  additionalProperties: false
};

function isTimeoutError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  return (
    error.name.toLowerCase().includes("timeout") ||
    error.message.toLowerCase().includes("timed out") ||
    error.message.toLowerCase().includes("timeout")
  );
}

export async function classifyWithLLM(
  message: string,
  merchantId?: string
): Promise<Classification> {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL;

  if (!apiKey || !model) {
    throw new AppError(
      502,
      "LLM_CONFIGURATION_ERROR",
      "The classification service is not configured."
    );
  }

  const client = new OpenAI({
    apiKey,
    timeout: 10000,
    maxRetries: 0
  });

  const systemPrompt = `
You are a customer support message classifier for D2C brands.

Classify the customer's message into exactly one category:
ORDER_STATUS, CANCELLATION, RETURN_REFUND, ADDRESS_CHANGE,
PAYMENT_ISSUE, PRODUCT_QUERY, OTHER.

Rules:
1. Extract an order ID if one is explicitly present. Otherwise use null.
2. Confidence must be a number between 0 and 1.
3. Set needs_human to true if confidence is below 0.6 or category is OTHER.
4. Give one short sentence explaining the classification.
5. Do not invent order IDs or customer information.
6. Understand messages written in different languages.
7. Return only the structured output requested.
`;

  const userPrompt = `
Merchant ID: ${merchantId ?? "Not provided"}

Customer message:
${message}
`;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await client.chat.completions.create({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "customer_classification",
            strict: true,
            schema: outputSchema
          }
        }
      });

      const content = response.choices[0]?.message?.content;

      if (!content) {
        throw new AppError(
          502,
          "INVALID_LLM_OUTPUT",
          "The classification service returned an empty response."
        );
      }

      let parsed: unknown;

      try {
        parsed = JSON.parse(content);
      } catch {
        throw new AppError(
          502,
          "INVALID_LLM_OUTPUT",
          "The classification service returned invalid JSON."
        );
      }

      const result = classificationSchema.safeParse(parsed);

      if (!result.success) {
        throw new AppError(
          502,
          "INVALID_LLM_OUTPUT",
          "The classification service returned an invalid response."
        );
      }

      return result.data;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      if (isTimeoutError(error)) {
        if (attempt === 0) {
          continue;
        }

        throw new AppError(
          504,
          "LLM_TIMEOUT",
          "The classification service timed out. Please try again."
        );
      }

      throw new AppError(
        502,
        "LLM_ERROR",
        "The classification service could not complete the request."
      );
    }
  }

  throw new AppError(
    504,
    "LLM_TIMEOUT",
    "The classification service timed out. Please try again."
  );
}
