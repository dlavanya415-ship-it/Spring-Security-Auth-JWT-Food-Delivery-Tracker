package com.deliverytracker.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.file.Path;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class TrackerConfigLoaderTest {

    @Test
    @DisplayName("Loads datasetSize, pagination bounds, query limit, and budgets from config/tracker.config.json")
    void loadsFromExternalJsonConfig() {
        TrackerConfig config = TrackerConfigLoader.loadFromJson(Path.of("config/tracker.config.json"));

        assertThat(config.datasetSize()).isEqualTo(40_000);
        assertThat(config.defaultPageSize()).isEqualTo(25);
        assertThat(config.maxPageSize()).isEqualTo(100);
        assertThat(config.maxQueryLength()).isEqualTo(80);
        assertThat(config.seedBudgetMs()).isEqualTo(2500L);
        assertThat(config.filterBudgetMs()).isEqualTo(150L);
        assertThat(config.pageBudgetMs()).isEqualTo(50L);
    }

    @Test
    @DisplayName("Falls back to TrackerProperties when JSON file path does not exist")
    void fallsBackToPropertiesDefaults() {
        TrackerProperties properties = new TrackerProperties();
        properties.setConfigPath("config/does-not-exist.json");
        properties.setDatasetSize(40_000);

        TrackerConfig config = TrackerConfigLoader.load(properties);

        assertThat(config.datasetSize()).isEqualTo(40_000);
        assertThat(config.defaultPageSize()).isEqualTo(25);
        assertThat(config.maxPageSize()).isEqualTo(100);
    }
}
