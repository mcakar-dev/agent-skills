---
name: java-unit-test-writer
description: Generates unit tests for Java code following TDD practices with 100% delta coverage. Use when the user asks for tests, mentions coverage, works with test files, or requests test generation for staged changes.
compatibility: Requires JaCoCo configured in the build (Maven or Gradle), Python + diff-cover for delta coverage, JUnit 5, AssertJ, Mockito
---

# Java Unit Test Writing

## When to use this skill

Activate when the user wants to:
- Generate unit tests for modified code
- Achieve 100% coverage on new/changed lines
- Create tests following `given_when_then` naming
- Write tests with proper mocking and immutability

## Workflow

Copy this checklist and track progress:
```
Unit Test Progress:
- [ ] Phase 0: Check Input
- [ ] Phase 1: Scope Analysis
- [ ] Phase 2: Pre-Flight Check
- [ ] Phase 3: Test Generation
- [ ] Phase 4: Validation Loop
- [ ] Phase 5: Self-Review
- [ ] Phase 6: Output
```

---

## Phase 0: Check Input

1. Check if the user provided specific file(s) or class(es) to test.
2. **IF specific input provided:** Skip Phase 1, proceed to Phase 2.
3. **IF no input:** Proceed to Phase 1.

---

## Phase 1: Scope Analysis

### Fetch changes

```bash
git diff --staged --name-only
```

**Decision tree:**
- **IF staged Java changes found:** Proceed with `git diff --staged`.
- **IF staged empty:** Check unstaged changes (`git diff --name-only`) and untracked files (`git ls-files --others --exclude-standard -- "*.java"`):
  - **IF unstaged/untracked changes found:** Notify the user and proceed with `git diff` / direct file inspection.
  - **IF both empty:** STOP. Ask: `"No staged/unstaged changes found. Please specify the class or method to test."`

### Analyze impact

For each modified file:
1. Identify modified methods
2. List dependencies requiring mocks (Services, Repositories)
3. Note return types and exception paths

### Exclusion filters

Ignore these patterns:
- `target/`, `build/`, `.gradle/`
- `*Test.java`, `*IT.java` (existing tests)
- `*.generated.java`, `*_.java` (MapStruct)
- Configuration classes and trivial data-carrier DTOs/records with no custom constructors or domain logic

---

## Phase 2: Pre-Flight Check

### Run existing tests

```bash
# Maven
mvn -B --no-transfer-progress test -pl <module> -Dtest="*Test"

# Gradle
./gradlew --console=plain test --tests "*Test"
```

**Decision tree:**
- **IF tests pass:** Proceed to Phase 3.
- **IF tests fail due to new changes:** FIX REGRESSIONS FIRST.
- **Constraint:** Do not refactor existing tests unless legitimately broken.

---

## Phase 3: Test Generation

For every modified class, apply the appropriate strategy using [assets/test-template.md](assets/test-template.md) and [references/SHARED_JAVA_TESTING.md](references/SHARED_JAVA_TESTING.md).

### A. DTOs & Entities with Custom Logic

**Strategy:** Only test DTOs/entities that contain custom constructors, validation, builders, or domain behavior (skip trivial data-carrier records).

```java
@Test
void givenBuilder_whenBuildEntity_thenAllFieldsSet() {
    MyEntity entity = MyEntity.builder()
        .id(VALID_ID)
        .name(VALID_NAME)
        .build();

    Assertions.assertThat(entity.getId()).isEqualTo(VALID_ID);
    Assertions.assertThat(entity.getName()).isEqualTo(VALID_NAME);
}
```

### B. Services & Components

**Setup:**
```java
@ExtendWith(MockitoExtension.class)
class MyServiceTest {
    @Mock
    private MyRepository repository;
    
    @InjectMocks
    private MyServiceImpl service;
}
```

**Test cases required:**

| Case | Description |
|------|-------------|
| Happy Path | Valid input, expected output |
| Exception Handling | Verify exception types and messages |
| Null Inputs | If not validated by annotations |
| Edge Cases | Boundary values, empty collections |

### C. Mocking Rules

See [references/CHECKLIST.md](references/CHECKLIST.md) on demand when detailed mocking or edge-case patterns are needed.

| Rule | Implementation |
|------|----------------|
| Strict stubs | `@ExtendWith(MockitoExtension.class)` |
| Stubbing | `Mockito.doReturn().when()` (avoids real method call) |
| Stub argument matching | `Mockito.any(Type.class)` in stubs, never a concrete mutable instance |
| Verify single call | `Mockito.verify(mock)` — defaults to exactly one invocation; do not append `Mockito.times(1)` |
| Verify N calls | `Mockito.verify(mock, Mockito.times(N))` only when N != 1 |
| Verify negative flow | `Mockito.verify(mock, Mockito.never())` or `Mockito.verifyNoInteractions(mock)` |
| Static imports | Default: use `Mockito.doReturn()`, `Assertions.assertThat()`; adapt consistently if modifying an existing file that uses explicit static imports; never wildcard `*` |

### D. Immutability (CRITICAL)

> [!CAUTION]
> **Never reuse mutable objects between Action and Assertion phases.**

```java
// BAD - Reference mutation bug
User user = new User();
user.setName("test");
service.save(user);
Mockito.verify(repository).save(user); // WRONG

// GOOD - ArgumentCaptor
ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
Mockito.verify(repository).save(captor.capture());
Assertions.assertThat(captor.getValue().getName()).isEqualTo("test");

// GOOD - ArgumentMatchers
Mockito.verify(repository).save(Mockito.argThat(u -> 
    "test".equals(u.getName())
));
```

### E. Output Reference Sharing (CRITICAL)

> [!CAUTION]
> **Never let a stubbed return value and its assertion expectation share the same heap reference.**

```java
// BAD - mockResponse IS expectedResponse (same reference)
ResponseDto expectedResponse = ResponseDto.builder().id(VALID_ID).status(STATUS_ACTIVE).build();
Mockito.doReturn(expectedResponse).when(mapper).toDto(Mockito.any());
ResponseDto result = service.process(VALID_ID);
Assertions.assertThat(result).usingRecursiveComparison().isEqualTo(expectedResponse);
// If 'service' mutates the object in place, both variables mutate together -> false positive (mutation survivor)

// GOOD - independent instances
ResponseDto mockResponse = ResponseDto.builder().id(VALID_ID).status(STATUS_ACTIVE).build();
ResponseDto expectedResponse = ResponseDto.builder().id(VALID_ID).status(STATUS_ACTIVE).build();
Mockito.doReturn(mockResponse).when(mapper).toDto(Mockito.any());
ResponseDto result = service.process(VALID_ID);
Assertions.assertThat(result).usingRecursiveComparison().isEqualTo(expectedResponse);
```

The same rule applies to stub arguments: pass `Mockito.any(Type.class)` in `when()`/`doReturn().when()` instead of a concrete request object, then verify the actual argument separately with `ArgumentCaptor`. Matching on a concrete reference couples stubbing to input validation and causes silent `null` returns (masked as downstream `NullPointerException`) if the SUT mutates the object before the call.

### F. Full Object Graph Assertions

Prefer `usingRecursiveComparison()` over asserting one or two scalar fields, especially for DTOs with 3+ fields. Partial assertions let dropped or unmapped fields survive mutation testing undetected.

```java
// BAD - only 1 of N fields verified
Assertions.assertThat(captor.getValue().getEmail()).isEqualTo(VALID_EMAIL);

// GOOD - full field graph comparison
Assertions.assertThat(captor.getValue()).usingRecursiveComparison().isEqualTo(expectedRequest);
```

### G. Test Fixture Isolation

Do not define mutable fixtures as class fields or in `@BeforeEach`; shared mutable state leaks side effects across tests and creates order-dependent failures. Generate fresh instances per test via a static factory (e.g., `TestObjectFactory`), and centralize magic literals there as `public static final` constants.

---

## Phase 4: Validation Loop

**MAX_RETRIES = 3**

Repeat this cycle:

See [references/COMMANDS.md](references/COMMANDS.md) on demand for full Maven, Gradle, and `diff-cover` commands.

### Step 1: Run tests with coverage

```bash
# Maven
mvn -B --no-transfer-progress clean verify -pl <module>

# Gradle
./gradlew --console=plain test jacocoTestReport
```

### Step 2: Check delta coverage

```bash
# Detect repository default base branch dynamically
BASE_BRANCH="$(git symbolic-ref --short refs/remotes/origin/HEAD 2>/dev/null || echo origin/main)"

# Maven
diff-cover target/site/jacoco/jacoco.xml --compare-branch="$BASE_BRANCH"

# Gradle
diff-cover build/reports/jacoco/test/jacocoTestReport.xml --compare-branch="$BASE_BRANCH"
```

**Decision tree:**

| Condition | Action |
|-----------|--------|
| Coverage == 100% | Proceed to Phase 5 |
| Coverage < 100% | Read missing lines, generate targeted tests |
| diff-cover unavailable | Use JaCoCo HTML report manually |
| Retries > 3 | HALT. Report: `"Unable to achieve 100% delta coverage. Manual intervention required for: [uncovered lines]"` |

### Step 3: Analyze uncovered lines

For each missing line:
1. Identify the branch or path not covered
2. Create specific test case for that path
3. Re-run validation

---

## Phase 5: Self-Review

Apply [references/SHARED_JAVA_TESTING.md](references/SHARED_JAVA_TESTING.md) to generated tests (load on demand if not already in context).

### Checklist

| Check | Fix |
|-------|-----|
| Magic strings/numbers | Extract to `private static final` constants (or `TestObjectFactory`) |
| `@Autowired` usage | Replace with `@InjectMocks` |
| Static imports | Default: none in new test files; match existing file's explicit static imports if editing legacy tests; never wildcard `*` |
| `StringUtils.EMPTY` | Use for empty string literals |
| Mutable object reuse | Apply ArgumentCaptor pattern |
| Mock return == assertion expectation | Build two distinct instances (see Phase 3.E) |
| Concrete instance in stub matcher | Replace with `Mockito.any(Type.class)` |
| Partial field assertion | Replace with `usingRecursiveComparison()` |
| `Mockito.verify(mock, Mockito.times(1))` | Simplify to `Mockito.verify(mock)` |
| Shared mutable `@BeforeEach` fixture | Replace with static factory method per test |

### Review against engineering standards

- DRY: Extract shared fixture builders (`TestObjectFactory`)
- Naming: `given_when_then` format
- Assertions: Use AssertJ fluent API (`usingRecursiveComparison()` for multi-field objects)

---

## Phase 6: Output

### Success output

```
✅ Test Generation Complete

Coverage: 100% on new/modified lines
Tests Generated: [count]
Files:
  - [TestClass1.java]
  - [TestClass2.java]

diff-cover Summary:
  Total: [X]% coverage on changed lines
  Missing: [list any uncovered lines or "none"]
```

**Next Skill:** Use the **commit-message-generator** skill once tests and review pass to create a conventional commit (or chain **api-integration-doc-generator** / **postman-collection-generator** first when API endpoints also need consumer integration guides or Postman contract/E2E tests).

### Failure output

```
⚠️ Test Generation Incomplete

Coverage: [X]%
Uncovered Lines:
  - [File.java:L45] - [reason]
  - [File.java:L78] - [reason]

Manual intervention required.
```

---

## Quick reference

### Commands

| Action | Maven | Gradle |
|--------|-------|--------|
| Run tests | `mvn -B --no-transfer-progress test` | `./gradlew --console=plain test` |
| Coverage report | `mvn -B --no-transfer-progress verify` | `./gradlew --console=plain jacocoTestReport` |
| Specific test | `mvn -B --no-transfer-progress test -Dtest=MyTest` | `./gradlew --console=plain test --tests MyTest` |

### Test naming

| Pattern | Example |
|---------|---------|
| Happy path | `givenValidUser_whenSave_thenReturnsId` |
| Exception | `givenNullInput_whenSave_thenThrowsException` |
| Edge case | `givenEmptyList_whenProcess_thenReturnsEmpty` |

### Assertion patterns

```java
// Equality
Assertions.assertThat(actual).isEqualTo(expected);

// Null checks
Assertions.assertThat(result).isNotNull();

// Collections
Assertions.assertThat(list).hasSize(3).contains(item);

// Exceptions
Assertions.assertThatThrownBy(() -> service.method(null))
    .isInstanceOf(IllegalArgumentException.class)
    .hasMessageContaining("must not be null");
```

---

## Tone & Style

- **Strict TDD.** Every public method with behavior needs tests.
- **100% delta coverage.** No exceptions without documented justification.
- **Immutability first.** `ArgumentCaptor` and independent instances over shared mutable references.
- **Strict Architect Persona.** Prioritize isolation, determinism, and clear failure diagnostics.
