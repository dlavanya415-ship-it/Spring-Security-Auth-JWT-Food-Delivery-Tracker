package com.deliverytracker.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.deliverytracker.config.TrackerConfig;
import com.deliverytracker.config.TrackerConfigLoader;
import com.deliverytracker.domain.DeliveryOrder;
import com.deliverytracker.domain.OrderPage;
import com.deliverytracker.domain.OrderQuery;
import com.deliverytracker.domain.OrderStatus;
import com.deliverytracker.exception.InvalidOrderQueryException;
import com.deliverytracker.exception.InvalidOrderQueryException.ErrorCode;
import com.deliverytracker.repository.DeliveryOrderRepository;
import java.nio.file.Path;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class DeliveryOrderServiceTest {

    @Mock
    private DeliveryOrderRepository repository;

    private TrackerConfig config;
    private DeliveryOrderService service;

    @BeforeEach
    void setUp() {
        config = TrackerConfigLoader.loadFromJson(Path.of("config/tracker.config.json"));
        service = new DeliveryOrderService(repository, config);
    }

    @Test
    @DisplayName("Rejects null OrderQuery upfront with zero repository calls")
    void rejectsNullQueryWithoutCallingRepository() {
        assertThatThrownBy(() -> service.searchOrders(null))
                .isInstanceOf(InvalidOrderQueryException.class)
                .extracting(ex -> ((InvalidOrderQueryException) ex).getErrorCode())
                .isEqualTo(ErrorCode.NULL_QUERY);

        verifyNoInteractions(repository);
    }

    @Test
    @DisplayName("Rejects blank and control-only required search text with zero repository calls")
    void rejectsBlankOrControlOnlyRequiredSearchWithoutCallingRepository() {
        OrderQuery controlOnly = OrderQuery.ofSearch(" \r\n\t\u0000 ", 0, 25);

        assertThatThrownBy(() -> service.searchOrders(controlOnly))
                .isInstanceOf(InvalidOrderQueryException.class)
                .extracting(ex -> ((InvalidOrderQueryException) ex).getErrorCode())
                .isEqualTo(ErrorCode.BLANK_QUERY);

        verifyNoInteractions(repository);
    }

    @Test
    @DisplayName("Rejects oversized search query (> maxQueryLength) with zero repository calls")
    void rejectsOversizedQueryWithoutCallingRepository() {
        String oversized = "a".repeat(config.maxQueryLength() + 1);
        OrderQuery query = new OrderQuery(oversized, null, null, 0, 25, false);

        assertThatThrownBy(() -> service.searchOrders(query))
                .isInstanceOf(InvalidOrderQueryException.class)
                .extracting(ex -> ((InvalidOrderQueryException) ex).getErrorCode())
                .isEqualTo(ErrorCode.OVERSIZED_QUERY);

        verifyNoInteractions(repository);
    }

    @Test
    @DisplayName("Rejects oversized city filter with zero repository calls")
    void rejectsOversizedCityWithoutCallingRepository() {
        String oversizedCity = "C".repeat(config.maxQueryLength() + 5);
        OrderQuery query = new OrderQuery("", null, oversizedCity, 0, 25, false);

        assertThatThrownBy(() -> service.searchOrders(query))
                .isInstanceOf(InvalidOrderQueryException.class)
                .extracting(ex -> ((InvalidOrderQueryException) ex).getErrorCode())
                .isEqualTo(ErrorCode.INVALID_CITY);

        verifyNoInteractions(repository);
    }

    @Test
    @DisplayName("Strips control characters and neutralizes CR/LF log injection before filtering")
    void stripsControlCharactersAndSanitizesForLogs() {
        List<DeliveryOrder> orders = List.of(
                sampleOrder("ORD-000001", "Maya Chen", "Saffron Kitchen", "Seattle", OrderStatus.DELIVERED),
                sampleOrder("ORD-000002", "Liam Patel", "Taco Sol", "Austin", OrderStatus.PREPARING)
        );
        when(repository.findAll()).thenReturn(orders);

        String dirtyInput = "Saffron\r\nKitchen\u0000\t";
        String logSafe = OrderQueryValidator.sanitizeForLog(dirtyInput);
        assertThat(logSafe).doesNotContain("\r", "\n", "\u0000", "\t");

        OrderPage result = service.searchOrders(new OrderQuery("Saffron\r\n\u0007", null, null, 0, 25));

        assertThat(result.sanitizedQuery()).isEqualTo("Saffron");
        assertThat(result.totalMatches()).isEqualTo(1);
        assertThat(result.items().get(0).orderId()).isEqualTo("ORD-000001");
        verify(repository, times(1)).findAll();
    }

    @Test
    @DisplayName("Handles null repository response safely and returns empty OrderPage")
    void handlesNullRepositoryResponse() {
        when(repository.findAll()).thenReturn(null);

        OrderPage page = service.searchOrders(new OrderQuery("Maya", null, null, 0, 25));

        assertThat(page.items()).isEmpty();
        assertThat(page.totalMatches()).isZero();
        assertThat(page.totalPages()).isZero();
        assertThat(page.elapsedNanos()).isGreaterThanOrEqualTo(0L);
        verify(repository, times(1)).findAll();
    }

    @Test
    @DisplayName("Handles empty repository response safely and reports non-negative elapsed time")
    void handlesEmptyRepositoryResponse() {
        when(repository.findAll()).thenReturn(List.of());

        OrderPage page = service.searchOrders(new OrderQuery("", OrderStatus.DELIVERED, null, 0, 25));

        assertThat(page.items()).isEmpty();
        assertThat(page.totalMatches()).isZero();
        assertThat(page.totalPages()).isZero();
        assertThat(page.elapsedMs()).isGreaterThanOrEqualTo(0.0);
        verify(repository, times(1)).findAll();
    }

    @Test
    @DisplayName("Clamps negative page to 0, non-positive pageSize to default, and huge pageSize to max")
    void clampsPageAndPageSize() {
        List<DeliveryOrder> orders = List.of(
                sampleOrder("ORD-000001", "Maya Chen", "Saffron Kitchen", "Seattle", OrderStatus.DELIVERED),
                sampleOrder("ORD-000002", "Noah Kim", "Noodle District", "Austin", OrderStatus.PREPARING)
        );
        when(repository.findAll()).thenReturn(orders);

        OrderPage defaultClamped = service.searchOrders(new OrderQuery("", null, null, -5, 0));
        assertThat(defaultClamped.page()).isZero();
        assertThat(defaultClamped.pageSize()).isEqualTo(config.defaultPageSize());

        OrderPage maxClamped = service.searchOrders(new OrderQuery("", null, null, -1, 9999));
        assertThat(maxClamped.page()).isZero();
        assertThat(maxClamped.pageSize()).isEqualTo(config.maxPageSize());
    }

    @Test
    @DisplayName("Returns empty slice for out-of-bounds pagination while preserving totalMatches and totalPages")
    void handlesOutOfBoundsPagination() {
        List<DeliveryOrder> orders = List.of(
                sampleOrder("ORD-000001", "Maya Chen", "Saffron Kitchen", "Seattle", OrderStatus.DELIVERED),
                sampleOrder("ORD-000002", "Noah Kim", "Noodle District", "Austin", OrderStatus.PREPARING),
                sampleOrder("ORD-000003", "Elena Garcia", "Taco Sol", "Chicago", OrderStatus.OUT_FOR_DELIVERY)
        );
        when(repository.findAll()).thenReturn(orders);

        OrderPage outOfBounds = service.searchOrders(new OrderQuery("", null, null, 5000, 2));

        assertThat(outOfBounds.items()).isEmpty();
        assertThat(outOfBounds.totalMatches()).isEqualTo(3);
        assertThat(outOfBounds.totalPages()).isEqualTo(2);
        assertThat(outOfBounds.page()).isEqualTo(5000);
        assertThat(outOfBounds.elapsedNanos()).isGreaterThanOrEqualTo(0L);
    }

    @Test
    @DisplayName("Filters accurately by status, city, and case-insensitive search term")
    void filtersByStatusCityAndSearchText() {
        List<DeliveryOrder> orders = List.of(
                sampleOrder("ORD-000001", "Maya Chen", "Saffron Kitchen", "Seattle", OrderStatus.DELIVERED),
                sampleOrder("ORD-000002", "Maya Chen", "Bistro Verde", "Austin", OrderStatus.DELIVERED),
                sampleOrder("ORD-000003", "Maya Chen", "Saffron Kitchen", "Seattle", OrderStatus.CANCELLED)
        );
        when(repository.findAll()).thenReturn(orders);

        OrderPage result = service.searchOrders(
                new OrderQuery("saffron", OrderStatus.DELIVERED, "seattle", 0, 10)
        );

        assertThat(result.totalMatches()).isEqualTo(1);
        assertThat(result.items().get(0).orderId()).isEqualTo("ORD-000001");
    }

    private static DeliveryOrder sampleOrder(
            String id,
            String customer,
            String restaurant,
            String city,
            OrderStatus status
    ) {
        return new DeliveryOrder(
                id,
                customer,
                restaurant,
                "Alex M.",
                city,
                status,
                2450,
                22,
                Instant.parse("2026-04-01T12:00:00Z")
        );
    }
}
