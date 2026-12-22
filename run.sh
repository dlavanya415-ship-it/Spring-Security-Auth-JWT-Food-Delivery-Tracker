#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

MODE="${1:-all}"
CONFIG_PATH="config/tracker.config.json"

require_tools() {
  if ! command -v java >/dev/null 2>&1; then
    echo "Error: java (JDK 21+) is required but not installed on PATH." >&2
    exit 1
  fi
  if ! command -v mvn >/dev/null 2>&1; then
    echo "Error: maven (mvn 3.9+) is required but not installed on PATH." >&2
    exit 1
  fi
}

run_tests() {
  echo "==> Running JUnit 5 & Mockito test suite (config: ${CONFIG_PATH})"
  mvn -B test -Dtracker.config.path="${CONFIG_PATH}"
}

run_package() {
  echo "==> Packaging Spring Boot executable JAR"
  mvn -B package -DskipTests
}

run_app() {
  JAR_PATH="$(ls -1 target/food-delivery-tracker-*.jar 2>/dev/null | head -n 1 || true)"
  if [[ -z "${JAR_PATH}" ]]; then
    echo "Error: JAR not found in target/. Run './run.sh --package' first." >&2
    exit 1
  fi
  echo "==> Starting ${JAR_PATH} on http://localhost:8080"
  exec java -Dtracker.config.path="${CONFIG_PATH}" -jar "${JAR_PATH}"
}

require_tools

case "${MODE}" in
  --test)
    run_tests
    ;;
  --package)
    run_package
    ;;
  --run)
    run_app
    ;;
  --ci)
    run_tests
    run_package
    ;;
  all|--all)
    run_tests
    run_package
    run_app
    ;;
  *)
    echo "Usage: ./run.sh [all | --test | --package | --run | --ci]" >&2
    exit 2
    ;;
esac
