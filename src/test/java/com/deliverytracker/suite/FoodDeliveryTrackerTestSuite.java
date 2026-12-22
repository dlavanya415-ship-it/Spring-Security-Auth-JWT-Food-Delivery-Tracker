package com.deliverytracker.suite;

import com.deliverytracker.config.TrackerConfigLoaderTest;
import com.deliverytracker.service.DeliveryOrderPerformanceTest;
import com.deliverytracker.service.DeliveryOrderServiceTest;
import org.junit.platform.suite.api.SelectClasses;
import org.junit.platform.suite.api.Suite;
import org.junit.platform.suite.api.SuiteDisplayName;

@Suite
@SuiteDisplayName("Food Delivery Tracker — Level 20 JUnit 5 & Mockito Suite")
@SelectClasses({
        TrackerConfigLoaderTest.class,
        DeliveryOrderServiceTest.class,
        DeliveryOrderPerformanceTest.class
})
public class FoodDeliveryTrackerTestSuite {
}
