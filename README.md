
# Kwikstart Customer Message Classification API

A backend API that uses an OpenAI model to classify customer support messages into structured categories.

## Tech Stack

- Node.js
- TypeScript
- Express
- OpenAI API
- Zod
- Vitest
- Supertest

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file using `.env.example` as a reference.

3. Add your OpenAI API key and the model name provided by the company.

4. Start the development server:

   ```bash
   npm run dev
   ```

5. The API runs at `http://localhost:3000`.

## API

### POST /classify

Request:

```json
{
  "message": "Where is my order ORD123?",
  "merchant_id": "m_001"
}
```

Response:

```json
{
  "category": "ORDER_STATUS",
  "confidence": 0.95,
  "order_id": "ORD123",
  "needs_human": false,
  "reason": "The customer is asking about order delivery status."
}
```

### GET /health

Returns:

```json
{
  "status": "ok"
}
```

## Supported Categories

- ORDER_STATUS
- CANCELLATION
- RETURN_REFUND
- ADDRESS_CHANGE
- PAYMENT_ISSUE
- PRODUCT_QUERY
- OTHER

## Validation and Error Handling

- Message must be a string containing 1–2000 characters after trimming.
- LLM output is validated using Zod.
- Invalid input returns HTTP 422.
- Invalid LLM output returns HTTP 502.
- LLM timeout returns HTTP 504 after one retry.
- Human review is required when confidence is below 0.6 or category is OTHER.

## Run Tests

```bash
npm test
```

Tests use a mocked LLM service and do not make real OpenAI API calls.

## Build

```bash
npm run build
```

## Start Production Build

```bash
npm start
```
