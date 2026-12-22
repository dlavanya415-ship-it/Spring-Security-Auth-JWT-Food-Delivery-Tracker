package com.deliverytracker.service;

import com.deliverytracker.config.TrackerConfig;
import com.deliverytracker.domain.DeliveryOrder;
import com.deliverytracker.domain.OrderPage;
import com.deliverytracker.domain.OrderQuery;
import com.deliverytracker.repository.DeliveryOrderRepository;
import com.deliverytracker.service.OrderQueryValidator.ValidatedQuery;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class DeliveryOrderService {

    private static final Logger LOG = LoggerFactory.getLogger(DeliveryOrderService.class);

    private final DeliveryOrderRepository repository;
    private final TrackerConfig config;
    private final OrderQueryValidator validator;

    public DeliveryOrderService(DeliveryOrderRepository repository, TrackerConfig config) {
        this.repository = repository;
        this.config = config;
        this.validator = new OrderQueryValidator(config);
    }

    public OrderPage searchOrders(OrderQuery rawQuery) {
        // Validate upfront BEFORE touching the repository so invalid inputs trigger zero repository calls.
        ValidatedQuery validated = validator.validate(rawQuery);
        long startNanos = System.nanoTime();

        List<DeliveryOrder> source = repository.findAll();
        if (source == null || source.isEmpty()) {
            long elapsedNanos = System.nanoTime() - startNanos;
            LOG.info("Search returned 0 records in {} ms (query='{}')",
                    formatMs(elapsedNanos),
                    OrderQueryValidator.sanitizeForLog(validated.sanitizedSearch()));
            return OrderPage.empty(
                    validated.page(),
                    validated.pageSize(),
                    validated.sanitizedSearch(),
                    elapsedNanos,
                    "filter"
            );
        }

        String lowerSearch = validated.sanitizedSearch().toLowerCase(Locale.ROOT);
        String lowerCity = validated.sanitizedCity().toLowerCase(Locale.ROOT);
        boolean hasSearch = validated.hasSearch();
        boolean hasCity = validated.hasCity();

        List<DeliveryOrder> matches;
        if (!hasSearch && !hasCity && validated.status() == null) {
            matches = source;
        } else {
            matches = new ArrayList<>();
            for (DeliveryOrder order : source) {
                if (order == null) {
                    continue;
                }
                if (validated.status() != null && order.status() != validated.status()) {
                    continue;
                }
                if (hasCity && !order.city().toLowerCase(Locale.ROOT).equals(lowerCity)) {
                    continue;
                }
                if (hasSearch && !matchesText(order, lowerSearch)) {
                    continue;
                }
                matches.add(order);
            }
        }

        OrderPage page = paginateInternal(
                matches,
                validated.page(),
                validated.pageSize(),
                validated.sanitizedSearch(),
                startNanos,
                hasSearch || hasCity || validated.status() != null ? "filter" : "page"
        );

        LOG.info("Order query completed: op={}, matches={}, page={}/{}, elapsedMs={}, query='{}'",
                page.operation(),
                page.totalMatches(),
                page.page(),
                page.totalPages(),
                String.format(Locale.ROOT, "%.3f", page.elapsedMs()),
                OrderQueryValidator.sanitizeForLog(validated.sanitizedSearch()));

        return page;
    }

    public OrderPage paginatePage(int page, int pageSize) {
        return searchOrders(new OrderQuery("", null, null, page, pageSize, false));
    }

    public TrackerConfig getConfig() {
        return config;
    }

    private static boolean matchesText(DeliveryOrder order, String lowerSearch) {
        return order.orderId().toLowerCase(Locale.ROOT).contains(lowerSearch)
                || order.customerName().toLowerCase(Locale.ROOT).contains(lowerSearch)
                || order.restaurantName().toLowerCase(Locale.ROOT).contains(lowerSearch)
                || order.courierName().toLowerCase(Locale.ROOT).contains(lowerSearch)
                || order.city().toLowerCase(Locale.ROOT).contains(lowerSearch);
    }

    private static OrderPage paginateInternal(
            List<DeliveryOrder> matches,
            int page,
            int pageSize,
            String sanitizedQuery,
            long startNanos,
            String operation
    ) {
        int totalMatches = matches.size();
        int totalPages = totalMatches == 0 ? 0 : (int) Math.ceil((double) totalMatches / pageSize);
        long startIndexLong = (long) page * (long) pageSize;

        List<DeliveryOrder> slice;
        if (totalMatches == 0 || startIndexLong >= totalMatches) {
            slice = List.of();
        } else {
            int startIndex = (int) startIndexLong;
            int endIndex = Math.min(startIndex + pageSize, totalMatches);
            slice = List.copyOf(matches.subList(startIndex, endIndex));
        }

        long elapsedNanos = System.nanoTime() - startNanos;
        return new OrderPage(
                slice,
                page,
                pageSize,
                totalMatches,
                totalPages,
                sanitizedQuery,
                elapsedNanos,
                elapsedNanos / 1_000_000.0,
                operation
        );
    }

    private static String formatMs(long elapsedNanos) {
        return String.format(Locale.ROOT, "%.3f", elapsedNanos / 1_000_000.0);
    }
}
