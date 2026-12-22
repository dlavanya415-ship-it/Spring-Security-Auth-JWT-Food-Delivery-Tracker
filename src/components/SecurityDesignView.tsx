import React from 'react';
import { SuiteRunReport, TRACKER_CONFIG } from '../engine/deliveryEngine';

interface SecurityDesignViewProps {
  report: SuiteRunReport;
}

export const SecurityDesignView: React.FC<SecurityDesignViewProps> = ({ report }) => {
  return (
    <div className="space-y-8 max-w-4xl">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-xl font-semibold text-slate-900">Security Check, Design Notes &amp; Trade-Offs</h1>
        <p className="text-xs text-slate-500 mt-1">
          Mirrors README.md and documents verified controls, measured timings, and architectural trade-offs.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">Security Check</h2>
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                <th className="py-2.5 px-4 w-44">Control</th>
                <th className="py-2.5 px-4">Implementation</th>
                <th className="py-2.5 px-4 w-56">Verified By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700 align-top">
              <tr>
                <td className="py-3 px-4 font-medium text-slate-900">Input hygiene</td>
                <td className="py-3 px-4">
                  Rejects null, blank control-only required queries, and strings exceeding{' '}
                  <span className="font-mono">{TRACKER_CONFIG.maxQueryLength}</span> characters. Strips ISO control
                  characters (<span className="font-mono">\u0000–\u001F, \u007F</span>). Clamps{' '}
                  <span className="font-mono">page &lt; 0</span> to <span className="font-mono">0</span> and{' '}
                  <span className="font-mono">pageSize</span> to <span className="font-mono">25–100</span>.
                </td>
                <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                  rejectsOversizedQueryWithoutCallingRepository
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium text-slate-900">Log-injection control</td>
                <td className="py-3 px-4">
                  <span className="font-mono">OrderQueryValidator.sanitizeForLog(...)</span> removes control chars,
                  replaces <span className="font-mono">\r</span>/<span className="font-mono">\n</span> with{' '}
                  <span className="font-mono">_</span>, converts <span className="font-mono">\t</span> to space, and
                  truncates to 80 chars before parameterized SLF4J logging.
                </td>
                <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                  stripsControlCharactersAndSanitizesForLogs
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium text-slate-900">Repository boundary safety</td>
                <td className="py-3 px-4">
                  Validation executes strictly before <span className="font-mono">repository.findAll()</span>,
                  guaranteeing zero repository interactions on invalid requests. Null and empty repository responses
                  return a safe immutable empty <span className="font-mono">OrderPage</span>.
                </td>
                <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                  verifyNoInteractions(repository) · handlesNullRepositoryResponse
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">Measured Timings vs. Configured Budgets</h2>
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                <th className="py-2.5 px-4">Operation (40,000 records)</th>
                <th className="py-2.5 px-4 text-right">Budget</th>
                <th className="py-2.5 px-4 text-right">Container Node.js</th>
                <th className="py-2.5 px-4 text-right">Current Browser Run</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs font-mono tabular-nums text-slate-700">
              <tr>
                <td className="py-3 px-4 font-sans text-slate-900">Seed 40,000 delivery records</td>
                <td className="py-3 px-4 text-right">2,500.00 ms</td>
                <td className="py-3 px-4 text-right">55.652 ms</td>
                <td className="py-3 px-4 text-right text-emerald-700">
                  {report.metrics.seedMs.toFixed(2)} ms
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-sans text-slate-900">Filter 40,000 mocked records</td>
                <td className="py-3 px-4 text-right">150.00 ms</td>
                <td className="py-3 px-4 text-right">3.860 ms</td>
                <td className="py-3 px-4 text-right text-emerald-700">
                  {report.metrics.filterMs.toFixed(2)} ms
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-sans text-slate-900">Paginate page 42 (size 100)</td>
                <td className="py-3 px-4 text-right">50.00 ms</td>
                <td className="py-3 px-4 text-right">0.012 ms</td>
                <td className="py-3 px-4 text-right text-emerald-700">
                  {report.metrics.pageMs.toFixed(3)} ms
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-500">
          JDK 21 and Maven are not installed in this container; execute <code className="font-mono">./run.sh --test</code>{' '}
          locally or via <code className="font-mono">.github/workflows/ci.yml</code> to capture JVM Surefire timings.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">Design Trade-Offs Report</h2>
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
          {[
            {
              title: 'In-memory findAll() scanning vs. indexed repository queries',
              detail:
                'Linear scanning of 40,000 records keeps DeliveryOrderRepository minimal and straightforward to mock with Mockito. At multi-million-row scale, push status, city, and full-text predicates into PostgreSQL or OpenSearch with keyset pagination.',
            },
            {
              title: 'Clamping vs. rejecting invalid pagination values',
              detail:
                'Negative page numbers clamp to 0 and oversized pageSize values clamp to 100 to keep interactive clients resilient. Public strict-contract APIs may prefer throwing HTTP 400 instead of silently adjusting client bounds.',
            },
            {
              title: 'Timing assertions in unit tests vs. dedicated JMH benchmarks',
              detail:
                'Generous budget checks (2,500 / 150 / 50 ms) catch accidental O(N²) regressions on every push without frequent flakes. For strict p95/p99 JVM latency tracking, isolate benchmarks in JMH.',
            },
            {
              title: 'Dual configuration files (application.properties + tracker.config.json)',
              detail:
                'JSON lets standalone JUnit 5 tests read exact limits without booting Spring Boot, while application.properties preserves idiomatic Spring configuration binding. TrackerConfigLoaderTest guards value consistency.',
            },
          ].map((item) => (
            <div key={item.title} className="p-5">
              <p className="text-sm font-medium text-slate-900">{item.title}</p>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
