# Contract & JSON Schema Validation (Ajv)

Every generated Postman collection must enforce structural API contracts, not just isolated scalar assertions. Status-code-only tests allow silent payload drift, leaked internal fields, and type regressions.

---

## 1. Ajv Validation Patterns

### Option A: Explicit Ajv Instance (Recommended)

Use `require('ajv')` with `{ allErrors: true, verbose: true }` so every schema violation is surfaced cleanly in CI logs:

```javascript
const body = pm.response.json();
const Ajv = require('ajv');
const ajv = new Ajv({ allErrors: true, verbose: true });
const schema = JSON.parse(pm.collectionVariables.get('schema_order_response'));

pm.test('Response matches strict JSON Schema', function () {
    const valid = ajv.validate(schema, body);
    pm.expect(valid, ajv.errorsText()).to.be.true;
});
```

### Option B: Built-in Chai Matcher

For compact single-endpoint assertions where detailed `verbose` error reporting is unnecessary:

```javascript
const schema = JSON.parse(pm.collectionVariables.get('schema_order_response'));
pm.test('Response matches JSON Schema', function () {
    pm.response.to.have.jsonSchema(schema);
});
```

> **Never use `tv4` or `eval(...)`.** `tv4` is deprecated in Postman Sandbox, and `eval` introduces unsafe dynamic code execution. Store schemas as JSON strings in `collection.variable` and parse them with `JSON.parse(...)`.

---

## 2. Strict Schema Authoring Rules

| Rule | Bad | Good |
|------|-----|------|
| **Reject unexpected fields** | Omit `additionalProperties` | `"additionalProperties": false` on object definitions |
| **Distinguish integer vs float** | `"type": "number"` for IDs/counts | `"type": "integer"` for counts/ports; `"type": "number"` for amounts |
| **Declare nullable fields explicitly** | `"type": "string"` when `null` is valid | `"type": ["string", "null"]` |
| **Enforce non-empty strings/enums** | `"status": { "type": "string" }` | `"status": { "type": "string", "enum": ["CREATED", "COMPLETED"] }` |
| **Required vs optional** | Empty `required` array | List every guaranteed field in `"required": [...]` |

### Reusable Schema Storage

Store reusable response schemas in `collection.variable` using a consistent `schema_<resource>_response` naming prefix (for example, `schema_auth_response`, `schema_order_response`, `schema_error_response`). This avoids duplicating large JSON Schema blocks across dozens of request scripts.

---

## 3. SLA & Error Contract Assertions

### Collection-Level Latency SLA

Attach a collection-level `test` script so every request automatically asserts response latency against a configurable threshold (`maxResponseTimeMs` collection variable):

```javascript
const maxMs = Number(pm.collectionVariables.get('maxResponseTimeMs') || 2000);
pm.test('Response time within SLA (< ' + maxMs + ' ms)', function () {
    pm.expect(pm.response.responseTime).to.be.below(maxMs);
});
```

### Dual Negative Assertions (Code + Message)

Negative test requests must validate **both** the contract schema (`schema_error_response`) **and** the deterministic business error code and message content — never just HTTP `400` or `422`:

```javascript
pm.test('Error code and message identify validation failure', function () {
    pm.expect(body.code).to.eql('VALIDATION_ERROR');
    pm.expect(body.message.toLowerCase()).to.include('quantity');
});
```

---

## 4. Exempt Requests

Requests that return empty bodies (such as `204 No Content` from an idempotent `DELETE` cleanup step) do not parse `pm.response.json()` and therefore validate HTTP status codes (`oneOf([204, 404])`) without an Ajv JSON call. Every request whose `test` script calls `pm.response.json()` must execute Ajv or `to.have.jsonSchema(...)` validation.
