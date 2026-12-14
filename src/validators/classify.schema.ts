
import { z } from "zod";

export const categories = [
  "ORDER_STATUS",
  "CANCELLATION",
  "RETURN_REFUND",
  "ADDRESS_CHANGE",
  "PAYMENT_ISSUE",
  "PRODUCT_QUERY",
  "OTHER"
] as const;

export const classifyRequestSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  merchant_id: z.string().trim().min(1).optional()
}).strict();

export const classificationSchema = z.object({
  category: z.enum(categories),
  confidence: z.number().min(0).max(1),
  order_id: z.string().nullable(),
  needs_human: z.boolean(),
  reason: z.string().min(1).max(300)
}).strict();

export type Classification = z.infer<typeof classificationSchema>;
