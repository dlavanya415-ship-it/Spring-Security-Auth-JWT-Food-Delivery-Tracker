package com.deliverytracker.repository;

import com.deliverytracker.domain.DeliveryOrder;
import com.deliverytracker.domain.OrderStatus;
import java.util.List;

public interface DeliveryOrderRepository {

    List<DeliveryOrder> findAll();

    List<DeliveryOrder> findByStatus(OrderStatus status);

    int count();
}
