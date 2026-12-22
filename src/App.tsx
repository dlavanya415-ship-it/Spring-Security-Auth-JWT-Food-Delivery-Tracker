/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useMemo, useState } from 'react';
import {
  FileCode2,
  FlaskConical,
  LayoutDashboard,
  Play,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import {
  runFullTestSuite,
  seedOrders,
  SuiteRunReport,
  TRACKER_CONFIG,
} from './engine/deliveryEngine';
import { OverviewView } from './components/OverviewView';
import { TestSuiteView } from './components/TestSuiteView';
import { SandboxView } from './components/SandboxView';
import { ProjectFilesView } from './components/ProjectFilesView';
import { SecurityDesignView } from './components/SecurityDesignView';

type TabKey = 'overview' | 'suite' | 'sandbox' | 'files' | 'security';

const NAV_ITEMS: { id: TabKey; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'suite', label: 'Test Suite', icon: FlaskConical },
  { id: 'sandbox', label: 'Query Sandbox', icon: SlidersHorizontal },
  { id: 'files', label: 'Project Files', icon: FileCode2 },
  { id: 'security', label: 'Security & Design', icon: ShieldCheck },
];

const BREADCRUMB_LABEL: Record<TabKey, string> = {
  overview: 'Overview',
  suite: 'Test Suite',
  sandbox: 'Query Sandbox',
  files: 'Project Files',
  security: 'Security & Design',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [isRunning, setIsRunning] = useState<boolean>(false);

  const initialSeed = useMemo(
    () => seedOrders(TRACKER_CONFIG.datasetSize, TRACKER_CONFIG.randomSeed),
    []
  );

  const [report, setReport] = useState<SuiteRunReport>(() =>
    runFullTestSuite(initialSeed)
  );

  const handleRunSuite = useCallback(() => {
    setIsRunning(true);
    window.requestAnimationFrame(() => {
      const freshSeed = seedOrders(TRACKER_CONFIG.datasetSize, TRACKER_CONFIG.randomSeed);
      const nextReport = runFullTestSuite(freshSeed);
      setReport(nextReport);
      setIsRunning(false);
    });
  }, []);

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <aside className="hidden md:flex md:w-60 lg:w-64 shrink-0 flex-col bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="h-14 px-5 flex items-center border-b border-slate-200">
          <span className="text-base font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Delivery Tracker
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1" aria-label="Workspace sections">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-blue-50 text-blue-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
          <p className="font-mono tabular-nums text-slate-700">
            {TRACKER_CONFIG.datasetSize.toLocaleString()} orders
          </p>
          <p>
            Budgets {TRACKER_CONFIG.timingBudgetsMs.seed} /{' '}
            {TRACKER_CONFIG.timingBudgetsMs.filter} /{' '}
            {TRACKER_CONFIG.timingBudgetsMs.page} ms
          </p>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 px-4 lg:px-8 bg-white border-b border-slate-200 flex items-center justify-between gap-4 sticky top-0 z-10">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-slate-500 hidden sm:inline whitespace-nowrap shrink-0">
              Delivery Tracker
            </span>
            <span className="text-slate-300 hidden sm:inline">/</span>
            <span className="font-medium text-slate-900 truncate">
              {BREADCRUMB_LABEL[activeTab]}
            </span>
          </div>

          <button
            type="button"
            onClick={handleRunSuite}
            disabled={isRunning}
            className="inline-flex items-center gap-2 px-4 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            {isRunning ? 'Running...' : 'Run All Tests'}
          </button>
        </header>

        <nav
          className="md:hidden flex items-center gap-1 overflow-x-auto px-3 py-2 bg-white border-b border-slate-200"
          aria-label="Mobile workspace sections"
        >
          {NAV_ITEMS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === id
                  ? 'bg-blue-50 text-blue-800'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewView
              report={report}
              onRunSuite={handleRunSuite}
              onNavigate={setActiveTab}
              isRunning={isRunning}
            />
          )}
          {activeTab === 'suite' && (
            <TestSuiteView
              report={report}
              onRunSuite={handleRunSuite}
              isRunning={isRunning}
            />
          )}
          {activeTab === 'sandbox' && <SandboxView dataset={initialSeed.orders} />}
          {activeTab === 'files' && <ProjectFilesView />}
          {activeTab === 'security' && <SecurityDesignView report={report} />}
        </main>
      </div>
    </div>
  );
}
