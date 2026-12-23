# Test Commands Reference

Quick reference for test execution and coverage analysis.

---

## Maven Commands

### Run tests

```bash
# All tests
mvn -B --no-transfer-progress test

# Specific module
mvn -B --no-transfer-progress test -pl <module-name>

# Specific test class
mvn -B --no-transfer-progress test -Dtest=MyServiceTest

# Specific test method
mvn -B --no-transfer-progress test -Dtest=MyServiceTest#givenValidUser_whenSave_thenReturnsId

# Skip tests
mvn -B --no-transfer-progress install -DskipTests
```

### Generate coverage

```bash
# Run tests with JaCoCo
mvn -B --no-transfer-progress clean verify

# JaCoCo report location
target/site/jacoco/jacoco.xml
target/site/jacoco/index.html
```

---

## Gradle Commands

### Run tests

```bash
# All tests
./gradlew --console=plain test

# Specific test class
./gradlew --console=plain test --tests MyServiceTest

# Specific test method
./gradlew --console=plain test --tests "MyServiceTest.givenValidUser*"

# With info output
./gradlew --console=plain test --info
```

### Generate coverage

```bash
# Run tests with JaCoCo
./gradlew --console=plain test jacocoTestReport

# JaCoCo report location
build/reports/jacoco/test/jacocoTestReport.xml
build/reports/jacoco/test/html/index.html
```

---

## diff-cover Commands

### Installation

```bash
pip install diff-cover
```

### Usage

```bash
# Detect default base branch dynamically (origin/main, origin/master, etc.)
BASE_BRANCH="$(git symbolic-ref --short refs/remotes/origin/HEAD 2>/dev/null || echo origin/main)"

# Run diff-cover (Maven)
diff-cover target/site/jacoco/jacoco.xml --compare-branch="$BASE_BRANCH"

# Run diff-cover (Gradle)
diff-cover build/reports/jacoco/test/jacocoTestReport.xml --compare-branch="$BASE_BRANCH"

# With HTML output
diff-cover target/site/jacoco/jacoco.xml --compare-branch="$BASE_BRANCH" --html-report coverage-diff.html
```

### Output interpretation

```
Diff Coverage
-------------
src/main/java/MyService.java (100%): Missing lines none
src/main/java/MyController.java (75%): Missing lines 45, 78-82

Total: 85% (17/20 lines)
```

---

## JaCoCo Configuration

### Maven (pom.xml)

```xml
<plugin>
    <groupId>org.jacoco</groupId>
    <artifactId>jacoco-maven-plugin</artifactId>
    <version>0.8.11</version>
    <executions>
        <execution>
            <goals>
                <goal>prepare-agent</goal>
            </goals>
        </execution>
        <execution>
            <id>report</id>
            <phase>verify</phase>
            <goals>
                <goal>report</goal>
            </goals>
        </execution>
    </executions>
</plugin>
```

### Gradle (build.gradle)

```groovy
plugins {
    id 'jacoco'
}

jacocoTestReport {
    reports {
        xml.required = true
        html.required = true
    }
}

test {
    finalizedBy jacocoTestReport
}
```

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| No coverage report | Ensure JaCoCo plugin is configured |
| diff-cover not found | `pip install diff-cover` |
| Missing lines in report | Run `mvn -B --no-transfer-progress clean verify` (not just `test`) |
| Gradle XML not generated | Add `xml.required = true` to config |
