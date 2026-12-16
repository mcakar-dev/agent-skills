# Contract Verification & DX Standards

Standards for extracting verified API contracts from specifications or source code and structuring consumer-facing documentation for fast onboarding.

---

## 1. Code-First / Spec-First Verification Matrix

Never invent endpoint paths, HTTP methods, field names, enum values, or error codes. Verify each item from authoritative sources before writing:

| Contract Element | Authoritative Sources to Inspect | Required Verification Details |
|------------------|----------------------------------|-------------------------------|
| **HTTP Method & Path** | OpenAPI/Swagger spec, Controller/Router annotations, Gateway routes | Exact verb (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`), path prefix, API version segment |
| **Headers** | Security filter, Controller `@RequestHeader`, Gateway config | `Authorization`, `Content-Type`, `Idempotency-Key`, custom tenant/correlation headers |
| **Path & Query Params** | OpenAPI parameters, Controller `@PathVariable` / `@RequestParam` | Type, required vs optional, default value, min/max bounds, allowed enum values, zero-based vs one-based pagination |
| **Request & Response DTOs** | Schema definitions, Request/Response DTO classes, Jackson/Serde annotations | Exact JSON property name (`@JsonProperty`), `integer` vs `number`, nullable vs omitted, nested object/array structures |
| **Validation & Business Rules** | Bean Validation annotations, custom validators, domain services | Regex patterns, length bounds, date/time format and timezone, conditional requirements, tri-state boolean semantics (`true` / `false` / `null`) |
| **Execution Semantics** | Controller return status, async queue/worker producers | Sync (`200 OK`, `201 Created`) vs Async (`202 Accepted` queued, not yet delivered) vs Partial Success (`200 OK` with warning array) |
| **Error Envelopes & Codes** | Global exception handler, error enum/catalog, i18n message bundles | Exact HTTP status mapping, machine-readable error code, error type (`BUSINESS` vs `SYSTEM`), real message format |
| **Multi-Step & Tenant Context** | Security/auth controller, token claim builders | Exact token exchange endpoint, HTTP verb, whether context switch issues a new token, required claims |

### Handling Ambiguities & Drift

* If code and an existing spec disagree, **source code wins** (unless the spec is explicitly designated as the upcoming target contract); document the discrepancy and confirm with the user.
* If a detail cannot be verified from code, specs, or configuration (e.g., sandbox allowlist policy, exact rate limit quota, payload limits), mark it explicitly as `[VERIFY]` (or `[DOĞRULANMALI]` in Turkish) and list it for user confirmation before final delivery.

---

## 2. Consumer Boundary Rules (Zero Internal Leakage)

An integration guide serves **external or cross-team API consumers**, not internal maintainers. Strip internal implementation details:

| Forbidden in Consumer Guides | Use Instead |
|------------------------------|-------------|
| Internal Java/TypeScript class, DTO, or enum names (e.g., `OrderSearchCriteriaDto`, `PageableQueryDto`) | Public contract labels (e.g., "Search Request Body", "Pagination Query Parameters") |
| Internal database table/column names, index names, or SQL hints | Functional constraints (e.g., "Maximum 31-day window when no customer identifier is provided") |
| Internal message broker topics, queue names, or microservice hostnames | Public gateway Base URL and asynchronous processing semantics |
| Internal exception class names or raw stack trace examples | Public error envelope (`status`, `code`, `message`, `traceId`) and consumer remediation |
| Internal feature flags, secret paths, or employee/org-specific contacts | Generic support channel placeholder (`api-support@example.com`) or user-provided team alias |
| Production URLs, production credentials, certificates, or internal network topology (by default) | Non-production (Sandbox / UAT) URLs + note that production access is delivered via a secure Go-Live channel (manual addition only if an explicit public-API exception applies) |

---

## 3. Developer Experience (DX) & Lean Structure

Keep guides concise, scan-friendly, and free of redundant boilerplate:

1. **Concise Overview & Endpoint Summary Table:** State sync vs async behavior upfront and include a compact `Method | Path | Mode | Description` table in Section 1. This gives fast orientation without broken manual Markdown TOC anchors in Confluence/Pandoc or duplicate quickstart sections.
2. **Non-Production Environment Matrix First:** Separate Auth Host and API Service Base URLs across Sandbox and Test/UAT only. Never auto-include Production URLs in generated guides.
3. **Single Source of Truth `cURL` Section:** Provide one clean, self-contained end-to-end `cURL` walkthrough using shell variables (`$AUTH_URL`, `$BASE_URL`, `$ACCESS_TOKEN`) instead of repeating quickstart snippets.
4. **Valid vs Invalid Example Tables:** For non-trivial fields (phone numbers, dates, tax/identity numbers, enums), show concrete valid and invalid values with explanations.
5. **Strict JSON Realism:** Every JSON block must parse with `JSON.parse`. Never use `...`, comments, or trailing commas inside JSON blocks. Replace dummy placeholders like `"string"` with realistic synthetic values.
6. **Table & URL Confluence Safety:** Document array item fields in dedicated sub-tables (never `items[].field` in table cells), place bracketed regexes in fenced `text` blocks below tables, and never wrap `http(s)://` URLs in inline backticks (see [TRANSLATION_AND_FORMATTING.md](TRANSLATION_AND_FORMATTING.md)).

---

## 4. OpenAPI 3.1 & Postman Alignment

When an OpenAPI 3.x specification or Postman collection exists in the workspace:

* Cross-check every documented field type (`integer` vs `number`, `string($date-time)` vs custom `yyyy-MM-dd HH:mm:ss`) against the OpenAPI schema or Ajv schemas in `<workspace_root>/ai/<ISSUE_KEY|local>/postman/`.
* Ensure auth flows, environment variable names, and error code assertions match between the integration guide and the Postman collection.
* Link the OpenAPI spec path and Postman collection path in the guide's Metadata header when available.
