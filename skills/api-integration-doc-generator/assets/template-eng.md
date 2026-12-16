# Orders Service API — Integration Guide

* **Version:** 1.0.0
* **Last Updated:** 2026-01-15
* **API Version:** v1
* **Status:** Active
* **Related Specs:** `openapi.yaml` | `Orders.postman_collection.json`

---

## 1. Overview

The Orders Service API enables partner systems to create customer orders synchronously and query asynchronous fulfillment status updates. Requests require an OAuth 2.0 Bearer Token and support safe retries via `Idempotency-Key`.

**Key Capabilities:**

* Synchronous order creation (`201 Created`) with deterministic deduplication via `Idempotency-Key`
* Asynchronous fulfillment processing tracked via `orderId` polling or signed webhook callbacks
* Standardized RFC 9457 (`application/problem+json`) error responses with `traceId` correlation

### 1.1 Endpoint Summary

| Method | Path | Mode | Description |
|--------|------|------|-------------|
| `POST` | `/v1/orders` | Sync | Create a customer order with `Idempotency-Key` deduplication |
| `GET` | `/v1/orders/{orderId}` | Sync | Query order fulfillment status by `orderId` |

---

## 2. Environments & Base URLs

| Environment | API Base URL | Auth Base URL | Network & Access Rules |
|-------------|--------------|---------------|------------------------|
| **Sandbox** | https://api-sandbox.example.com/orders | https://auth-sandbox.example.com | Open to registered sandbox credentials; synthetic test data only |
| **UAT / Staging** | https://api-uat.example.com/orders | https://auth-uat.example.com | IP allowlist required; TLS 1.2+ mandatory |

> **Note:** Production URLs, credentials, certificates, and internal network details are excluded from this guide and are delivered separately through a secure onboarding channel upon Go-Live approval.

---

## 3. Authentication & Authorization

All API endpoints require a valid Bearer Token in the `Authorization` header. Never authenticate before every API call; cache tokens until shortly before expiration.

### 3.1 Token Acquisition

```text
POST /oauth/token
Content-Type: application/json
```

**Request:**

```json
{
  "grantType": "client_credentials",
  "clientId": "<CLIENT_ID>",
  "clientSecret": "<CLIENT_SECRET>",
  "scope": "orders:write orders:read"
}
```

**Response (200 OK):**

```json
{
  "accessToken": "<ACCESS_TOKEN>",
  "tokenType": "Bearer",
  "expiresIn": 3600,
  "scope": "orders:write orders:read"
}
```

| Field | Type | Description |
|-------|------|-------------|
| `accessToken` | string | Bearer Token sent in the `Authorization` header |
| `tokenType` | string | Token scheme (`Bearer`) |
| `expiresIn` | integer | Token lifetime in seconds (default: `3600`) |
| `scope` | string | Space-delimited granted scopes |

### 3.2 Token Usage & Lifecycle

* Include `Authorization: Bearer <ACCESS_TOKEN>` on every request.
* Refresh proactively when less than `60` seconds remain before `expiresIn` elapses.
* On `401 Unauthorized`, discard the cached token, request a fresh token once, and replay the call. Halt and alert if consecutive `401` responses occur to prevent credential lockout.

---

## 4. Endpoints Reference

### 4.1 Create Order

```text
POST /v1/orders
Content-Type: application/json
Authorization: Bearer <ACCESS_TOKEN>
Idempotency-Key: <UUID>
```

#### Request Headers

| Header | Type | Required | Rule | Description |
|--------|------|----------|------|-------------|
| `Authorization` | string | **Yes** | `Bearer <ACCESS_TOKEN>` | Valid OAuth 2.0 Bearer Token with `orders:write` scope |
| `Content-Type` | string | **Yes** | `application/json` | Payload media type |
| `Idempotency-Key` | string (UUID) | **Yes** | UUID v4, max 64 chars | Unique key per logical order creation attempt |

#### Request Body

| Field | Type | Required | Rule / Format | Description |
|-------|------|----------|---------------|-------------|
| `externalOrderId` | string | **Yes** | 3–64 chars; letters, digits, underscore, or hyphen (see regex below) | Consumer system's unique order reference |
| `currency` | string | **Yes** | ISO-4217 uppercase (`USD`, `EUR`, `TRY`) | Order currency code |
| `amount` | number | **Yes** | Positive decimal `> 0.00`, max 2 decimals | Total order amount |
| `customer` | object | **Yes** | Non-null object | Customer contact details |
| `customer.email` | string | **Yes** | Valid RFC 5322 email | Notification email address |
| `customer.phone` | string | No | E.164 format (+ followed by 8–15 digits; see regex below) | Optional SMS contact number |
| `scheduledAt` | string | No | ISO-8601 UTC (`yyyy-MM-ddTHH:mm:ssZ`) | Future execution timestamp; processed immediately if omitted |

#### Format Patterns

```text
externalOrderId : ^[A-Za-z0-9_-]+$
customer.phone  : ^\+[1-9]\d{7,14}$
```

#### Validation Examples

| Field | Valid Example | Invalid Example | Reason |
|-------|---------------|-----------------|--------|
| `externalOrderId` | `EXT-2026-0001` | `EXT 2026` | Spaces are not allowed |
| `currency` | `USD` | `usd` | Must be uppercase ISO-4217 code |
| `customer.phone` | `+15550100199` | `5550100199` | Missing leading `+` country code |

**Sample Request:**

```json
{
  "externalOrderId": "EXT-2026-0001",
  "currency": "USD",
  "amount": 149.90,
  "customer": {
    "email": "developer@example.com",
    "phone": "+15550100199"
  },
  "scheduledAt": "2026-01-20T12:00:00Z"
}
```

**Sample Success Response (201 Created):**

```json
{
  "orderId": "ord_01J8Z9K2M3N4P5Q6R7S8T9",
  "externalOrderId": "EXT-2026-0001",
  "status": "ACCEPTED",
  "createdAt": "2026-01-15T10:15:30Z",
  "traceId": "9f8e7d6c5b4a32109f8e7d6c5b4a3210"
}
```

#### Response Schema

| Field | Type | Nullable | Description |
|-------|------|----------|-------------|
| `orderId` | string | No | Server-assigned unique order identifier |
| `externalOrderId` | string | No | Echoed consumer reference |
| `status` | string | No | Lifecycle status (`ACCEPTED`, `PROCESSING`, `COMPLETED`, `FAILED`) |
| `createdAt` | string | No | Creation timestamp in ISO-8601 UTC |
| `traceId` | string | No | Correlation identifier for logging and support |

---

### 4.2 Get Order Status

```text
GET /v1/orders/{orderId}
Authorization: Bearer <ACCESS_TOKEN>
```

#### Path Parameters

| Parameter | Type | Required | Rule | Description |
|-----------|------|----------|------|-------------|
| `orderId` | string | **Yes** | Non-empty `ord_*` identifier | Order identifier returned by `POST /v1/orders` |

**Sample Success Response (200 OK):**

```json
{
  "orderId": "ord_01J8Z9K2M3N4P5Q6R7S8T9",
  "externalOrderId": "EXT-2026-0001",
  "status": "COMPLETED",
  "updatedAt": "2026-01-15T10:16:02Z",
  "traceId": "1a2b3c4d5e6f708192a3b4c5d6e7f809"
}
```

---

## 5. Operational & Resilience Guidelines

* **Idempotency:** `POST /v1/orders` caches responses by `Idempotency-Key` for `24` hours. Reusing the same key with an identical payload returns the original `201` response with header `X-Idempotent-Replay: true`. Reusing a key with a different payload returns `409 Conflict`.
* **Timeouts:** Configure client connect timeout to `5s` and read timeout to `15s`.
* **Retry Policy:** Retry only on connection timeouts, `429`, `502`, `503`, and `504` using exponential backoff with jitter (e.g., `1s`, `2s`, `4s`, max `3` attempts). Never auto-retry `400`, `401`, `403`, `404`, or `422`.
* **Async Polling:** After `ACCEPTED`, poll `GET /v1/orders/{orderId}` starting after `2s` with backoff up to `30s` until status reaches `COMPLETED` or `FAILED`.
* **Rate Limiting:** Default sandbox quota is `60` requests/minute per client. Inspect `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`, and honor `Retry-After` on `429`.
* **Payload Limits:** Maximum request body size is `1 MB` (`413 Payload Too Large` if exceeded).
* **Forward Compatibility:** Ignore unrecognized response fields and handle new enum values gracefully so additive API updates do not break deserialization.
* **PII Masking:** Mask `customer.email`, `customer.phone`, and `Authorization` headers before persisting application logs.

---

## 6. Error Handling & Error Catalog

Errors follow **RFC 9457** (`application/problem+json`). Always log `traceId` alongside the HTTP status code.

**Sample Error Response (400 Bad Request):**

```json
{
  "type": "https://errors.example.com/orders/validation-failed",
  "title": "Request validation failed",
  "status": 400,
  "detail": "Field 'currency' must be a valid uppercase ISO-4217 code.",
  "instance": "/v1/orders",
  "errorCode": "ORD_VALIDATION_ERROR",
  "traceId": "7c6b5a4938271605f4e3d2c1b0a9f8e7"
}
```

### 6.1 HTTP Status Matrix

| HTTP Status | Meaning | Retryable | Consumer Action |
|-------------|---------|-----------|-----------------|
| `400 Bad Request` | Malformed JSON or schema validation failure | No | Fix request payload before resending |
| `401 Unauthorized` | Missing, invalid, or expired Bearer Token | Once after re-auth | Acquire a new token and retry once |
| `403 Forbidden` | Insufficient scope or IP not allowlisted | No | Verify scopes and environment allowlist |
| `404 Not Found` | Order identifier does not exist | No | Verify `orderId` and target environment |
| `409 Conflict` | `Idempotency-Key` reused with a different payload | No | Generate a new `Idempotency-Key` for new orders |
| `413 Payload Too Large` | Request body exceeds `1 MB` | No | Reduce payload size |
| `429 Too Many Requests` | Rate limit quota exceeded | Yes | Wait `Retry-After` seconds before retrying |
| `500 Internal Server Error` | Unexpected server failure | Conditional | Retry idempotent requests with backoff; escalate with `traceId` |
| `503 Service Unavailable` | Temporary dependency outage | Yes | Retry with exponential backoff + jitter |

### 6.2 Domain Error Codes

| Error Code | HTTP Status | Sample Message | Trigger Condition | Remediation |
|------------|-------------|----------------|-------------------|-------------|
| `ORD_VALIDATION_ERROR` | `400` | `Field 'currency' must be a valid uppercase ISO-4217 code.` | Invalid format or missing required field | Validate against Section 4.1 schema |
| `ORD_DUPLICATE_EXTERNAL_ID` | `409` | `externalOrderId already exists.` | Duplicate `externalOrderId` with a new `Idempotency-Key` | Fetch existing order or supply unique reference |
| `ORD_IDEMPOTENCY_MISMATCH` | `409` | `Idempotency-Key reused with different payload.` | Same `Idempotency-Key`, changed body | Use a fresh UUID for distinct requests |
| `ORD_RATE_LIMIT_EXCEEDED` | `429` | `Client quota exceeded.` | Too many requests in window | Honor `Retry-After` header |

---

## 7. End-to-End Examples (cURL)

Set your non-production environment variables once before executing the steps below:

```bash
export AUTH_URL="https://auth-sandbox.example.com"
export BASE_URL="https://api-sandbox.example.com/orders"
export ACCESS_TOKEN="<ACCESS_TOKEN>"
```

### Step 1 — Obtain Access Token

```bash
curl -sS -X POST "${AUTH_URL}/oauth/token" \
  -H "Content-Type: application/json" \
  -d '{
    "grantType": "client_credentials",
    "clientId": "<CLIENT_ID>",
    "clientSecret": "<CLIENT_SECRET>",
    "scope": "orders:write orders:read"
  }'
```

### Step 2 — Create Order

```bash
curl -sS -X POST "${BASE_URL}/v1/orders" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}" \
  -H "Idempotency-Key: 11111111-2222-4333-8444-555555555555" \
  -d '{
    "externalOrderId": "EXT-2026-0001",
    "currency": "USD",
    "amount": 149.90,
    "customer": {
      "email": "developer@example.com",
      "phone": "+15550100199"
    }
  }'
```

### Step 3 — Query Order Status

```bash
curl -sS -X GET "${BASE_URL}/v1/orders/ord_01J8Z9K2M3N4P5Q6R7S8T9" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}"
```

---

## 8. Integration Checklist & Go-Live Readiness

* [ ] Obtain Sandbox and UAT credentials (`clientId`, `clientSecret`) via secure vault
* [ ] Confirm outbound IP addresses are allowlisted for UAT
* [ ] Implement token caching and `401` single-retry refresh logic
* [ ] Generate deterministic `Idempotency-Key` per logical order and preserve across retries
* [ ] Verify `4xx` / `429` / `5xx` handling, timeouts, and PII log masking in UAT
* [ ] Complete Sandbox and UAT sign-off before receiving Go-Live target details through the secure onboarding channel

---

## 9. Versioning, Compatibility & Changelog

* **Versioning Policy:** Major breaking changes increment the URL path version (`/v1` to `/v2`). Deprecated versions remain supported for a minimum sunset window announced via `Deprecation` and `Sunset` response headers.
* **Additive Changes:** New optional request fields, new response fields, and new enum values are considered non-breaking.

| Doc Version | Date | API Version | Change Type | Summary |
|-------------|------|-------------|-------------|---------|
| `1.0.0` | `2026-01-15` | `v1` | `Added` | Initial integration guide covering order creation, status polling, and RFC 9457 errors |

---

## 10. Support & Escalation

For credential provisioning, allowlist updates, or incident investigation, contact **API Support** (`api-support@example.com`) and include:

* Target environment (`Sandbox` or `UAT`)
* `traceId` from the response payload and UTC timestamp
* Masked request payload and HTTP status code
