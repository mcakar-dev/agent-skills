# CI/CD Execution (Newman & Postman CLI)

Generated collections must run headlessly in CI/CD pipelines using either **Newman** (open-source, file-based) or **Postman CLI** (cloud-integrated).

---

## 1. Pre-Execution Static Gate

Always run the bundled static validator before sending live HTTP traffic in CI:

```bash
bash skills/postman-collection-generator/scripts/validate-collection.sh \
  <output_dir>/*.postman_collection.json \
  --env <output_dir>/<service>.postman_environment.template.json
```

When multiple collections share a setup folder (such as split microservice or channel suites), add `--check-shared "00 Setup"` to catch configuration drift:

```bash
bash skills/postman-collection-generator/scripts/validate-collection.sh \
  <output_dir> \
  --env <output_dir>/<service>.postman_environment.template.json \
  --check-shared "00 Setup"
```

---

## 2. Newman Commands

### PR Fast Smoke Profile (1–2 min, Domain Regression)

```bash
npx newman run tests/postman/orders/Orders\ -\ Regression.postman_collection.json \
  -e <runtime-env.json> \
  --folder "00 Setup" \
  --folder "01 Smoke" \
  --folder "99 Teardown" \
  --delay-request 100 \
  --timeout-request 10000 \
  --reporters cli,junit \
  --reporter-junit-export reports/newman-smoke-junit.xml \
  --bail
```

### Full Run (Feature Suite or Nightly / Pre-Prod Regression)

```bash
npx newman run <output_dir>/<Collection>.postman_collection.json \
  -e <runtime-env.json> \
  --env-var "apiHost=$API_HOST" \
  --env-var "apiUsername=$API_USERNAME" \
  --env-var "apiPassword=$API_PASSWORD" \
  --delay-request 250 \
  --reporters cli,junit \
  --reporter-junit-export reports/newman-junit.xml
```

> Use `--delay-request <ms>` for pacing between requests instead of `setTimeout` inside Postman scripts.

---

## 3. Postman CLI Commands

```bash
# Authenticate using a CI secret API key
postman login --with-api-key "$POSTMAN_API_KEY"

# PR Fast Smoke profile (1–2 min) on domain regression suite
postman collection run tests/postman/orders/Orders\ -\ Regression.postman_collection.json \
  -e <runtime-env.json> \
  --folder "00 Setup" \
  --folder "01 Smoke" \
  --folder "99 Teardown" \
  --delay-request 100 \
  --reporters cli,junit \
  --reporter-junit-export reports/postman-cli-smoke-junit.xml \
  --bail

# Full Run (Feature Suite or Nightly / Pre-Prod Regression)
postman collection run <output_dir>/<Collection>.postman_collection.json \
  -e <runtime-env.json> \
  --env-var "apiHost=$API_HOST" \
  --env-var "apiUsername=$API_USERNAME" \
  --env-var "apiPassword=$API_PASSWORD" \
  --delay-request 250 \
  --reporters cli,junit \
  --reporter-junit-export reports/postman-cli-junit.xml
```

---

## 4. Minimal GitHub Actions Pipeline Example

````yaml
name: API Contract Tests
on:
  pull_request:
  workflow_dispatch:

jobs:
  api-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
      - name: Validate collection hygiene & schemas
        run: |
          bash skills/postman-collection-generator/scripts/validate-collection.sh \
            tests/postman \
            --env tests/postman/api.postman_environment.template.json
      - name: Run Newman suite
        env:
          API_HOST: ${{ vars.API_HOST }}
          API_USERNAME: ${{ secrets.API_USERNAME }}
          API_PASSWORD: ${{ secrets.API_PASSWORD }}
        run: |
          npx --yes newman run tests/postman/Orders.postman_collection.json \
            -e tests/postman/api.postman_environment.template.json \
            --env-var "apiHost=$API_HOST" \
            --env-var "apiUsername=$API_USERNAME" \
            --env-var "apiPassword=$API_PASSWORD" \
            --reporters cli,junit \
            --reporter-junit-export reports/newman-junit.xml
      - if: always()
        uses: actions/upload-artifact@v4
        with:
          name: newman-report
          path: reports/newman-junit.xml
````
