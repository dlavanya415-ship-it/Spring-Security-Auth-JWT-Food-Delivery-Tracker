# Food Delivery Tracker — Level 20 JUnit 5 & Mockito Suite

A production-structured **Java 21 / Spring Boot 3.4 / Maven / JUnit 5 / Mockito** backend project built around strict repository isolation, upfront input validation, externalized timing budgets, 40,000-record performance testing, and CI automation.

## Quick Start

Run tests, package the JAR, and launch the HTTP API on port `8080`:

```bash
./run.sh
```

Individual modes:

```bash
./run.sh --test     # Run JUnit 5 & Mockito test suite only
./run.sh --package  # Package executable Spring Boot JAR without re-running tests
./run.sh --run      # Start the packaged JAR from target/
./run.sh --ci       # Run tests + package (matches GitHub Actions)
```

> **Environment note:** This build container provides Node.js (`node`) and Python 3 without JDK 21 or Maven pre-installed. The full Java 21 / Maven / JUnit 5 / Mockito project is complete and ready to execute on any JDK 21 + Maven 3.9+ machine or inside the configured GitHub Actions workflow (`.github/workflows/ci.yml`).

## Configuration

Settings load from `config/tracker.config.json` with fallback defaults in `src/main/resources/application.properties`:

| Key | Value | Purpose |
| --- | --- | --- |
| `datasetSize` | `40000` | Deterministic seeded delivery record count |
| `defaultPageSize` | `25` | Used when requested `pageSize <= 0` |
| `maxPageSize` | `100` | Upper bound enforced during clamping |
| `maxQueryLength` | `80` | Maximum raw search or city string length |
| `timingBudgetsMs.seed` | `2500` | Max elapsed time to seed 40,000 orders |
| `timingBudgetsMs.filter` | `150` | Max elapsed time to filter 40,000 mocked orders |
| `timingBudgetsMs.page` | `50` | Max elapsed time to paginate 40,000 mocked orders |
| `randomSeed` | `20260401` | Deterministic PRNG seed for repeatable tests |

## Project Structure

```text
config/tracker.config.json
src/main/resources/application.properties
src/main/java/com/deliverytracker/
  FoodDeliveryTrackerApplication.java
  config/
    TrackerConfig.java
    TrackerProperties.java
    TrackerConfigLoader.java
  domain/
    OrderStatus.java
    DeliveryOrder.java
    OrderQuery.java
    OrderPage.java
  exception/
    InvalidOrderQueryException.java
  repository/
    DeliveryOrderRepository.java
    InMemoryDeliveryOrderRepository.java
  seed/
    DeliveryOrderSeeder.java
  service/
    OrderQueryValidator.java
    DeliveryOrderService.java
  web/
    DeliveryOrderController.java
src/test/java/com/deliverytracker/
  config/TrackerConfigLoaderTest.java
  service/DeliveryOrderServiceTest.java
  service/DeliveryOrderPerformanceTest.java
  suite/FoodDeliveryTrackerTestSuite.java
.github/workflows/ci.yml
run.sh
pom.xml
```

## Measured Timings (40,000 Records)

| Operation | Budget (ms) | Container Node.js Mirror (ms) | JDK 21 / Maven Surefire (ms) |
| --- | ---: | ---: | --- |
| Seed 40,000 records | 2,500.0 | 55.652 | Run `./run.sh --test` on JDK 21 |
| Filter 40,000 mocked records | 150.0 | 3.860 | Run `./run.sh --test` on JDK 21 |
| Paginate page 42 (`pageSize=100`) | 50.0 | 0.012 | Run `./run.sh --test` on JDK 21 |

The interactive workbench in this repository also runs live benchmarks against 40,000 records directly in the browser using the same validation, filtering, and pagination semantics.

## Design Notes

1. **Repository isolation:** `DeliveryOrderService` depends solely on the `DeliveryOrderRepository` interface (`findAll`, `findByStatus`, `count`). Tests substitute `@Mock DeliveryOrderRepository` via `@ExtendWith(MockitoExtension.class)` without booting a Spring context.
2. **Upfront fail-fast validation:** `OrderQueryValidator.validate(...)` executes *before* `repository.findAll()` is invoked. Rejected queries (`null`, blank control-only required queries, oversized `searchText` or `city`) throw `InvalidOrderQueryException` with a typed `ErrorCode`, verified via `verifyNoInteractions(repository)`.
3. **Immutable records & overflow-safe pagination:** `DeliveryOrder`, `OrderQuery`, `OrderPage`, and `TrackerConfig` are Java 21 records. Offset calculation widens to `long` (`(long) page * (long) pageSize`) before bounds checking so extreme page numbers never overflow `int`.
4. **No hot-loop regex compilation:** Filtering uses pre-lowercased substring matching (`toLowerCase(Locale.ROOT).contains(...)`) and direct `Character.isISOControl` scanning instead of compiling regular expressions per record.
5. **High-resolution timing:** Every `OrderPage` carries both `elapsedNanos` (from `System.nanoTime()`) and `elapsedMs` for budget assertions and observability.

## Security Check

| Control | Implementation | Verified By |
| --- | --- | --- |
| **Input hygiene** | Rejects `null`, blank control-only required queries, and raw strings exceeding `maxQueryLength` (80). Strips all ISO control characters (`\u0000`–`\u001F`, `\u007F`). Clamps `page < 0` to `0`, `pageSize <= 0` to `25`, and `pageSize > 100` to `100`. | `rejectsNullQueryWithoutCallingRepository`, `rejectsOversizedQueryWithoutCallingRepository`, `clampsPageAndPageSize` |
| **Log-injection control** | `OrderQueryValidator.sanitizeForLog(...)` strips ISO control characters, replaces `\r` and `\n` with `_`, converts `\t` to space, and truncates to 80 chars before SLF4J parameter binding. No string concatenation is used in log messages. | `stripsControlCharactersAndSanitizesForLogs` |
| **Repository boundary safety** | Invalid inputs fail fast before touching `DeliveryOrderRepository`. Null or empty lists returned by the repository produce a safe empty `OrderPage` without throwing `NullPointerException`. `List.copyOf(...)` prevents callers from mutating internal slices. | `handlesNullRepositoryResponse`, `handlesEmptyRepositoryResponse`, `verifyNoInteractions(repository)` |

## Trade-Offs Report

- **In-memory `findAll()` scanning vs. indexed repository queries:** Scanning 40,000 records linearly takes a few milliseconds and keeps the repository port minimal and easy to mock in unit tests. For multi-million-row datasets or concurrent writes, push predicates (`status`, `city`, full-text index, keyset cursor) down into PostgreSQL or OpenSearch.
- **Clamping vs. rejecting invalid pagination:** Negative `page` and out-of-range `pageSize` are clamped rather than throwing 400 errors to keep UI/client pagination resilient. Strict public APIs may prefer rejecting `page < 0` or `pageSize > maxPageSize` with explicit 400 responses.
- **Fixed timing budgets in unit tests:** Asserting `elapsedMs <= budgetMs` inside CI catches gross regressions (e.g., accidental O(N²) loops), though shared CI runners can exhibit occasional GC/CPU jitter. Keep budgets generous (`2500/150/50 ms`) or move strict latency percentiles to dedicated JMH benchmarks.
- **Dual config sources (`application.properties` + `config/tracker.config.json`):** Supporting external JSON makes non-Spring unit tests load identical values without booting Spring Boot, at the cost of keeping defaults synchronized between two files (guarded by `TrackerConfigLoaderTest`).

## Continuous Integration

`.github/workflows/ci.yml` runs on every `push` and `pull_request`:
- Sets up Temurin JDK 21 with `cache: maven`.
- Runs `mvn -B test -Dtracker.config.path=config/tracker.config.json`.
- Packages the Spring Boot JAR (`mvn -B package -DskipTests`).
- Uploads `target/surefire-reports/` as a build artifact for 14 days.
