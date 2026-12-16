<!-- AUTO-GENERATED FROM shared/turkish-technical-terms.md — DO NOT EDIT DIRECTLY. Run ./scripts/sync-shared.sh to update. -->

# Shared Turkish Technical Terms & Grammar Standards

Canonical protected technical terminology and Turkish grammar rules shared across translation and bilingual documentation skills.

---

## 1. Core Rule

Translate headings, prose, and descriptions into natural Turkish (`siz` formal register, SOV sentence order), while **preserving globally recognized technical terms in English**.

- **Unrecognized terms:** When a technical term is not explicitly listed below but is a globally recognized software engineering term, acronym, or product name (e.g., `Kafka`, `Redis`, `Idempotency`, `OpenAPI`), keep it in English by default and summarize preserved terms rather than blocking workflow.
- **Mid-sentence casing:** Acronyms (`API`, `JWT`, `REST`, `CI/CD`, `TDD`) and multi-word named patterns (`Strategy Pattern`, `Circuit Breaker`, `Feature Flag`) keep standard capitalization; common standalone loanwords (`deploy`, `commit`, `timeout`, `endpoint`, `cache`) may be lowercase mid-sentence or capitalized at sentence start/in headers while remaining consistent within a document.

---

## 2. Suffix Harmony & Apostrophe Rules

Always separate Turkish suffixes from English technical terms with an apostrophe (`'`), applying vowel and consonant harmony based on the **English pronunciation** of the final syllable:

| Term | Final Syllable Sound | Correct Suffix Forms | Incorrect |
|------|----------------------|----------------------|-----------|
| `Cache` | front (`/kæʃ/`) | `Cache'ten`, `Cache'te`, `Cache'i` | `Cacheten`, `Cache'tan` |
| `Endpoint` | front (`/pɔɪnt/`) | `Endpoint'ten`, `Endpoint'te`, `Endpoint'e`, `Endpoint'in`, `Endpoint'ler` | `Endpointe`, `Endpoint'tan` |
| `Commit` | front (`/mɪt/`) | `Commit'ten`, `Commit'te`, `Commit'i`, `Commit'ler` | `Commit'tan` |
| `Branch` | front (`/bræntʃ/`) | `Branch'ten`, `Branch'e`, `Branch'ler` | `Branche`, `Branch'tan` |
| `Deploy` | back (`/plɔɪ/`) | `Deploy'dan`, `Deploy'da`, `Deploy'u` | `Deploydan`, `Deploy'den` |
| `Pipeline` | back (`/laɪn/`) | `Pipeline'dan`, `Pipeline'da`, `Pipeline'lar` | `Pipelineda`, `Pipeline'ler` |
| `Cluster` | back (`/stər/`) | `Cluster'a`, `Cluster'dan`, `Cluster'lar` | `Clustera` |
| `Container` | back (`/nər/`) | `Container'a`, `Container'dan`, `Container'lar` | `Containerlar` |

### Verb Formation
Use auxiliary verbs `etmek` / `yapmak` / `almak`:
- `deploy etmek`, `commit etmek`, `push etmek`, `debug etmek`, `refactor etmek`, `retry etmek`, `rollback yapmak`, `build almak`.

---

## 3. Protected Technical Terms Dictionary (Keep in English)

### DevOps & CI/CD
`Deploy`, `Pipeline`, `Commit`, `Push`, `Pull`, `Merge Request`, `Pull Request`, `Rollback`, `Rollout`, `Release`, `Hotfix`, `Bugfix`, `CI/CD`, `Build`, `Artifact`

### Architecture & Design
`Microservice`, `Monolith`, `API Gateway`, `Service Mesh`, `Event-Driven`, `Design Pattern`, `Strategy Pattern`, `Factory Pattern`, `Builder Pattern`, `Singleton`, `Observer Pattern`, `Saga Pattern`, `Circuit Breaker`, `Load Balancer`, `Proxy`, `Middleware`, `Wrapper`, `Idempotency`

### Data & Database
`Cache`, `Database`, `Schema`, `Index`, `Query`, `CRUD`, `ORM`, `Migration`, `Transaction`, `Batch`, `Flyway`, `Liquibase`

### Network & API
`Endpoint`, `Timeout`, `Retry`, `Exponential Backoff`, `Request`, `Response`, `Payload`, `Webhook`, `REST`, `SOAP`, `GraphQL`, `Callback`, `Swagger`, `OpenAPI`, `Base URL`, `Header`, `Query Parameter`, `Path Parameter`, `Status Code`, `JSON`, `cURL`, `Pagination`, `Changelog`, `Deprecation`, `Sandbox`

### Testing & Observability
`Unit Test`, `Integration Test`, `Mock`, `Stub`, `Coverage`, `TDD`, `BDD`, `Assertion`, `Fixture`, `Edge Case`, `Trace ID`, `Dashboard`, `Alert`, `Log`, `Stack Trace`

### Security
`Token`, `OAuth`, `JWT`, `SSL/TLS`, `Firewall`, `Authentication`, `Authorization`, `Rate Limiting`, `PII`, `Vault`, `Bearer Token`, `Whitelist`, `API Key`

### Cloud & Infrastructure
`Container`, `Kubernetes`, `Docker`, `Cluster`, `Pod`, `Node`, `Namespace`, `Ingress`, `Helm`

### Agile & General Development
`Sprint`, `Backlog`, `Feature Flag`, `Scrum`, `Kanban`, `Stand-up`, `Retrospective`, `Story Point`, `Epic`, `User Story`, `Refactor`, `Debug`, `Thread`, `Async`, `Sync`, `Boilerplate`, `Dependency`, `Repository`, `Branch`, `Tag`, `Framework`, `Library`, `SDK`, `IDE`

---

## 4. Standard Terms to Translate

| English | Turkish |
|---------|---------|
| Production | Canlı ortam |
| Non-Production | Canlı dışı ortam |
| Business Requirements | İş Gereksinimleri |
| Technical Implementation | Teknik Implementasyon |
| Problem Statement | Problem Tanımı |
| Proposed Solution | Önerilen Çözüm |
| Definition of Done | Tamamlanma Tanımı |
| Risks & Mitigation Strategies | Riskler & Azaltma Stratejileri |
| Test Scenarios | Test Senaryoları |
| Acceptance Criteria | Kabul Kriterleri |
| Integration Guide | Entegrasyon Kılavuzu |
| Error Catalog | Hata Kataloğu |
| Environments | Ortamlar |
