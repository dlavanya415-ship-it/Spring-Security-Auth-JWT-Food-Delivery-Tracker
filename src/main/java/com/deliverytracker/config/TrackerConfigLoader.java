package com.deliverytracker.config;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;

public final class TrackerConfigLoader {

    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    private TrackerConfigLoader() {
    }

    public static TrackerConfig load(TrackerProperties properties) {
        TrackerProperties base = properties != null ? properties : new TrackerProperties();
        String configuredPath = System.getProperty("tracker.config.path", base.getConfigPath());
        Path jsonPath = Path.of(configuredPath);

        if (Files.isRegularFile(jsonPath)) {
            return loadFromJson(jsonPath, base);
        }
        return fromProperties(base);
    }

    public static TrackerConfig loadFromJson(Path jsonPath) {
        return loadFromJson(jsonPath, new TrackerProperties());
    }

    public static TrackerConfig loadFromJson(Path jsonPath, TrackerProperties fallback) {
        try (InputStream stream = Files.newInputStream(jsonPath)) {
            JsonNode root = OBJECT_MAPPER.readTree(stream);
            JsonNode budgets = root.path("timingBudgetsMs");

            int datasetSize = root.path("datasetSize").asInt(fallback.getDatasetSize());
            int defaultPageSize = root.path("defaultPageSize")
                    .asInt(fallback.getPagination().getDefaultPageSize());
            int maxPageSize = root.path("maxPageSize")
                    .asInt(fallback.getPagination().getMaxPageSize());
            int maxQueryLength = root.path("maxQueryLength")
                    .asInt(fallback.getValidation().getMaxQueryLength());
            long seedBudgetMs = budgets.path("seed").asLong(fallback.getBudgets().getSeedMs());
            long filterBudgetMs = budgets.path("filter").asLong(fallback.getBudgets().getFilterMs());
            long pageBudgetMs = budgets.path("page").asLong(fallback.getBudgets().getPageMs());
            long randomSeed = root.path("randomSeed").asLong(fallback.getRandomSeed());

            return new TrackerConfig(
                    datasetSize,
                    defaultPageSize,
                    maxPageSize,
                    maxQueryLength,
                    seedBudgetMs,
                    filterBudgetMs,
                    pageBudgetMs,
                    randomSeed
            );
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to read tracker config from " + jsonPath, ex);
        }
    }

    public static TrackerConfig fromProperties(TrackerProperties properties) {
        return new TrackerConfig(
                properties.getDatasetSize(),
                properties.getPagination().getDefaultPageSize(),
                properties.getPagination().getMaxPageSize(),
                properties.getValidation().getMaxQueryLength(),
                properties.getBudgets().getSeedMs(),
                properties.getBudgets().getFilterMs(),
                properties.getBudgets().getPageMs(),
                properties.getRandomSeed()
        );
    }
}
