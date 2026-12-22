import React, { useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import { SuiteRunReport } from '../engine/deliveryEngine';

interface TestSuiteViewProps {
  report: SuiteRunReport;
  onRunSuite: () => void;
  isRunning: boolean;
}

export const TestSuiteView: React.FC<TestSuiteViewProps> = ({
  report,
  onRunSuite,
  isRunning,
}) => {
  const [selectedSuite, setSelectedSuite] = useState<string>('ALL');

  const suites = useMemo(
    () => ['ALL', ...Array.from(new Set(report.results.map((r) => r.suite)))],
    [report.results]
  );

  const visible = useMemo(
    () =>
      selectedSuite === 'ALL'
        ? report.results
        : report.results.filter((r) => r.suite === selectedSuite),
    [report.results, selectedSuite]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">JUnit 5 &amp; Mockito Test Suite</h1>
          <p className="text-xs text-slate-500 mt-1">
            {report.totalPassed} passed · {report.totalFailed} failed · Total duration{' '}
            <span className="font-mono tabular-nums">{report.totalDurationMs.toFixed(2)} ms</span> · Ran at{' '}
            {report.ranAt}
          </p>
        </div>
        <button
          type="button"
          onClick={onRunSuite}
          disabled={isRunning}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Play className="w-3.5 h-3.5" aria-hidden="true" />
          {isRunning ? 'Running Suite...' : 'Re-run Suite'}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {suites.map((suite) => (
          <button
            key={suite}
            type="button"
            onClick={() => setSelectedSuite(suite)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedSuite === suite
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {suite === 'ALL' ? 'All Suites' : suite}
          </button>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                <th className="py-2.5 px-4">Test Case</th>
                <th className="py-2.5 px-4">Result</th>
                <th className="py-2.5 px-4 text-right">Repo Calls</th>
                <th className="py-2.5 px-4 text-right">Duration</th>
                <th className="py-2.5 px-4">Assertion Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {visible.map((test) => (
                <tr key={test.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 align-top">
                    <p className="font-mono text-[13px] font-medium text-slate-900">{test.name}</p>
                    <p className="text-xs text-slate-500">{test.suite}</p>
                  </td>
                  <td className="py-2.5 px-4 align-top whitespace-nowrap">
                    <span
                      className={`text-xs font-semibold ${
                        test.passed ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {test.passed ? 'PASS' : 'FAIL'}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 align-top text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                    {test.repositoryCalls} / {test.expectedCalls}
                  </td>
                  <td className="py-2.5 px-4 align-top text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                    {test.durationMs < 1 ? test.durationMs.toFixed(3) : test.durationMs.toFixed(2)} ms
                    {test.budgetMs !== undefined && (
                      <span className="block text-[11px] text-slate-500">
                        budget {test.budgetMs} ms
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 align-top text-xs text-slate-600 max-w-md">
                    {test.assertionSummary}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-slate-500">
        Browser execution faithfully mirrors the Java 21 JUnit 5 + Mockito assertions in{' '}
        <code className="font-mono">src/test/java/com/deliverytracker/</code>. Run{' '}
        <code className="font-mono">./run.sh --test</code> on a JDK 21 + Maven machine to capture Surefire XML reports.
      </p>
    </div>
  );
};
