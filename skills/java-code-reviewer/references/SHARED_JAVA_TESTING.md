<!-- AUTO-GENERATED FROM shared/java-testing-standards.md — DO NOT EDIT DIRECTLY. Run ./scripts/sync-shared.sh to update. -->

# Shared Java Testing Standards

Canonical testing standards shared across Java code generation, code review, and unit test generation skills.

---

## 1. Tech Stack & Setup

| Component | Standard |
|-----------|----------|
| Language | Java 17+ |
| Test Framework | JUnit 5 (`org.junit.jupiter.api.Test`) |
| Assertions | AssertJ (`org.assertj.core.api.Assertions`) |
| Mocking | Mockito (`@ExtendWith(MockitoExtension.class)`) |
| Coverage | JaCoCo + `diff-cover` (100% delta coverage target on new/modified lines) |

```java
@ExtendWith(MockitoExtension.class)
class OrderServiceImplTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private OrderMapper orderMapper;

    @InjectMocks
    private OrderServiceImpl orderService;
}
```

- Never use `@Autowired` inside unit tests; use `@InjectMocks` and `@Mock`.

---

## 2. Naming Convention (`given_when_then`)

| Scenario | Example |
|----------|---------|
| Happy path | `givenValidOrderRequest_whenCreateOrder_thenReturnsOrderResponse` |
| Validation / Null input | `givenNullRequest_whenCreateOrder_thenThrowsIllegalArgumentException` |
| Not found | `givenNonExistentOrderId_whenFindById_thenThrowsOrderNotFoundException` |
| Empty collection | `givenNoMatchingOrders_whenFindAll_thenReturnsEmptyList` |
| Boundary value | `givenZeroQuantity_whenCalculateTotal_thenReturnsZero` |

---

## 3. Static Import Policy (Consistency-First)

- **New test files (default):** Avoid static imports and qualify calls explicitly (`Assertions.assertThat(...)`, `Mockito.doReturn(...)`, `Mockito.verify(...)`, `Mockito.any(...)`) to prevent JUnit/AssertJ/Hamcrest assertion ambiguity and keep origins clear in reviews.
- **Existing test files (adapt to convention):** When editing an existing test class that already uses explicit (non-wildcard) static imports, stay consistent with that file's established style rather than mixing styles or creating noisy diffs.
- **Always forbidden:** Wildcard static imports (`import static ...*`, Sonar `java:S2208`) and mixing qualified and static-imported styles for the same library within one file.

```java
// BAD — wildcard static import or mixed styles in one file
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

// GOOD — default for new test files (explicit class qualification)
import org.assertj.core.api.Assertions;
import org.mockito.Mockito;

Assertions.assertThat(result).isNotNull();
Mockito.verify(orderRepository).save(Mockito.any(Order.class));
```

---

## 4. Stubbing Discipline

- Always use `Mockito.doReturn(value).when(mock).method(...)` to prevent invoking real methods on spies and avoid type-inference surprises.
- Always pass permissive type matchers (`Mockito.any(Type.class)`) in stubs instead of concrete mutable instances. Matching on a concrete mutable reference causes silent `null` returns (masked as downstream `NullPointerException`) if the SUT mutates the input before calling the mock.
- **NEVER** call `captor.capture()` inside `when(...)` or `doReturn(...).when(...)`. Argument capturing belongs exclusively in `Mockito.verify(...)`.

```java
// BAD — concrete mutable instance & captor inside stubbing
Mockito.doReturn(mockDto).when(mapper).toDto(request);
Mockito.doReturn(savedEntity).when(repository).save(captor.capture());

// GOOD — permissive matcher in stub, capture in verify
Mockito.doReturn(mockDto).when(mapper).toDto(Mockito.any(OrderRequest.class));
Mockito.doReturn(savedEntity).when(repository).save(Mockito.any(Order.class));
```

---

## 5. Immutability Between Action and Assertion (CRITICAL)

Never reuse a mutable object between the Act and Assert phases. If the SUT mutates the object in place, verifying with the same reference checks against the mutated state and hides regressions.

```java
// BAD — same mutable instance passed to SUT and verify
Order order = Order.builder().status(STATUS_PENDING).build();
orderService.approve(order);
Mockito.verify(orderRepository).save(order);

// GOOD — capture actual argument passed during execution
ArgumentCaptor<Order> orderCaptor = ArgumentCaptor.forClass(Order.class);
Mockito.verify(orderRepository).save(orderCaptor.capture());
Assertions.assertThat(orderCaptor.getValue())
    .usingRecursiveComparison()
    .isEqualTo(expectedOrder);
```

---

## 6. Output Reference Sharing / Self-Comparison Pitfall (CRITICAL)

Never use the same heap instance for both a mock's stubbed return value and the assertion's expected value. If the SUT mutates the returned object in place, both variables mutate together and the assertion passes even though behavior is broken (mutation survivor).

```java
// BAD — stubbed return value and expected object share the same reference
OrderResponse expectedResponse = TestObjectFactory.createOrderResponse();
Mockito.doReturn(expectedResponse).when(orderMapper).toResponse(Mockito.any(Order.class));
OrderResponse result = orderService.createOrder(request);
Assertions.assertThat(result).usingRecursiveComparison().isEqualTo(expectedResponse);

// GOOD — two independent instances
OrderResponse mockResponse = TestObjectFactory.createOrderResponse();
OrderResponse expectedResponse = TestObjectFactory.createOrderResponse();
Mockito.doReturn(mockResponse).when(orderMapper).toResponse(Mockito.any(Order.class));
OrderResponse result = orderService.createOrder(request);
Assertions.assertThat(result).usingRecursiveComparison().isEqualTo(expectedResponse);
```

---

## 7. Full Object Graph Assertions

For DTOs, entities, or captured arguments with 3 or more fields, assert the full object graph with `usingRecursiveComparison()` rather than checking only one or two scalar fields. Partial assertions let dropped or unmapped fields survive mutation testing undetected.

```java
// BAD — partial field check hides dropped mappings
Assertions.assertThat(captor.getValue().getCustomerEmail()).isEqualTo(TestObjectFactory.DEFAULT_EMAIL);

// GOOD — full graph comparison
Assertions.assertThat(captor.getValue())
    .usingRecursiveComparison()
    .isEqualTo(expectedOrder);
```

---

## 8. Verification Discipline

| Scenario | Required Pattern |
|----------|------------------|
| Single invocation | `Mockito.verify(mock).method(...)` (do NOT append `Mockito.times(1)`) |
| Exact N invocations (`N != 1`) | `Mockito.verify(mock, Mockito.times(N)).method(...)` |
| Negative flow / short-circuit | `Mockito.verify(mock, Mockito.never()).method(...)` or `Mockito.verifyNoInteractions(mock)` |
| No unexpected extra calls | `Mockito.verifyNoMoreInteractions(mock)` |

Every negative-flow test (validation failure, exception short-circuit) MUST verify that downstream dependencies (`repository`, `client`, `publisher`) were never touched.

---

## 9. Test Fixture Isolation

- Never store mutable test fixtures as class fields or initialize shared mutable state in `@BeforeEach`.
- Generate fresh, isolated instances per test using static factory methods (e.g., `TestObjectFactory`), and centralize test magic literals there as `public static final` constants.

```java
public final class TestObjectFactory {

    public static final Long ORDER_ID = 1001L;
    public static final String CURRENCY_USD = "USD";
    public static final String STATUS_PENDING = "PENDING";

    private TestObjectFactory() {
    }

    public static OrderResponse createOrderResponse() {
        return new OrderResponse(ORDER_ID, CURRENCY_USD, STATUS_PENDING);
    }
}
```

---

## 10. `ReflectionTestUtils` & `static final` Constants

- Use `org.springframework.test.util.ReflectionTestUtils` sparingly, and **only** for non-final framework-injected fields (such as `@Value` properties) when constructor injection is unavailable.
- **NEVER** attempt to mutate `static final` constants via `ReflectionTestUtils.setField(...)`. Java 17+ blocks reflective mutation of `static final` fields at runtime, and `javac` inlines compile-time constants anyway. Extract configurable thresholds to injected configuration properties instead.

---

## 11. Delta Coverage Target

- Aim for **100% coverage on new and modified lines**.
- If any line is genuinely unreachable (for example, a defensive guard or Lombok-generated boilerplate not covered by the build config), document why and propose a refactor if the dead branch can be eliminated.
