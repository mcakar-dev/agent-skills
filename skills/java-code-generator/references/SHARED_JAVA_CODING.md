<!-- AUTO-GENERATED FROM shared/java-coding-standards.md — DO NOT EDIT DIRECTLY. Run ./scripts/sync-shared.sh to update. -->

# Shared Java Coding & Architecture Standards

Canonical coding, SOLID, Clean Architecture, and Spring Boot standards shared across Java code generation and code review skills.

---

## 1. Tech Stack & Conventions

| Component | Standard |
|-----------|----------|
| Language | Java 17+ (use `record`, `List.copyOf()`, `.toList()`, `Optional.orElseThrow()`) |
| Framework | Spring Boot 3+ (`jakarta.*` packages, never legacy `javax.*`) |
| Architecture | Clean Architecture (strict layer boundaries) |
| Mapping | MapStruct (`@Mapper(componentModel = "spring")`) |
| Utilities | Lombok (`@RequiredArgsConstructor`, `@Getter`, `@Builder`), Apache Commons `StringUtils` |

---

## 2. SOLID & Clean Architecture (DIP vs. YAGNI Boundary)

| Principle | Rule |
|-----------|------|
| **SRP** | One reason to change. Break down classes > 500 lines. Keep methods ≤ 20 lines and cyclomatic complexity ≤ 10. |
| **OCP** | Extend behavior via interfaces/polymorphism rather than `switch` or `if/else` type chains. |
| **LSP** | Subtypes must be fully substitutable. Never throw `UnsupportedOperationException` or narrow parent preconditions in overrides. |
| **ISP** | Keep interfaces focused; avoid fat interfaces forcing empty/unused method implementations. |
| **DIP** | Depend on abstractions at **architectural boundaries** (Service API contracts, outbound ports/clients, polymorphic strategies). |
| **YAGNI** | Do **not** introduce single-implementation interfaces, wrapper layers, or speculative flags for **internal non-boundary helpers** (e.g., `OnlyPaymentStrategyImpl`, `UserValidatorFactoryProvider`). |

> **Architectural Clarification (DIP vs. YAGNI):** Clean Architecture boundary ports (such as `*Service` interfaces separating Controllers from `*ServiceImpl`, or outbound gateway/repository ports) are intentional architectural boundaries and are **not** YAGNI violations. Single-implementation interfaces inside a module that cross no architectural boundary and have no second variant are speculative generality (`[MAJOR]`).

---

## 3. OOP & Design Discipline

- **Composition over Inheritance:** Favor injected collaborators/strategies over subclassing. Avoid inheritance chains deeper than 1 level.
- **Encapsulation:** Never leak mutable internal collections (`return List.copyOf(items);` instead of `return items;`).
- **Law of Demeter (Tell, Don't Ask):** Avoid deep navigation chains like `order.getCustomer().getAddress().getCity()`. Expose `order.getBillingCity()`.
- **Feature Envy:** Move calculations/logic that operate mostly on another object's state onto the class that owns the data.
- **Primitive Obsession:** Group 3+ related primitives representing a domain concept (e.g., email/subject/body or currency/amount) into a cohesive Value Object or `record`.
- **GoF Pattern Justification:** Apply Strategy, Factory, Builder, etc. only when they demonstrably reduce cyclomatic complexity or decouple real variants.

---

## 4. Spring Boot & JPA Rules

### Dependency Injection
- **Constructor Injection ONLY:** Use `@RequiredArgsConstructor` with `private final` fields.
- `@Autowired` on fields is strictly forbidden (`[CRITICAL]`).

### Layer Isolation & Controllers
- Controllers MUST stay thin: HTTP mapping, `@Valid` request validation, delegating to `*Service`, and returning explicit `ResponseEntity` status codes (`201 Created`, `200 OK`, `204 No Content`).
- **Entities MUST NOT leak to Controllers:** Use immutable Java `record` DTOs (`*Request`, `*Response`) at API boundaries.

### JPA & Repositories
- Never override `JpaRepository.findById(ID)` with a custom `@Query` returning a raw nullable entity; rely on the built-in `Optional<T> findById(ID)` and handle absence with `.orElseThrow(...)`.
- Avoid blanket `@Setter` and `@AllArgsConstructor` on JPA entities when it exposes `id` mutation or promotes anemic domain models; expose explicit domain methods instead.
- Prevent N+1 queries with `@EntityGraph` or `JOIN FETCH` for collection associations accessed in loops.
- Place `@Transactional` on **Service** methods only (never on Controllers or Repositories), and mark read-only queries with `@Transactional(readOnly = true)`.

---

## 5. Code Quality & Error Handling

| Rule | Bad | Good |
|------|-----|------|
| No Magic Literals | `if (status.equals("ACTIVE"))` | `if (STATUS_ACTIVE.equals(status))` |
| Empty Strings | `""` | `StringUtils.EMPTY` |
| Blank Checks | `str == null \|\| str.trim().isEmpty()` | `StringUtils.isBlank(str)` |
| No Inline Comments | `// Check active status` | Extract well-named method `isUserActive(user)` |
| Stream Materialization | `.collect(Collectors.toList())` | `.toList()` (Java 17+) |

### Static Import Policy (Consistency-First)
- **New files (default):** Avoid static imports in production code (`StringUtils.isBlank(...)`, `Objects.requireNonNull(...)`, `HttpStatus.CREATED`) so method origins remain explicit during code review.
- **Existing files (adapt to convention):** When modifying an existing class or module that already uses explicit (non-wildcard) static imports, stay consistent with that file's established convention rather than mixing styles or introducing noisy import diffs.
- **Always forbidden:** Wildcard static imports (`import static ...*`, Sonar `java:S2208`) and mixing qualified and static-imported calls for the same utility inside a single file.

### Exception Handling
- **Never** catch generic `Exception`, `Throwable`, or `Error`.
- **Never** leave a `catch` block empty; log context via SLF4J (`log.error("...", e.getMessage(), e)`) and throw a specific domain exception.
- Avoid using exceptions for normal control flow.

---

## 6. Review Priority & Severity Matrix

| Priority | Category | Typical Severities |
|----------|----------|--------------------|
| **P1** | Security (SQLi, XSS, secrets, thread-safety) | `[CRITICAL]` |
| **P2** | Architecture & SOLID (field `@Autowired`, entity leak, circular deps, empty catch, DIP/SRP) | `[CRITICAL]` / `[MAJOR]` |
| **P3** | Performance (N+1 queries, unnecessary allocations, unindexed lookups, Big O) | `[MAJOR]` |
| **P4** | Clean Code (magic literals, `StringUtils`, static import style consistency, naming, missing `final`) | `[MAJOR]` / `[MINOR]` |
