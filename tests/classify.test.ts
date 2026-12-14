
import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { classifyWithLLM } from "../src/services/openai.service.js";

vi.mock("../src/services/openai.service.js", () => ({
  classifyWithLLM: vi.fn()
}));

const mockedClassify = vi.mocked(classifyWithLLM);

beforeEach(() => {
  mockedClassify.mockReset();
});

describe("POST /classify", () => {
  it("classifies a valid customer message", async () => {
    mockedClassify.mockResolvedValue({
      category: "ORDER_STATUS",
      confidence: 0.95,
      order_id: "ORD123",
      needs_human: false,
      reason: "The customer is asking about order delivery status."
    });

    const response = await request(app)
      .post("/classify")
      .send({
        message: "Where is my order ORD123?",
        merchant_id: "m_001"
      });

    expect(response.status).toBe(200);
    expect(response.body.category).toBe("ORDER_STATUS");
    expect(response.body.order_id).toBe("ORD123");
    expect(response.body.needs_human).toBe(false);
  });

  it("rejects invalid input", async () => {
    const response = await request(app)
      .post("/classify")
      .send({ message: "   " });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("INVALID_INPUT");
    expect(mockedClassify).not.toHaveBeenCalled();
  });

  it("rejects invalid LLM output", async () => {
    mockedClassify.mockResolvedValue({
      category: "UNKNOWN_CATEGORY",
      confidence: 0.95,
      order_id: null,
      needs_human: false,
      reason: "Invalid category returned."
    } as never);

    const response = await request(app)
      .post("/classify")
      .send({ message: "Where is my order?" });

    expect(response.status).toBe(502);
    expect(response.body.error.code).toBe("INVALID_LLM_OUTPUT");
  });

  it("forces human review when confidence is below 0.6", async () => {
    mockedClassify.mockResolvedValue({
      category: "ORDER_STATUS",
      confidence: 0.4,
      order_id: null,
      needs_human: false,
      reason: "The message is unclear."
    });

    const response = await request(app)
      .post("/classify")
      .send({ message: "What's happening?" });

    expect(response.status).toBe(200);
    expect(response.body.needs_human).toBe(true);
  });

  it("forces human review for OTHER category", async () => {
    mockedClassify.mockResolvedValue({
      category: "OTHER",
      confidence: 0.9,
      order_id: null,
      needs_human: false,
      reason: "The message does not match a supported category."
    });

    const response = await request(app)
      .post("/classify")
      .send({ message: "Hello there" });

    expect(response.status).toBe(200);
    expect(response.body.needs_human).toBe(true);
  });
});
