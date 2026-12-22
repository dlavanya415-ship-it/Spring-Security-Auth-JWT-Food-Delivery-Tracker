package com.deliverytracker.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "tracker")
public class TrackerProperties {

    private String configPath = "config/tracker.config.json";
    private int datasetSize = 40000;
    private long randomSeed = 20260401L;
    private Pagination pagination = new Pagination();
    private Validation validation = new Validation();
    private Budgets budgets = new Budgets();

    public String getConfigPath() {
        return configPath;
    }

    public void setConfigPath(String configPath) {
        this.configPath = configPath;
    }

    public int getDatasetSize() {
        return datasetSize;
    }

    public void setDatasetSize(int datasetSize) {
        this.datasetSize = datasetSize;
    }

    public long getRandomSeed() {
        return randomSeed;
    }

    public void setRandomSeed(long randomSeed) {
        this.randomSeed = randomSeed;
    }

    public Pagination getPagination() {
        return pagination;
    }

    public void setPagination(Pagination pagination) {
        this.pagination = pagination;
    }

    public Validation getValidation() {
        return validation;
    }

    public void setValidation(Validation validation) {
        this.validation = validation;
    }

    public Budgets getBudgets() {
        return budgets;
    }

    public void setBudgets(Budgets budgets) {
        this.budgets = budgets;
    }

    public static class Pagination {
        private int defaultPageSize = 25;
        private int maxPageSize = 100;

        public int getDefaultPageSize() {
            return defaultPageSize;
        }

        public void setDefaultPageSize(int defaultPageSize) {
            this.defaultPageSize = defaultPageSize;
        }

        public int getMaxPageSize() {
            return maxPageSize;
        }

        public void setMaxPageSize(int maxPageSize) {
            this.maxPageSize = maxPageSize;
        }
    }

    public static class Validation {
        private int maxQueryLength = 80;

        public int getMaxQueryLength() {
            return maxQueryLength;
        }

        public void setMaxQueryLength(int maxQueryLength) {
            this.maxQueryLength = maxQueryLength;
        }
    }

    public static class Budgets {
        private long seedMs = 2500L;
        private long filterMs = 150L;
        private long pageMs = 50L;

        public long getSeedMs() {
            return seedMs;
        }

        public void setSeedMs(long seedMs) {
            this.seedMs = seedMs;
        }

        public long getFilterMs() {
            return filterMs;
        }

        public void setFilterMs(long filterMs) {
            this.filterMs = filterMs;
        }

        public long getPageMs() {
            return pageMs;
        }

        public void setPageMs(long pageMs) {
            this.pageMs = pageMs;
        }
    }
}
