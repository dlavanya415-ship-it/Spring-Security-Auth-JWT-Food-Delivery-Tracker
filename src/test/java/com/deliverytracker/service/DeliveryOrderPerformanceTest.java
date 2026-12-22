package com.deliverytracker.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.deliverytracker.config.TrackerConfig;
import com.deliverytracker.config.TrackerConfigLoader;
import com.deliverytracker.domain.OrderPage;
import com.deliverytracker.domain.OrderQuery;
import com.deliverytracker.domain.OrderStatus;
import com.deliverytracker.repository.DeliveryOrderRepository;
import com.deliverytracker.seed.DeliveryOrderSeeder;
import java.nio.file.Path;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@Tag("perf")
@ExtendWith(MockitoExtension.class)
class DeliveryOrderPerformanceTest {

    private static TrackerConfig config;
    private static DeliveryOrderSeeder.SeedResult seeded;

    @Mock
    private DeliveryOrderRepository repository;

    @BeforeAll
    static void seedDatasetOnce() {
        config = TrackerConfigLoader.loadFromJson(Path.of("config/tracker.config.json"));
        DeliveryOrderSeeder seeder = new DeliveryOrderSeeder();
        seeded = seeder.seed(config.datasetSize(), config.randomSeed());
        System.out.printf(
                "[PERF] Seeded %d orders in %.3f ms (budget: %d ms)%n",
                seeded.orders().size(),
                seeded.elapsedMs(),
                config.seedBudgetMs()
        );
    }

    @Test
    @DisplayName("Seeds 40,000 delivery records within configured seed timing budget")
    void seeds40kWithinBudget() {
        assertThat(seeded.orders()).hasSize(config.datasetSize());
        assertThat(seeded.elapsedMs())
                .as("Seed elapsed ms must stay within budget")
                .isLessThanOrEqualTo(config.seedBudgetMs());
    }

    @Test
    @DisplayName("Filters 40,000 mocked delivery records within configured filter timing budget")
    void filters40kMockedRecordsWithinBudget() {
        when(repository.findAll()).thenReturn(seeded.orders());
        DeliveryOrderService service = new DeliveryOrderService(repository, config);

        OrderPage result = service.searchOrders(
                new OrderQuery("saffron", OrderStatus.OUT_FOR_DELIVERY, "Seattle", 0, config.defaultPageSize())
        );

        System.out.printf(
                "[PERF] Filtered %d -> %d matches in %.3f ms (budget: %d ms)%n",
                config.datasetSize(),
                result.totalMatches(),
                result.elapsedMs(),
                config.filterBudgetMs()
        );

        assertThat(result.items().size()).isLessThanOrEqualTo(config.defaultPageSize());
        assertThat(result.elapsedMs())
                .as("Filter elapsed ms must stay within budget")
                .isLessThanOrEqualTo(config.filterBudgetMs());
        verify(repository, times(1)).findAll();
    }

    @Test
    @DisplayName("Paginates 40,000 mocked delivery records within configured page timing budget")
    void paginates40kMockedRecordsWithinBudget() {
        when(repository.findAll()).thenReturn(seeded.orders());
        DeliveryOrderService service = new DeliveryOrderService(repository, config);

        OrderPage page = service.paginatePage(42, config.maxPageSize());

        System.out.printf(
                "[PERF] Paginated page %d (size=%d, total=%d) in %.3f ms (budget: %d ms)%n",
                page.page(),
                page.pageSize(),
                page.totalMatches(),
                page.elapsedMs(),
                config.pageBudgetMs()
        );

        assertThat(page.items()).hasSize(config.maxPageSize());
        assertThat(page.totalMatches()).isEqualTo(config.datasetSize());
        assertThat(page.elapsedMs())
                .as("Page elapsed ms must stay within budget")
                .isLessThanOrEqualTo(config.pageBudgetMs());
        verify(repository, times(1)).findAll();
    }
}
