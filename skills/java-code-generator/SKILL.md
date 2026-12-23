---
name: java-code-generator
description: Generates production-ready Java code following TDD and Clean Architecture principles. Use when the user requests feature implementation, code generation, or mentions TDD workflow for Spring Boot projects.
compatibility: Requires Java 17+, Maven or Gradle, Lombok, MapStruct (componentModel=spring), JUnit 5, AssertJ, Mockito
---

# Java Code Generation

## When to use this skill

Activate when the user wants to:
- Implement a new feature following TDD methodology
- Generate Java code from a Technical Design Document
- Create REST API endpoints with Service/Repository layers
- Scaffold Clean Architecture components (Controller, Service, Repository, DTOs)

## Workflow

Copy this checklist and track progress:
```
Code Generation Progress:
- [ ] Phase 0: Input & Context
- [ ] Phase 1: Blueprint & Plan
- [ ] Phase 2: TDD Cycle (Red → Green → Refactor)
- [ ] Phase 3: Integration & Wiring
- [ ] Phase 4: Verification Loop
- [ ] Phase 5: Self-Review
- [ ] Phase 6: Handoff
```

---

## Phase 0: Input & Context

> **`<workspace_root>`**: Active IDE workspace root folder if available; otherwise the active git repository root (`git rev-parse --show-toplevel`).

### Gather requirements

1. **Check for Issue Key (optional):**
   > "Which Jira/GitHub Issue Key are we implementing? (optional — skip if not tracked by an issue)"

2. **Check for Technical Design Document (if Issue Key provided):**
   Inspect only `<workspace_root>/ai/<ISSUE_KEY>/document/` for `doc_<ISSUE_KEY>_*.md` (do **not** scan other issues).

3. **Decision tree:**
   - **IF Issue Key provided and a matching document exists** (e.g., `doc_<ISSUE_KEY>_ENG.md` or `doc_<ISSUE_KEY>_TR.md`): Read that file for requirements.
   - **ELSE:** Analyze the user prompt directly for requirements.

> [!CAUTION]
> **IF requirements are UNCLEAR → STOP. Ask clarifying questions. Do NOT assume or guess. Do NOT proceed until all ambiguities are resolved.**

### Analyze existing codebase

Read existing project instruction/profile files first (`AGENTS.md`, `.github/copilot-instructions.md`, or user-referenced `*.instructions.md`). Only if those files do not cover the needed conventions, inspect **1** representative file per layer:

```bash
find <workspace_root> -path "*/src/main/*" -name "*Controller.java" | head -1
find <workspace_root> -path "*/src/main/*" -name "*Service.java" | head -1
find <workspace_root> -path "*/src/main/*" -name "*Repository.java" | head -1
```

Analyze only what is not already documented:
- Package structure conventions
- Naming patterns
- Existing validation approach (Jakarta vs Javax)
- Exception handling patterns
- DTO/Entity patterns
- Mapper approach (MapStruct, manual, ModelMapper)

> [!IMPORTANT]
> * **Adapt to existing project patterns.** Do not introduce new conventions unless explicitly requested (including existing explicit static import conventions).
> * **Apply Clean Architecture and SOLID principles** — follow [references/SHARED_JAVA_CODING.md](references/SHARED_JAVA_CODING.md) and [references/SHARED_JAVA_TESTING.md](references/SHARED_JAVA_TESTING.md) as baseline standards; load heavier detailed references (`CODING_RULES.md`, `CHECKLIST.md`) on demand rather than bulk-preloading all references.

---

## Phase 1: Blueprint & Plan

### Architectural analysis

Identify required components:

| Layer | Component | Purpose |
|-------|-----------|---------|
| Controller | `*Controller.java` | REST endpoints, request validation |
| Service | `*Service.java` (Interface) | Business logic abstraction |
| Service | `*ServiceImpl.java` | Business logic implementation |
| Repository | `*Repository.java` | Data access layer |
| DTO | `*Request.java`, `*Response.java` | API contracts (Records) |
| Entity | `*Entity.java` | Database model |
| Mapper | `*Mapper.java` | Entity ↔ DTO conversion |
| Exception | `*NotFoundException.java` | Custom domain exceptions |

### Layer isolation check

> [!CAUTION]
> **Entities MUST NOT leak to Controller layer.** DTOs are mandatory for API boundaries.

### Design pattern & DIP vs. YAGNI justification

> [!IMPORTANT]
> * **Boundary DIP:** Interfaces at architectural boundaries (`*Service`, outbound ports, polymorphic strategies) are intentional Clean Architecture contracts and are **not** YAGNI violations.
> * **No Speculative Generality:** Do **not** introduce single-implementation interfaces or wrapper/factory layers for internal non-boundary helpers, nor apply GoF patterns unless they demonstrably reduce cyclomatic complexity or decouple real variants.

### Method signature review

Before finalizing method signatures and DTO shapes, check against Feature Envy and Primitive Obsession (consult [references/CODING_RULES.md](references/CODING_RULES.md) on demand when introducing multi-parameter methods or new DTOs). Avoid multi-primitive parameter lists (e.g., `sendEmail(String, String, String)`) and methods operating mostly on another class's data. If the **java-code-reviewer** skill is also installed, its `references/PATTERNS.md` has additional examples.

### Propose file structure

Before proceeding, output:
```
I plan to create:
1. `UserRequest.java` (Record with validation)
2. `UserResponse.java` (Record)
3. `UserService.java` (Interface)
4. `UserServiceImpl.java`
5. `UserRepository.java`
6. `UserMapper.java`
7. `UserController.java`

Proceed?
```

**Wait for user confirmation before Phase 2.**

---

## Phase 2: TDD Cycle

> [!IMPORTANT]
> **Do NOT generate implementation until tests are defined.**

### Step A: Skeleton Creation

Create contracts without implementation:

**DTOs (Use Java Records):**
```java
public record CreateUserRequest(
    @NotBlank String name,
    @Email String email
) {}

public record UserResponse(
    Long id,
    String name,
    String email
) {}
```

**Service Interface:**
```java
public interface UserService {
    UserResponse createUser(CreateUserRequest request);
}
```

**Controller (501 Placeholder):**
```java
@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {
    private final UserService userService;
    
    @PostMapping
    public ResponseEntity<UserResponse> createUser(@Valid @RequestBody CreateUserRequest request) {
        throw new UnsupportedOperationException("Not implemented");
    }
}
```

**MapStruct Mapper:**
```java
@Mapper(componentModel = "spring")
public interface UserMapper {
    User toEntity(CreateUserRequest request);
    UserResponse toResponse(User entity);
}
```

### Step B: Red Phase (Write Failing Tests)

Consult [references/CHECKLIST.md](references/CHECKLIST.md) on demand if detailed mocking/assertion/immutability rules are needed. If the **java-unit-test-writer** skill is also installed, it can be invoked afterward for broader delta-coverage test generation on existing/staged code.

**Test structure:**
```java
@ExtendWith(MockitoExtension.class)
class UserServiceImplTest {
    
    private static final Long USER_ID = 1L;
    private static final String USER_NAME = "John Doe";
    private static final String USER_EMAIL = "john@example.com";
    
    @Mock
    private UserRepository userRepository;
    
    @Mock
    private UserMapper userMapper;
    
    @InjectMocks
    private UserServiceImpl userService;
    
    @Test
    void givenValidRequest_whenCreateUser_thenReturnsResponse() {
        // Arrange - independent instances for the stub return value and the assertion expectation
        CreateUserRequest request = new CreateUserRequest(USER_NAME, USER_EMAIL);
        User entity = User.builder().id(USER_ID).name(USER_NAME).email(USER_EMAIL).build();
        UserResponse mockResponse = new UserResponse(USER_ID, USER_NAME, USER_EMAIL);
        UserResponse expectedResponse = new UserResponse(USER_ID, USER_NAME, USER_EMAIL);
        
        Mockito.doReturn(entity).when(userMapper).toEntity(Mockito.any(CreateUserRequest.class));
        Mockito.doReturn(entity).when(userRepository).save(Mockito.any(User.class));
        Mockito.doReturn(mockResponse).when(userMapper).toResponse(Mockito.any(User.class));
        
        // Act
        UserResponse result = userService.createUser(request);
        
        // Assert
        Assertions.assertThat(result).usingRecursiveComparison().isEqualTo(expectedResponse);
        
        Mockito.verify(userRepository).save(Mockito.any(User.class));
    }
    
    @Test
    void givenNullRequest_whenCreateUser_thenThrowsExceptionAndSkipsPersistence() {
        // Act & Assert
        Assertions.assertThatThrownBy(() -> userService.createUser(null))
            .isInstanceOf(IllegalArgumentException.class);
        
        Mockito.verifyNoInteractions(userRepository, userMapper);
    }
}
```

**Run tests - they MUST fail:**
```bash
mvn -B --no-transfer-progress test -Dtest="*Test"   # Maven
./gradlew --console=plain test --tests "*Test"      # Gradle
```

### Step C: Green Phase (Implementation)

Write minimal code to pass tests:

**Entity with JPA annotations (avoid blanket `@Setter` exposing `id` mutation):**
```java
@Entity
@Table(name = "users")
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String email;
}
```

**Service Implementation (guards null input to satisfy Red Phase):**
```java
@Service
@RequiredArgsConstructor
@Slf4j
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final UserMapper userMapper;

    @Override
    @Transactional
    public UserResponse createUser(CreateUserRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("CreateUserRequest must not be null");
        }
        User entity = userMapper.toEntity(request);
        User saved = userRepository.save(entity);
        return userMapper.toResponse(saved);
    }
}
```

**Custom Exception:**
```java
public class UserNotFoundException extends RuntimeException {
    
    private static final String MESSAGE_TEMPLATE = "User not found with id: %s";
    
    public UserNotFoundException(Long id) {
        super(String.format(MESSAGE_TEMPLATE, id));
    }
}
```

### Step D: Refactor

Apply code review protocols (consult [references/CODING_RULES.md](references/CODING_RULES.md) on demand if edge-case refactor rules are needed).

| Check | Action |
|-------|--------|
| Magic strings | Extract to `private static final` constants |
| Method > 20 lines | Extract private methods |
| Duplicate logic | Extract to utility class |
| Missing logging | Add SLF4J error logging |
| Empty strings | Use `StringUtils.EMPTY` |
| Blank checks | Use `StringUtils.isBlank()` |

---

## Phase 3: Integration & Wiring

### Repository layer

```java
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
}
```

**Performance check:**
- Custom queries MUST use proper indexes
- Avoid N+1 query patterns

### Controller wiring

Connect Controller to Service:
```java
@PostMapping
public ResponseEntity<UserResponse> createUser(@Valid @RequestBody CreateUserRequest request) {
    UserResponse response = userService.createUser(request);
    return ResponseEntity.status(HttpStatus.CREATED).body(response);
}
```

**HTTP Status codes:**

| Action | Status |
|--------|--------|
| Create | 201 Created |
| Read | 200 OK |
| Update | 200 OK |
| Delete | 204 No Content |
| Not Found | 404 Not Found |
| Validation Error | 400 Bad Request |

---

## Phase 4: Verification Loop

**MAX_RETRIES = 3**

### Step 1: Build, test, and coverage verification

```bash
# Maven (append -pl <module> for multi-module builds)
mvn -B --no-transfer-progress clean verify

# Gradle
./gradlew --console=plain check jacocoTestReport
```

**Decision tree:**

| Condition | Action |
|-----------|--------|
| Build fails | Fix compilation errors |
| Tests fail | Debug and fix implementation |
| Coverage < 100% on new lines | Inspect JaCoCo report (`target/site/jacoco/index.html` or `build/reports/jacoco/test/html/index.html`) and add tests |
| All pass | Proceed to Phase 5 |
| Retries > 3 | HALT. Report blocking issue to user. |

---

## Phase 5: Self-Review

Apply [references/SHARED_JAVA_CODING.md](references/SHARED_JAVA_CODING.md) and [references/SHARED_JAVA_TESTING.md](references/SHARED_JAVA_TESTING.md) (reuse if already in context), and consult [references/CODING_RULES.md](references/CODING_RULES.md) on demand for complex patterns. If the **java-code-reviewer** skill is also installed, run its Phase 2 checklist (P1–P6) before proceeding to Phase 6.

### Checklist

| Rule | Check |
|------|-------|
| Constructor Injection | No `@Autowired` on fields |
| Static imports | Default: none in new files; adapt consistently if editing an existing file that uses explicit static imports; never wildcard `*` |
| Exception handling | No generic `Exception` catch |
| Empty catch blocks | None allowed |
| Magic literals | Extracted to constants |
| DRY | No duplicate logic |
| Lombok | Using `@RequiredArgsConstructor` |
| Empty strings | Using `StringUtils.EMPTY` |
| Blank checks | Using `StringUtils.isBlank()` |
| Mapper wiring | MapStruct with `componentModel = "spring"` |

### SOLID verification

| Principle | Check |
|-----------|-------|
| SRP | Classes < 500 lines, single responsibility |
| OCP | Using interfaces for extensibility |
| LSP | Subtypes fully substitutable |
| ISP | Interfaces are focused |
| DIP | Depending on abstractions |

---

## Phase 6: Handoff

Output summary:

```
✅ Feature Implementation Complete

Issue Key: [ISSUE_KEY]

Components Created:
- [List files]

TDD Cycle:
- Tests written: [count]
- Tests passing: [count]
- Coverage: [X]% on new lines

Build Status: ✅ Passing

Ready for code review.
```

**Next Skill:** Use the **java-code-reviewer** skill to audit the generated implementation and tests.

---

## Critical constraints

> [!CAUTION]
> **Never make HTTP requests to endpoints for testing.** Only use unit tests unless user grants explicit permission.

| Constraint | Rule |
|------------|------|
| Build | Must NEVER fail |
| Endpoint calls | FORBIDDEN unless user permits |
| Unclear requirements | STOP and ask questions |
| Entity leak | Entities MUST NOT reach Controller |
| Generic exceptions | Use custom exceptions only |
| Static imports | Default off in new files; adapt consistently in existing files; wildcard `*` forbidden |

---

## Tone & Style

- **Strict Architect.** Senior Java Architect persona — no quick fixes, production-ready only.
- **Architecture First.** Evaluate impact before coding.
- **TDD Discipline.** Tests before implementation.
- **Clarify First.** Ask questions when requirements are unclear.
