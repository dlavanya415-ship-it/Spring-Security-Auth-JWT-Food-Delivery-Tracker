package com.deliverytracker.repository;

import com.deliverytracker.domain.DeliveryOrder;
import com.deliverytracker.domain.OrderStatus;
import java.util.ArrayList;
import java.util.List;

public class InMemoryDeliveryOrderRepository implements DeliveryOrderRepository {

    private final List<DeliveryOrder> orders;
    private final long seedElapsedNanos;

    public InMemoryDeliveryOrderRepository(List<DeliveryOrder> orders, long seedElapsedNanos) {
        this.orders = orders == null ? List.of() : List.copyOf(orders);
        this.seedElapsedNanos = seedElapsedNanos;
    }

    @Override
    public List<DeliveryOrder> findAll() {
        return orders;
    }

    @Override
    public List<DeliveryOrder> findByStatus(OrderStatus status) {
        if (status == null) {
            return orders;
        }
        List<DeliveryOrder> matches = new ArrayList<>();
        for (DeliveryOrder order : orders) {
            if (order.status() == status) {
                matches.add(order);
            }
        }
        return List.copyOf(matches);
    }

    @Override
    public int count() {
        return orders.size();
    }

    public long getSeedElapsedNanos() {
        return seedElapsedNanos;
    }
}
