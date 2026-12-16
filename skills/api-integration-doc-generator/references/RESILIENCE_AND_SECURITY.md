# Resilience, Security & Error Catalog Standards

Production integration standards covering authentication lifecycle, safe retries, rate/payload limits, RFC 9457 error catalogs, versioning, and PII hygiene.

---

## 1. Authentication & Token Lifecycle

Document the complete token lifecycle rather than only the happy-path login request:

* **Token Acquisition:** Method, full auth URL, request payload, and exact response token field (e.g., `accessToken` vs `token` in multi-step flows).
* **Token Lifetime & Caching:** Document `expiresIn` (seconds or minutes) and instruct consumers to cache tokens until near expiration rather than authenticating before every request.
* **Refresh & `401` Re-Authentication:** Explain whether to call a refresh endpoint or re-authenticate on `401 Unauthorized`, and warn against infinite retry loops on invalid credentials.
* **Multi-Step & Multi-Tenant Flows:** When a secondary context token or tenant switch is required:
  * Verify the exact HTTP method (`GET` vs `PUT` vs `POST`) from the security controller.
  * State explicitly whether switching context mutates server state or returns a new token that must replace the previous Bearer token.

---

## 2. Idempotency & Safe Retries

Network timeouts leave consumers unsure whether a request succeeded on the server. Document idempotency explicitly for every mutating endpoint:

| Endpoint Behavior | Required Documentation |
|-------------------|------------------------|
| **Naturally Idempotent** (`GET`, `PUT`, `DELETE`) | State that repeating identical requests is safe within retry rules |
| **Header-Based Idempotency** (`Idempotency-Key: <UUID>`) | Specify header name, key format, cache TTL window (e.g., 24h), replay response behavior, and concurrent in-flight response (`409 Conflict`) |
| **Domain-Key Deduplication** (e.g., `externalRequestId` / `clientReferenceId`) | Specify uniqueness constraint, duplicate error code (e.g., `409` or business duplicate code), and warn consumers **not** to generate a new ID on network retry |
| **Non-Idempotent `POST`** | Warn consumers explicitly not to blind-retry on read timeout without first checking status or reconciling |

---

## 3. Timeouts, Backoff & Async Polling

Give concrete client configuration defaults instead of leaving consumers to guess:

* **Recommended Client Timeouts:** Provide baseline connect timeout (e.g., `5s`) and read/request timeout (e.g., `15s`–`30s`, higher for document uploads).
* **Retryable Failures:** Limit automatic retries to transient errors (`429 Too Many Requests`, `502`, `503`, `504`, and connection timeouts). Never auto-retry `400`, `401`, `403`, `404`, or `422` validation errors.
* **Backoff Strategy:** Recommend exponential backoff with jitter (e.g., initial `1s`, multiplier `2x`, max `3` attempts) and honoring `Retry-After` headers when present.
* **Async (`202 Accepted`) Workflows:**
  * Clarify that `202` means **accepted into processing queue**, not delivered or completed.
  * Document the status polling endpoint, recommended polling interval (e.g., initial delay `2s`, exponential backoff up to `30s`, max polling window), or webhook callback verification (HMAC signature) if supported.
  * Define terminal states clearly so consumers know when to stop polling.

---

## 4. Rate Limiting & Payload Boundaries

* **Rate Limits:** Document request quotas per tier/client if known, and explain standard response headers (`RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`, `Retry-After` on `429`).
* **Payload & File Upload Limits:** Whenever an endpoint accepts files or Base64 attachments, verify and state:
  * Maximum single file size (e.g., `5 MB`) and maximum total request body size (`413 Payload Too Large`)
  * Maximum number of items in attachment arrays
  * Allowed MIME types / extensions (`415 Unsupported Media Type` or `400` validation)
  * Exact encoding rule: raw Base64 string vs `data:<mime>;base64,` URI prefix

---

## 5. Error Catalog & Observability Standards

Every integration guide must include:

1. **Standard Error Envelope:** Show the exact JSON error payload returned by the API (prefer **RFC 9457** `application/problem+json` for new APIs, or the service's verified custom envelope).
2. **HTTP Status Matrix:** Cover all applicable statuses (`400`, `401`, `403`, `404`, `409`, `413`, `415`, `422`, `429`, `500`, `502`/`503`/`504`) with meaning and retryability (`Yes`/`No`).
3. **Domain Error Code Catalog:** Table with `Error Code`, `HTTP Status`, `Sample Message`, `Trigger Condition`, and **Consumer Action / Remediation**.
4. **Traceability:** Instruct consumers to capture and include `traceId` (or `X-Request-Id`) and UTC timestamp in all support requests. Never expose raw `stackTrace` details in consumer examples.

---

## 6. Versioning, Compatibility & Changelog

* **Versioning Strategy:** State how versions are routed (URL path `/v1/...` or header) and the deprecation/sunset notice policy (`Deprecation` and `Sunset` headers).
* **Forward Compatibility (Tolerant Reader):** Instruct consumers to ignore unrecognized JSON fields in responses and treat new enum values gracefully so additive changes do not break client deserializers.
* **Changelog Table:** Maintain a structured table (`Doc Version`, `Date`, `API Version`, `Change Type` [`Added`/`Changed`/`Deprecated`/`Fixed`], `Summary`).

---

## 7. Secret & PII Hygiene (Strict Gate)

* **Zero Real Credentials:** Never commit real JWTs, API keys, client secrets, passwords, or internal hostnames. Use placeholders (`<ACCESS_TOKEN>`, `$ACCESS_TOKEN`, `<CLIENT_SECRET>`).
* **No Production Environment Details by Default:** Never include production URLs, production auth hosts, production credentials, certificates, or internal IP/VPN details in generated guides; deliver them out-of-band via a secure Go-Live onboarding channel (if a public API requires a production URL as an exception, authors add it manually).
* **Reserved Synthetic Data Only:**
  * Domains & Emails: RFC 2606 (`example.com`, `api-sandbox.example.com`, `developer@example.com`)
  * IP Addresses: RFC 5737 (`192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24`)
  * Identifiers & Phones: Clearly synthetic values (e.g., `+15550100199`, `CUST-000123`, `ORD-2026-000042`)
* **PII Log Masking Note:** Include an operational reminder for consumers to mask national IDs, phone numbers, emails, IBANs, and tokens before writing request/response payloads to application logs.
