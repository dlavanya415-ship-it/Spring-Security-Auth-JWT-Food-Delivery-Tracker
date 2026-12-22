package com.deliverytracker.config;

public record TrackerConfig(
        int datasetSize,
        int defaultPageSize,
        int maxPageSize,
        int maxQueryLength,
        long seedBudgetMs,
        long filterBudgetMs,
        long pageBudgetMs,
        long randomSeed
) {
    public TrackerConfig {
        if (datasetSize <= 0) {
            throw new IllegalArgumentException("datasetSize must be positive");
        }
        if (defaultPageSize <= 0) {
            throw new IllegalArgumentException("defaultPageSize must be positive");
        }
        if (maxPageSize < defaultPageSize) {
            throw new IllegalArgumentException("maxPageSize must be >= defaultPageSize");
        }
        if (maxQueryLength <= 0) {
            throw new IllegalArgumentException("maxQueryLength must be positive");
        }
        if (seedBudgetMs <= 0 || filterBudgetMs <= 0 || pageBudgetMs <= 0) {
            throw new IllegalArgumentException("timing budgets must be positive");
        }
    }
}
