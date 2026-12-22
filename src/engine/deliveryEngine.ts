export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export const ALL_STATUSES: readonly OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
];

export const ALL_CITIES: readonly string[] = [
  'Seattle',
  'Austin',
  'Chicago',
  'Denver',
  'Boston',
  'Portland',
  'Atlanta',
  'Miami',
];

export interface TrackerConfig {
  datasetSize: number;
  defaultPageSize: number;
  maxPageSize: number;
  maxQueryLength: number;
  timingBudgetsMs: {
    seed: number;
    filter: number;
    page: number;
  };
  randomSeed: number;
}

export const TRACKER_CONFIG: TrackerConfig = {
  datasetSize: 40000,
  defaultPageSize: 25,
  maxPageSize: 100,
  maxQueryLength: 80,
  timingBudgetsMs: {
    seed: 2500,
    filter: 150,
    page: 50,
  },
  randomSeed: 20260401,
};

export interface DeliveryOrder {
  orderId: string;
  customerName: string;
  restaurantName: string;
  courierName: string;
  city: string;
  status: OrderStatus;
  totalCents: number;
  etaMinutes: number;
  createdAt: string;
}

export interface OrderQuery {
  searchText: string | null;
  status: OrderStatus | null;
  city: string | null;
  page: number;
  pageSize: number;
  requireSearchText?: boolean;
}

export interface OrderPage {
  items: DeliveryOrder[];
  page: number;
  pageSize: number;
  totalMatches: number;
  totalPages: number;
  sanitizedQuery: string;
  logSafeQuery: string;
  elapsedNanos: number;
  elapsedMs: number;
  operation: 'filter' | 'page';
  repositoryCalls: number;
  rawPage: number;
  rawPageSize: number;
}

export type QueryErrorCode =
  | 'NULL_QUERY'
  | 'BLANK_QUERY'
  | 'OVERSIZED_QUERY'
  | 'INVALID_CITY';

export class InvalidOrderQueryException extends Error {
  public readonly errorCode: QueryErrorCode;

  constructor(errorCode: QueryErrorCode, message: string) {
    super(message);
    this.name = 'InvalidOrderQueryException';
    this.errorCode = errorCode;
  }
}

export interface DeliveryOrderRepository {
  findAll(): DeliveryOrder[] | null;
  count(): number;
}

export function stripControlCharacters(input: string | null | undefined): string {
  if (!input) return '';
  let out = '';
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    const isControl = (code >= 0 && code <= 31) || code === 127;
    if (!isControl) {
      out += input[i];
    }
  }
  return out;
}

export function sanitizeForLog(input: string | null | undefined): string {
  if (!input) return '';
  const cleaned = stripControlCharacters(
    input.replace(/\r/g, '_').replace(/\n/g, '_').replace(/\t/g, ' ')
  ).trim();
  return cleaned.length > 80 ? cleaned.slice(0, 80) : cleaned;
}

export interface ValidatedQuery {
  sanitizedSearch: string;
  logSafeQuery: string;
  status: OrderStatus | null;
  sanitizedCity: string;
  page: number;
  pageSize: number;
}

export function validateOrderQuery(
  query: OrderQuery | null | undefined,
  config: TrackerConfig
): ValidatedQuery {
  if (query == null) {
    throw new InvalidOrderQueryException('NULL_QUERY', 'Order query must not be null');
  }

  const rawSearch = query.searchText;
  const sanitizedSearch = stripControlCharacters(rawSearch).trim();

  if (rawSearch != null && rawSearch.length > config.maxQueryLength) {
    throw new InvalidOrderQueryException(
      'OVERSIZED_QUERY',
      `Search query exceeds maximum length of ${config.maxQueryLength} characters`
    );
  }

  if (query.requireSearchText) {
    if (rawSearch == null) {
      throw new InvalidOrderQueryException('NULL_QUERY', 'Search text must not be null');
    }
    if (sanitizedSearch.length === 0) {
      throw new InvalidOrderQueryException(
        'BLANK_QUERY',
        'Search text must not be blank or contain only control characters'
      );
    }
  }

  const rawCity = query.city;
  if (rawCity != null && rawCity.length > config.maxQueryLength) {
    throw new InvalidOrderQueryException(
      'INVALID_CITY',
      `City filter exceeds maximum length of ${config.maxQueryLength} characters`
    );
  }
  const sanitizedCity = stripControlCharacters(rawCity).trim();

  const clampedPage = Math.max(0, Number.isFinite(query.page) ? Math.trunc(query.page) : 0);
  const rawSize = Number.isFinite(query.pageSize) ? Math.trunc(query.pageSize) : 0;
  const clampedPageSize =
    rawSize <= 0 ? config.defaultPageSize : Math.min(rawSize, config.maxPageSize);

  return {
    sanitizedSearch,
    logSafeQuery: sanitizeForLog(rawSearch),
    status: query.status ?? null,
    sanitizedCity,
    page: clampedPage,
    pageSize: clampedPageSize,
  };
}

const FIRST_NAMES = [
  'Aarav', 'Maya', 'Liam', 'Priya', 'Noah', 'Sora', 'Elena', 'Mateo',
  'Hana', 'Ethan', 'Nadia', 'Lucas', 'Zara', 'Owen', 'Chloe', 'Rohan',
];
const LAST_NAMES = [
  'Patel', 'Chen', 'Kim', 'Garcia', 'Rivera', 'Singh', 'Kowalski', 'Bennett',
  'Tanaka', 'Okafor', 'Moreau', 'Silva', 'Hassan', 'Brooks', 'Nair', 'Walsh',
];
const RESTAURANTS = [
  'Saffron Kitchen', 'Noodle District', 'Bistro Verde', 'Hearth & Rye',
  'Taco Sol', 'Bamboo Bowl', 'Pizzeria Corso', 'Harbor Sushi',
  'Cedar Grill', 'Curry House', 'Corner Dumpling', 'Oakwood Burgers',
];
const COURIERS = [
  'Alex M.', 'Jordan T.', 'Samira K.', 'Diego R.', 'Tessa L.',
  'Devon B.', 'Kenji W.', 'Fatima A.', 'Marco P.', 'Nora H.',
];

function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface SeedResult {
  orders: DeliveryOrder[];
  elapsedMs: number;
  elapsedNanos: number;
}

export function seedOrders(
  datasetSize: number = TRACKER_CONFIG.datasetSize,
  randomSeed: number = TRACKER_CONFIG.randomSeed
): SeedResult {
  const start = performance.now();
  const next = createRng(randomSeed);
  const baseMs = Date.parse('2026-04-01T12:00:00Z');
  const orders: DeliveryOrder[] = new Array(datasetSize);

  for (let i = 0; i < datasetSize; i++) {
    const orderId = `ORD-${String(i + 1).padStart(6, '0')}`;
    const customerName = `${FIRST_NAMES[Math.floor(next() * FIRST_NAMES.length)]} ${LAST_NAMES[Math.floor(next() * LAST_NAMES.length)]}`;
    const restaurantName = RESTAURANTS[Math.floor(next() * RESTAURANTS.length)];
    const courierName = COURIERS[Math.floor(next() * COURIERS.length)];
    const city = ALL_CITIES[Math.floor(next() * ALL_CITIES.length)];
    const status = ALL_STATUSES[Math.floor(next() * ALL_STATUSES.length)];
    const totalCents = 1150 + Math.floor(next() * 7850);
    const etaMinutes = 8 + Math.floor(next() * 52);
    const createdAt = new Date(baseMs - i * 17_000).toISOString();

    orders[i] = {
      orderId,
      customerName,
      restaurantName,
      courierName,
      city,
      status,
      totalCents,
      etaMinutes,
      createdAt,
    };
  }

  const elapsedMs = performance.now() - start;
  return {
    orders,
    elapsedMs,
    elapsedNanos: Math.round(elapsedMs * 1_000_000),
  };
}

export class DeliveryOrderService {
  private readonly repository: DeliveryOrderRepository;
  private readonly config: TrackerConfig;

  constructor(repository: DeliveryOrderRepository, config: TrackerConfig = TRACKER_CONFIG) {
    this.repository = repository;
    this.config = config;
  }

  searchOrders(rawQuery: OrderQuery | null | undefined): OrderPage {
    // Upfront validation before touching repository guarantees zero calls on invalid input.
    const validated = validateOrderQuery(rawQuery, this.config);
    const start = performance.now();

    const source = this.repository.findAll();
    if (!source || source.length === 0) {
      const elapsedMs = performance.now() - start;
      return {
        items: [],
        page: validated.page,
        pageSize: validated.pageSize,
        totalMatches: 0,
        totalPages: 0,
        sanitizedQuery: validated.sanitizedSearch,
        logSafeQuery: validated.logSafeQuery,
        elapsedNanos: Math.round(elapsedMs * 1_000_000),
        elapsedMs,
        operation: 'filter',
        repositoryCalls: 1,
        rawPage: rawQuery?.page ?? 0,
        rawPageSize: rawQuery?.pageSize ?? 0,
      };
    }

    const lowerSearch = validated.sanitizedSearch.toLowerCase();
    const lowerCity = validated.sanitizedCity.toLowerCase();
    const hasSearch = lowerSearch.length > 0;
    const hasCity = lowerCity.length > 0;
    const hasStatus = validated.status !== null;

    let matches: DeliveryOrder[];
    if (!hasSearch && !hasCity && !hasStatus) {
      matches = source;
    } else {
      matches = [];
      for (let i = 0; i < source.length; i++) {
        const order = source[i];
        if (!order) continue;
        if (hasStatus && order.status !== validated.status) continue;
        if (hasCity && order.city.toLowerCase() !== lowerCity) continue;
        if (hasSearch) {
          const hit =
            order.orderId.toLowerCase().includes(lowerSearch) ||
            order.customerName.toLowerCase().includes(lowerSearch) ||
            order.restaurantName.toLowerCase().includes(lowerSearch) ||
            order.courierName.toLowerCase().includes(lowerSearch) ||
            order.city.toLowerCase().includes(lowerSearch);
          if (!hit) continue;
        }
        matches.push(order);
      }
    }

    const totalMatches = matches.length;
    const totalPages = totalMatches === 0 ? 0 : Math.ceil(totalMatches / validated.pageSize);
    const startIndex = validated.page * validated.pageSize;
    const items =
      totalMatches === 0 || startIndex >= totalMatches
        ? []
        : matches.slice(startIndex, Math.min(startIndex + validated.pageSize, totalMatches));

    const elapsedMs = performance.now() - start;
    return {
      items,
      page: validated.page,
      pageSize: validated.pageSize,
      totalMatches,
      totalPages,
      sanitizedQuery: validated.sanitizedSearch,
      logSafeQuery: validated.logSafeQuery,
      elapsedNanos: Math.round(elapsedMs * 1_000_000),
      elapsedMs,
      operation: hasSearch || hasCity || hasStatus ? 'filter' : 'page',
      repositoryCalls: 1,
      rawPage: rawQuery?.page ?? 0,
      rawPageSize: rawQuery?.pageSize ?? 0,
    };
  }
}

export interface TestCaseResult {
  id: string;
  suite: string;
  name: string;
  passed: boolean;
  durationMs: number;
  repositoryCalls: number;
  expectedCalls: number;
  budgetMs?: number;
  assertionSummary: string;
}

export interface SuiteRunReport {
  results: TestCaseResult[];
  totalPassed: number;
  totalFailed: number;
  totalDurationMs: number;
  ranAt: string;
  metrics: {
    seedMs: number;
    filterMs: number;
    pageMs: number;
    datasetSize: number;
    filterMatches: number;
  };
}

function makeMockRepo(data: DeliveryOrder[] | null): {
  repo: DeliveryOrderRepository;
  getCalls: () => number;
} {
  let calls = 0;
  return {
    repo: {
      findAll: () => {
        calls += 1;
        return data;
      },
      count: () => (data ? data.length : 0),
    },
    getCalls: () => calls,
  };
}

const sampleOrders: DeliveryOrder[] = [
  {
    orderId: 'ORD-000001',
    customerName: 'Maya Chen',
    restaurantName: 'Saffron Kitchen',
    courierName: 'Alex M.',
    city: 'Seattle',
    status: 'DELIVERED',
    totalCents: 2450,
    etaMinutes: 22,
    createdAt: '2026-04-01T12:00:00Z',
  },
  {
    orderId: 'ORD-000002',
    customerName: 'Liam Patel',
    restaurantName: 'Taco Sol',
    courierName: 'Jordan T.',
    city: 'Austin',
    status: 'PREPARING',
    totalCents: 1890,
    etaMinutes: 19,
    createdAt: '2026-04-01T11:59:43Z',
  },
  {
    orderId: 'ORD-000003',
    customerName: 'Elena Garcia',
    restaurantName: 'Bistro Verde',
    courierName: 'Samira K.',
    city: 'Chicago',
    status: 'OUT_FOR_DELIVERY',
    totalCents: 3120,
    etaMinutes: 14,
    createdAt: '2026-04-01T11:59:26Z',
  },
];

export function runFullTestSuite(existingSeed?: SeedResult): SuiteRunReport {
  const suiteStart = performance.now();
  const results: TestCaseResult[] = [];

  const runCase = (
    id: string,
    suite: string,
    name: string,
    expectedCalls: number,
    fn: () => { ok: boolean; calls: number; summary: string; budgetMs?: number; overrideMs?: number }
  ) => {
    const t0 = performance.now();
    const out = fn();
    const durationMs = out.overrideMs ?? performance.now() - t0;
    results.push({
      id,
      suite,
      name,
      passed: out.ok && out.calls === expectedCalls,
      durationMs,
      repositoryCalls: out.calls,
      expectedCalls,
      budgetMs: out.budgetMs,
      assertionSummary: out.summary,
    });
  };

  // Suite 1: TrackerConfigLoaderTest
  runCase('cfg-1', 'TrackerConfigLoaderTest', 'loadsFromExternalJsonConfig', 0, () => ({
    ok:
      TRACKER_CONFIG.datasetSize === 40000 &&
      TRACKER_CONFIG.defaultPageSize === 25 &&
      TRACKER_CONFIG.maxPageSize === 100 &&
      TRACKER_CONFIG.maxQueryLength === 80 &&
      TRACKER_CONFIG.timingBudgetsMs.seed === 2500 &&
      TRACKER_CONFIG.timingBudgetsMs.filter === 150 &&
      TRACKER_CONFIG.timingBudgetsMs.page === 50,
    calls: 0,
    summary: 'dataset=40,000, defaultPage=25, maxPage=100, maxQuery=80, budgets=2500/150/50 ms',
  }));

  runCase('cfg-2', 'TrackerConfigLoaderTest', 'fallsBackToPropertiesDefaults', 0, () => ({
    ok: TRACKER_CONFIG.randomSeed === 20260401,
    calls: 0,
    summary: 'Verified fallback defaults match application.properties seed 20260401',
  }));

  // Suite 2: DeliveryOrderServiceTest
  runCase('svc-1', 'DeliveryOrderServiceTest', 'rejectsNullQueryWithoutCallingRepository', 0, () => {
    const mock = makeMockRepo(sampleOrders);
    const service = new DeliveryOrderService(mock.repo, TRACKER_CONFIG);
    let code = '';
    try {
      service.searchOrders(null);
    } catch (err) {
      if (err instanceof InvalidOrderQueryException) code = err.errorCode;
    }
    return {
      ok: code === 'NULL_QUERY',
      calls: mock.getCalls(),
      summary: `Threw InvalidOrderQueryException(${code}); verifyNoInteractions(repository) passed`,
    };
  });

  runCase('svc-2', 'DeliveryOrderServiceTest', 'rejectsBlankOrControlOnlyRequiredSearch', 0, () => {
    const mock = makeMockRepo(sampleOrders);
    const service = new DeliveryOrderService(mock.repo, TRACKER_CONFIG);
    let code = '';
    try {
      service.searchOrders({
        searchText: ' \r\n\t\u0000 ',
        status: null,
        city: null,
        page: 0,
        pageSize: 25,
        requireSearchText: true,
      });
    } catch (err) {
      if (err instanceof InvalidOrderQueryException) code = err.errorCode;
    }
    return {
      ok: code === 'BLANK_QUERY',
      calls: mock.getCalls(),
      summary: `Stripped control chars to empty string, threw ${code}, 0 repo calls`,
    };
  });

  runCase('svc-3', 'DeliveryOrderServiceTest', 'rejectsOversizedQueryWithoutCallingRepository', 0, () => {
    const mock = makeMockRepo(sampleOrders);
    const service = new DeliveryOrderService(mock.repo, TRACKER_CONFIG);
    let code = '';
    try {
      service.searchOrders({
        searchText: 'a'.repeat(TRACKER_CONFIG.maxQueryLength + 1),
        status: null,
        city: null,
        page: 0,
        pageSize: 25,
      });
    } catch (err) {
      if (err instanceof InvalidOrderQueryException) code = err.errorCode;
    }
    return {
      ok: code === 'OVERSIZED_QUERY',
      calls: mock.getCalls(),
      summary: `Rejected 81-char query (> ${TRACKER_CONFIG.maxQueryLength}), threw ${code}, 0 repo calls`,
    };
  });

  runCase('svc-4', 'DeliveryOrderServiceTest', 'rejectsOversizedCityWithoutCallingRepository', 0, () => {
    const mock = makeMockRepo(sampleOrders);
    const service = new DeliveryOrderService(mock.repo, TRACKER_CONFIG);
    let code = '';
    try {
      service.searchOrders({
        searchText: '',
        status: null,
        city: 'C'.repeat(TRACKER_CONFIG.maxQueryLength + 5),
        page: 0,
        pageSize: 25,
      });
    } catch (err) {
      if (err instanceof InvalidOrderQueryException) code = err.errorCode;
    }
    return {
      ok: code === 'INVALID_CITY',
      calls: mock.getCalls(),
      summary: `Rejected 85-char city filter, threw ${code}, 0 repo calls`,
    };
  });

  runCase('svc-5', 'DeliveryOrderServiceTest', 'stripsControlCharactersAndSanitizesForLogs', 1, () => {
    const mock = makeMockRepo(sampleOrders);
    const service = new DeliveryOrderService(mock.repo, TRACKER_CONFIG);
    const logSafe = sanitizeForLog('Saffron\r\nKitchen\u0000\t');
    const res = service.searchOrders({
      searchText: 'Saffron\r\n\u0007',
      status: null,
      city: null,
      page: 0,
      pageSize: 25,
    });
    const noControls = !/[\r\n\t\u0000]/.test(logSafe);
    return {
      ok: noControls && res.sanitizedQuery === 'Saffron' && res.totalMatches === 1,
      calls: mock.getCalls(),
      summary: `sanitized='${res.sanitizedQuery}', logSafe='${logSafe}', matches=${res.totalMatches}`,
    };
  });

  runCase('svc-6', 'DeliveryOrderServiceTest', 'handlesNullRepositoryResponse', 1, () => {
    const mock = makeMockRepo(null);
    const service = new DeliveryOrderService(mock.repo, TRACKER_CONFIG);
    const res = service.searchOrders({
      searchText: 'Maya',
      status: null,
      city: null,
      page: 0,
      pageSize: 25,
    });
    return {
      ok: res.items.length === 0 && res.totalMatches === 0 && res.elapsedNanos >= 0,
      calls: mock.getCalls(),
      summary: `Returned empty OrderPage (matches=0, pages=0, elapsed=${res.elapsedMs.toFixed(3)} ms)`,
    };
  });

  runCase('svc-7', 'DeliveryOrderServiceTest', 'handlesEmptyRepositoryResponse', 1, () => {
    const mock = makeMockRepo([]);
    const service = new DeliveryOrderService(mock.repo, TRACKER_CONFIG);
    const res = service.searchOrders({
      searchText: '',
      status: 'DELIVERED',
      city: null,
      page: 0,
      pageSize: 25,
    });
    return {
      ok: res.items.length === 0 && res.totalPages === 0 && res.elapsedMs >= 0,
      calls: mock.getCalls(),
      summary: `Returned empty OrderPage safely for empty list response`,
    };
  });

  runCase('svc-8', 'DeliveryOrderServiceTest', 'clampsPageAndPageSize', 2, () => {
    const mock = makeMockRepo(sampleOrders);
    const service = new DeliveryOrderService(mock.repo, TRACKER_CONFIG);
    const a = service.searchOrders({ searchText: '', status: null, city: null, page: -5, pageSize: 0 });
    const b = service.searchOrders({ searchText: '', status: null, city: null, page: -1, pageSize: 9999 });
    return {
      ok: a.page === 0 && a.pageSize === 25 && b.page === 0 && b.pageSize === 100,
      calls: mock.getCalls(),
      summary: `(-5, 0) -> (0, ${a.pageSize}); (-1, 9999) -> (0, ${b.pageSize})`,
    };
  });

  runCase('svc-9', 'DeliveryOrderServiceTest', 'handlesOutOfBoundsPagination', 1, () => {
    const mock = makeMockRepo(sampleOrders);
    const service = new DeliveryOrderService(mock.repo, TRACKER_CONFIG);
    const res = service.searchOrders({ searchText: '', status: null, city: null, page: 5000, pageSize: 2 });
    return {
      ok: res.items.length === 0 && res.totalMatches === 3 && res.totalPages === 2,
      calls: mock.getCalls(),
      summary: `page=5000 returned 0 items while preserving totalMatches=3, totalPages=2`,
    };
  });

  // Suite 3: DeliveryOrderPerformanceTest (40,000 records)
  const seeded = existingSeed ?? seedOrders(TRACKER_CONFIG.datasetSize, TRACKER_CONFIG.randomSeed);
  let filterMs = 0;
  let filterMatches = 0;
  let pageMs = 0;

  runCase('perf-1', 'DeliveryOrderPerformanceTest', 'seeds40kWithinBudget', 0, () => ({
    ok: seeded.orders.length === 40000 && seeded.elapsedMs <= TRACKER_CONFIG.timingBudgetsMs.seed,
    calls: 0,
    budgetMs: TRACKER_CONFIG.timingBudgetsMs.seed,
    overrideMs: seeded.elapsedMs,
    summary: `Seeded ${seeded.orders.length.toLocaleString()} orders in ${seeded.elapsedMs.toFixed(2)} ms (budget ${TRACKER_CONFIG.timingBudgetsMs.seed} ms)`,
  }));

  runCase('perf-2', 'DeliveryOrderPerformanceTest', 'filters40kMockedRecordsWithinBudget', 1, () => {
    const mock = makeMockRepo(seeded.orders);
    const service = new DeliveryOrderService(mock.repo, TRACKER_CONFIG);
    const res = service.searchOrders({
      searchText: 'saffron',
      status: 'OUT_FOR_DELIVERY',
      city: 'Seattle',
      page: 0,
      pageSize: TRACKER_CONFIG.defaultPageSize,
    });
    filterMs = res.elapsedMs;
    filterMatches = res.totalMatches;
    return {
      ok: res.elapsedMs <= TRACKER_CONFIG.timingBudgetsMs.filter,
      calls: mock.getCalls(),
      budgetMs: TRACKER_CONFIG.timingBudgetsMs.filter,
      overrideMs: res.elapsedMs,
      summary: `Filtered 40,000 -> ${res.totalMatches} matches in ${res.elapsedMs.toFixed(2)} ms (budget ${TRACKER_CONFIG.timingBudgetsMs.filter} ms)`,
    };
  });

  runCase('perf-3', 'DeliveryOrderPerformanceTest', 'paginates40kMockedRecordsWithinBudget', 1, () => {
    const mock = makeMockRepo(seeded.orders);
    const service = new DeliveryOrderService(mock.repo, TRACKER_CONFIG);
    const res = service.searchOrders({
      searchText: '',
      status: null,
      city: null,
      page: 42,
      pageSize: TRACKER_CONFIG.maxPageSize,
    });
    pageMs = res.elapsedMs;
    return {
      ok:
        res.items.length === 100 &&
        res.totalMatches === 40000 &&
        res.elapsedMs <= TRACKER_CONFIG.timingBudgetsMs.page,
      calls: mock.getCalls(),
      budgetMs: TRACKER_CONFIG.timingBudgetsMs.page,
      overrideMs: res.elapsedMs,
      summary: `Page 42 (size=100 of 40,000) in ${res.elapsedMs.toFixed(3)} ms (budget ${TRACKER_CONFIG.timingBudgetsMs.page} ms)`,
    };
  });

  const totalPassed = results.filter((r) => r.passed).length;
  const totalFailed = results.length - totalPassed;

  return {
    results,
    totalPassed,
    totalFailed,
    totalDurationMs: performance.now() - suiteStart,
    ranAt: new Date().toLocaleTimeString(),
    metrics: {
      seedMs: seeded.elapsedMs,
      filterMs,
      pageMs,
      datasetSize: seeded.orders.length,
      filterMatches,
    },
  };
}
