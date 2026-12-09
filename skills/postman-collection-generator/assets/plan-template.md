# <Collection / Service> Postman Test Plan

> **Issue / Slug:** `<ISSUE_KEY|slug>`  
> **Output Directory:** `<output_dir>`  
> **Collection Schema:** Postman Collection v2.1 (`https://schema.getpostman.com/json/collection/v2.1.0/collection.json`)

---

## 1. Architecture & Target Services

| Service | Base Variable | Purpose | Auth Flow |
|---------|---------------|---------|-----------|
| `<service-a>` | `{{baseUrl}}` | `<Primary API operations>` | Bearer `{{accessToken}}` |
| `<auth-service>` | `{{authUrl}}` | `<Token issuance / refresh>` | Explicit `noauth` on login |

---

## 2. Code-First Contract Findings

Document verified facts from OpenAPI specs, DTOs, controllers, or validators before generating requests:

- **Request / Response DTO rules:** `<required fields, enum values, numeric/string types>`
- **Date & Format constraints:** `<e.g., ISO-8601 UTC vs custom pattern>`
- **Error Contract:** `<status codes, error.code, error.message structure>`
- **Unverified / First-Run Checks:** `<items marked for confirmation on first live execution>`

---

## 3. Variable & Environment Contract

### Environment Template (`*.postman_environment.template.json`)
| Key | Type | Required | Source / Notes |
|-----|------|----------|----------------|
| `apiHost` | `default` | Yes | Base gateway URL (no trailing slash) |
| `apiUsername` | `default` | Yes | Test account username |
| `apiPassword` | `secret` | Yes | Empty in template or `{{vault:...}}` |

### Collection Variables
| Key | Scope / Purpose | Lifecycle |
|-----|-----------------|-----------|
| `runId` | Per-run correlation ID | Set in `00 Setup`, read across scenarios |
| `accessToken` | Runtime bearer token | Set in `00 Setup` / refresh, `unset` in `99 Teardown` |
| `schema_*` | Strict JSON Schema strings (`additionalProperties: false`) | Static contract definitions |

---

## 4. Folder & Scenario Matrix

| Folder | Request ID | Method & Path | Expected Status & Error Code | Schema Contract |
|--------|------------|---------------|------------------------------|-----------------|
| `00 Setup` | `SETUP-01` | `POST {{authUrl}}/api/v1/auth/login` | `200` | `schema_auth_response` |
| `01 Core Flows` | `ORD-01` | `POST {{baseUrl}}/api/v1/orders` | `201` (`CREATED`) | `schema_order_response` |
| `01 Core Flows` | `ORD-02` | `POST {{baseUrl}}/api/v1/orders` | `400` (`VALIDATION_ERROR`) | `schema_error_response` |
| `99 Teardown` | `CLEAN-01` | `DELETE {{baseUrl}}/api/v1/orders/{{createdOrderId}}` | `204` or `404` | — |

---

## 5. Automated vs. Manual Scope

- **Automated:** All scenarios in Section 4, verified statically via `validate-collection.sh` and executable via Newman / Postman CLI.
- **Manual Verification (if applicable):** `<e.g., third-party webhook delivery, audit DB rows, rate-limit chaos>` — never create empty placeholder folders in the collection for manual checks.

---

## 6. First-Run & CI Verification Checklist

- [ ] `validate-collection.sh` exits `0` with `--env` template
- [ ] Smoke folder (`00 Setup` + smoke tests) passes against target environment
- [ ] Full collection run completes and `99 Teardown` leaves zero test data behind
