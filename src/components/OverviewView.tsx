import React from 'react';
import { ArrowRight, Play } from 'lucide-react';
import { SuiteRunReport, TRACKER_CONFIG } from '../engine/deliveryEngine';

interface OverviewViewProps {
  report: SuiteRunReport;
  onRunSuite: () => void;
  onNavigate: (tab: 'suite' | 'sandbox' | 'files' | 'security') => void;
  isRunning: boolean;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  report,
  onRunSuite,
  onNavigate,
  isRunning,
}) => {
  const budgetRows = [
    {
      label: 'Seed 40,000 orders',
      measured: report.metrics.seedMs,
      budget: TRACKER_CONFIG.timingBudgetsMs.seed,
      source: 'DeliveryOrderSeeder.seed()',
    },
    {
      label: 'Filter 40,000 mocked records',
      measured: report.metrics.filterMs,
      budget: TRACKER_CONFIG.timingBudgetsMs.filter,
      source: 'DeliveryOrderService.searchOrders()',
    },
    {
      label: 'Paginate page 42 (size 100)',
      measured: report.metrics.pageMs,
      budget: TRACKER_CONFIG.timingBudgetsMs.page,
      source: 'DeliveryOrderService.paginatePage()',
    },
  ];

  const allPassed = report.totalFailed === 0;

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-slate-200 pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-slate-500">
            Java 21 · Spring Boot 3.4.2 · Maven · JUnit 5 Suite &amp; Mockito
          </p>
          <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight text-slate-900">
            Food Delivery Tracker Test Harness
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Isolates <code className="font-mono text-[13px] text-slate-900">DeliveryOrderService</code> behind{' '}
            <code className="font-mono text-[13px] text-slate-900">DeliveryOrderRepository</code> with upfront input
            validation, typed domain exceptions, control-character stripping, and 40,000-record timing budgets loaded
            from <code className="font-mono text-[13px] text-slate-900">config/tracker.config.json</code>.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('sandbox')}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open Query Sandbox
          </button>
          <button
            type="button"
            onClick={onRunSuite}
            disabled={isRunning}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            {isRunning ? 'Running...' : 'Run All Tests'}
          </button>
        </div>
      </section>

      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs text-slate-500">Seeded Dataset</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {TRACKER_CONFIG.datasetSize.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500">Deterministic seed 20260401</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500">JUnit &amp; Mockito Tests</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {report.totalPassed} / {report.results.length}
          </p>
          <p className={`mt-1 text-xs font-medium ${allPassed ? 'text-emerald-700' : 'text-red-700'}`}>
            {allPassed ? 'All assertions passing' : `${report.totalFailed} assertion(s) failing`}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500">Pagination Bounds</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {TRACKER_CONFIG.defaultPageSize} / {TRACKER_CONFIG.maxPageSize}
          </p>
          <p className="mt-1 text-xs text-slate-500">Default / max page size</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500">Max Query Length</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {TRACKER_CONFIG.maxQueryLength} chars
          </p>
          <p className="mt-1 text-xs text-slate-500">0 repo calls when rejected</p>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-lg">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">40,000-Record Timing Budgets</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Live browser execution compared against configured budgets (last run {report.ranAt})
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('suite')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              View suite
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {budgetRows.map((row) => {
              const pct = Math.min(100, Math.max(2, (row.measured / row.budget) * 100));
              const within = row.measured <= row.budget;
              return (
                <div key={row.label} className="px-5 py-4 space-y-2">
                  <div className="flex items-baseline justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{row.label}</p>
                      <p className="text-xs font-mono text-slate-500">{row.source}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-sm font-semibold font-mono tabular-nums text-slate-900">
                        {row.measured < 1 ? row.measured.toFixed(3) : row.measured.toFixed(2)} ms
                      </span>
                      <span className="text-xs font-mono tabular-nums text-slate-500">
                        {' '}
                        / {row.budget.toLocaleString()} ms
                      </span>
                      <p
                        className={`text-[11px] font-medium ${
                          within ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {within ? 'Within budget' : 'Over budget'}
                      </p>
                    </div>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-sm overflow-hidden">
                    <div
                      className={`h-full transition-all ${within ? 'bg-blue-700' : 'bg-red-600'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Service Isolation Boundary</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Invalid queries terminate before reaching the repository port.
            </p>
            <div className="mt-5">
              <svg
                viewBox="0 0 360 220"
                className="w-full h-auto"
                role="img"
                aria-label="Architecture diagram showing DeliveryOrderController calling DeliveryOrderService, OrderQueryValidator failing fast with InvalidOrderQueryException, and valid queries proceeding to DeliveryOrderRepository"
              >
                <defs>
                  <marker
                    id="arrow-slate"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
                  </marker>
                  <marker
                    id="arrow-red"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#B91C1C" />
                  </marker>
                </defs>

                <rect x="16" y="16" width="190" height="44" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
                <text x="111" y="34" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0F172A">
                  DeliveryOrderController
                </text>
                <text x="111" y="50" textAnchor="middle" fontSize="10" fill="#64748B" fontFamily="JetBrains Mono, monospace">
                  GET /api/orders
                </text>

                <line x1="111" y1="60" x2="111" y2="86" stroke="#475569" strokeWidth="1.25" markerEnd="url(#arrow-slate)" />

                <rect x="16" y="88" width="190" height="48" rx="6" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="1.25" />
                <text x="111" y="108" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0F172A">
                  OrderQueryValidator
                </text>
                <text x="111" y="124" textAnchor="middle" fontSize="9.5" fill="#1E40AF" fontFamily="JetBrains Mono, monospace">
                  strip · length · clamp
                </text>

                <line x1="206" y1="112" x2="236" y2="112" stroke="#B91C1C" strokeWidth="1.25" markerEnd="url(#arrow-red)" />
                <rect x="238" y="88" width="110" height="48" rx="6" fill="#FEF2F2" stroke="#FCA5A5" />
                <text x="293" y="108" textAnchor="middle" fontSize="10" fontWeight="600" fill="#991B1B">
                  HTTP 400
                </text>
                <text x="293" y="123" textAnchor="middle" fontSize="9.5" fill="#B91C1C" fontFamily="JetBrains Mono, monospace">
                  0 repo calls
                </text>

                <line x1="111" y1="136" x2="111" y2="162" stroke="#475569" strokeWidth="1.25" markerEnd="url(#arrow-slate)" />

                <rect x="16" y="164" width="190" height="44" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
                <text x="111" y="182" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0F172A">
                  DeliveryOrderRepository
                </text>
                <text x="111" y="198" textAnchor="middle" fontSize="9.5" fill="#64748B" fontFamily="JetBrains Mono, monospace">
                  @Mock in JUnit 5 tests
                </text>

                <text x="293" y="190" textAnchor="middle" fontSize="10" fill="#475569" fontFamily="JetBrains Mono, monospace">
                  40,000 rows
                </text>
                <line x1="206" y1="186" x2="250" y2="186" stroke="#94A3B8" strokeDasharray="3 3" strokeWidth="1" />
              </svg>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>25 real project files on disk</span>
            <button
              type="button"
              onClick={() => onNavigate('files')}
              className="font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Browse files
            </button>
          </div>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">One-Command Run &amp; CI Parity</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Execute the full JUnit 5 + Mockito suite on JDK 21 or let GitHub Actions run it on every push.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500">
            .github/workflows/ci.yml · run.sh
          </span>
        </div>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
          <div className="bg-slate-50 border border-slate-200 rounded-md p-3 text-slate-800 overflow-x-auto">
            <p className="text-slate-500 mb-1">Local JDK 21 + Maven</p>
            <p>./run.sh --test &amp;&amp; ./run.sh --package</p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-md p-3 text-slate-800 overflow-x-auto">
            <p className="text-slate-500 mb-1">GitHub Actions (on: push)</p>
            <p>mvn -B test -Dtracker.config.path=config/tracker.config.json</p>
          </div>
        </div>
      </section>
    </div>
  );
};
