import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Search } from 'lucide-react';
import {
  ALL_CITIES,
  ALL_STATUSES,
  DeliveryOrder,
  DeliveryOrderRepository,
  DeliveryOrderService,
  InvalidOrderQueryException,
  OrderPage,
  OrderStatus,
  sanitizeForLog,
  TRACKER_CONFIG,
} from '../engine/deliveryEngine';

interface SandboxViewProps {
  dataset: DeliveryOrder[];
}

type RepoMode = 'seeded_40k' | 'empty' | 'null';

export const SandboxView: React.FC<SandboxViewProps> = ({ dataset }) => {
  const [searchText, setSearchText] = useState<string>('');
  const [status, setStatus] = useState<OrderStatus | ''>('');
  const [city, setCity] = useState<string>('');
  const [pageInput, setPageInput] = useState<number>(0);
  const [pageSizeInput, setPageSizeInput] = useState<number>(25);
  const [requireSearch, setRequireSearch] = useState<boolean>(false);
  const [repoMode, setRepoMode] = useState<RepoMode>('seeded_40k');

  const evaluation = useMemo<{
    page: OrderPage | null;
    error: { code: string; message: string; repositoryCalls: number } | null;
  }>(() => {
    let calls = 0;
    const repo: DeliveryOrderRepository = {
      findAll: () => {
        calls += 1;
        if (repoMode === 'null') return null;
        if (repoMode === 'empty') return [];
        return dataset;
      },
      count: () => (repoMode === 'seeded_40k' ? dataset.length : 0),
    };

    const service = new DeliveryOrderService(repo, TRACKER_CONFIG);
    try {
      const result = service.searchOrders({
        searchText,
        status: status === '' ? null : status,
        city: city === '' ? null : city,
        page: pageInput,
        pageSize: pageSizeInput,
        requireSearchText: requireSearch,
      });
      return { page: result, error: null };
    } catch (err) {
      if (err instanceof InvalidOrderQueryException) {
        return {
          page: null,
          error: { code: err.errorCode, message: err.message, repositoryCalls: calls },
        };
      }
      return {
        page: null,
        error: {
          code: 'UNEXPECTED_ERROR',
          message: err instanceof Error ? err.message : 'Unexpected failure',
          repositoryCalls: calls,
        },
      };
    }
  }, [dataset, repoMode, searchText, status, city, pageInput, pageSizeInput, requireSearch]);

  const applyPreset = (preset: string) => {
    setRepoMode('seeded_40k');
    setRequireSearch(false);
    setStatus('');
    setCity('');
    setPageInput(0);
    setPageSizeInput(25);

    switch (preset) {
      case 'normal':
        setSearchText('Saffron');
        setStatus('OUT_FOR_DELIVERY');
        setCity('Seattle');
        break;
      case 'oversized':
        setSearchText('x'.repeat(95));
        break;
      case 'injection':
        setSearchText('Saffron\r\nFAKE_ADMIN_LOGIN\u0000\t');
        break;
      case 'blank_required':
        setSearchText('  \r\n\t  ');
        setRequireSearch(true);
        break;
      case 'clamped':
        setSearchText('');
        setPageInput(-5);
        setPageSizeInput(999);
        break;
      case 'oob':
        setSearchText('');
        setPageInput(5000);
        setPageSizeInput(25);
        break;
      case 'null_repo':
        setSearchText('Maya');
        setRepoMode('null');
        break;
      case 'empty_repo':
        setSearchText('');
        setRepoMode('empty');
        break;
      default:
        setSearchText('');
    }
  };

  const resetAll = () => {
    setSearchText('');
    setStatus('');
    setCity('');
    setPageInput(0);
    setPageSizeInput(25);
    setRequireSearch(false);
    setRepoMode('seeded_40k');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">40,000-Record Query Sandbox</h1>
          <p className="text-xs text-slate-500 mt-1">
            Test upfront input validation, control-character stripping, clamping, out-of-bounds pagination, and mocked
            repository failures live.
          </p>
        </div>
        <button
          type="button"
          onClick={resetAll}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reset Controls
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <label className="md:col-span-4 block">
            <span className="text-xs font-medium text-slate-700">Search query (max 80 chars)</span>
            <div className="relative mt-1">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Order ID, customer, restaurant..."
                className="w-full pl-8 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>
            <span className="text-[11px] font-mono text-slate-500 tabular-nums mt-1 block">
              Length: {searchText.length} / {TRACKER_CONFIG.maxQueryLength}
            </span>
          </label>

          <label className="md:col-span-2 block">
            <span className="text-xs font-medium text-slate-700">Status</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as OrderStatus | '')}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="">All statuses</option>
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <label className="md:col-span-2 block">
            <span className="text-xs font-medium text-slate-700">City</span>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="">All cities</option>
              {ALL_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="md:col-span-2 block">
            <span className="text-xs font-medium text-slate-700">Page (0-based)</span>
            <input
              type="number"
              value={pageInput}
              onChange={(e) => setPageInput(Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </label>

          <label className="md:col-span-2 block">
            <span className="text-xs font-medium text-slate-700">Page size</span>
            <input
              type="number"
              value={pageSizeInput}
              onChange={(e) => setPageSizeInput(Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-500 mr-1">Edge-case presets:</span>
            {[
              { id: 'normal', label: 'Filtered 40k' },
              { id: 'oversized', label: 'Oversized 95 chars' },
              { id: 'injection', label: 'CR/LF Injection' },
              { id: 'blank_required', label: 'Control-only blank' },
              { id: 'clamped', label: 'Clamp (-5, 999)' },
              { id: 'oob', label: 'Out-of-bounds p.5000' },
              { id: 'null_repo', label: 'Null Repo' },
              { id: 'empty_repo', label: 'Empty Repo' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-700">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={requireSearch}
                onChange={(e) => setRequireSearch(e.target.checked)}
                className="rounded border-slate-300"
              />
              Require non-blank search
            </label>
            <select
              aria-label="Mock repository behavior"
              value={repoMode}
              onChange={(e) => setRepoMode(e.target.value as RepoMode)}
              className="px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white"
            >
              <option value="seeded_40k">Repo: 40,000 seeded rows</option>
              <option value="empty">Repo: empty list</option>
              <option value="null">Repo: null response</option>
            </select>
          </div>
        </div>
      </div>

      {evaluation.error ? (
        <div className="bg-red-50 border border-red-200 rounded-lg p-5 space-y-2">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm font-semibold text-red-800">
              Rejected: InvalidOrderQueryException ({evaluation.error.code})
            </p>
            <span className="text-xs font-mono font-semibold text-red-800 tabular-nums">
              Repository calls: {evaluation.error.repositoryCalls}
            </span>
          </div>
          <p className="text-sm text-red-700">{evaluation.error.message}</p>
          <p className="text-xs font-mono text-red-700">
            Log-safe payload: &quot;{sanitizeForLog(searchText)}&quot;
          </p>
        </div>
      ) : evaluation.page ? (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 bg-white border border-slate-200 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-slate-200 text-xs">
            <div className="p-4">
              <p className="text-slate-500">Elapsed Time</p>
              <p className="mt-1 text-base font-semibold font-mono tabular-nums text-slate-900">
                {evaluation.page.elapsedMs < 1
                  ? evaluation.page.elapsedMs.toFixed(3)
                  : evaluation.page.elapsedMs.toFixed(2)}{' '}
                ms
              </p>
            </div>
            <div className="p-4">
              <p className="text-slate-500">Matches / Pages</p>
              <p className="mt-1 text-base font-semibold font-mono tabular-nums text-slate-900">
                {evaluation.page.totalMatches.toLocaleString()} / {evaluation.page.totalPages.toLocaleString()}
              </p>
            </div>
            <div className="p-4">
              <p className="text-slate-500">Effective Page / Size</p>
              <p className="mt-1 text-base font-semibold font-mono tabular-nums text-slate-900">
                {evaluation.page.page} / {evaluation.page.pageSize}
              </p>
            </div>
            <div className="p-4">
              <p className="text-slate-500">Repository Calls</p>
              <p className="mt-1 text-base font-semibold font-mono tabular-nums text-emerald-700">
                {evaluation.page.repositoryCalls}
              </p>
            </div>
            <div className="p-4">
              <p className="text-slate-500">Log-Safe Query</p>
              <p
                className="mt-1 text-xs font-mono text-slate-900 truncate"
                title={evaluation.page.logSafeQuery || '(empty)'}
              >
                {evaluation.page.logSafeQuery || '(empty)'}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50">
              <p className="text-xs text-slate-600">
                Showing {evaluation.page.items.length} of {evaluation.page.totalMatches.toLocaleString()} matching
                records · operation: <span className="font-mono">{evaluation.page.operation}</span>
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPageInput(Math.max(0, evaluation.page!.page - 1))}
                  disabled={evaluation.page.page <= 0}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  Prev
                </button>
                <span className="text-xs font-mono tabular-nums text-slate-600">
                  Page {evaluation.page.page}
                </span>
                <button
                  type="button"
                  onClick={() => setPageInput(evaluation.page!.page + 1)}
                  disabled={
                    evaluation.page.totalPages === 0 ||
                    evaluation.page.page >= evaluation.page.totalPages - 1
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {evaluation.page.items.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <p className="text-sm font-medium text-slate-900">No records on this page</p>
                <p className="text-xs text-slate-500">
                  {evaluation.page.totalMatches > 0
                    ? `Requested page ${evaluation.page.page} exceeds available pages (0–${evaluation.page.totalPages - 1}). Out-of-bounds pagination returns an empty slice safely.`
                    : repoMode === 'null'
                    ? 'Mocked repository returned null. Service returned a safe empty OrderPage without throwing NullPointerException.'
                    : 'Try adjusting your search query, status, or city filters.'}
                </p>
                <button
                  type="button"
                  onClick={resetAll}
                  className="mt-2 px-3 py-1.5 text-xs font-medium text-blue-700 border border-blue-200 bg-blue-50 rounded-md hover:bg-blue-100 cursor-pointer"
                >
                  Reset to Page 0
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-white">
                      <th className="py-2.5 px-4">Order ID</th>
                      <th className="py-2.5 px-4">Customer</th>
                      <th className="py-2.5 px-4">Restaurant</th>
                      <th className="py-2.5 px-4">Courier</th>
                      <th className="py-2.5 px-4">City</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4 text-right">ETA</th>
                      <th className="py-2.5 px-4 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-[13px]">
                    {evaluation.page.items.map((order) => (
                      <tr key={order.orderId} className="hover:bg-slate-50/70 h-10">
                        <td className="px-4 font-mono text-xs text-slate-900 whitespace-nowrap">
                          {order.orderId}
                        </td>
                        <td className="px-4 text-slate-800 whitespace-nowrap">
                          {order.customerName}
                        </td>
                        <td className="px-4 text-slate-800 whitespace-nowrap">
                          {order.restaurantName}
                        </td>
                        <td className="px-4 text-slate-600 whitespace-nowrap">
                          {order.courierName}
                        </td>
                        <td className="px-4 text-slate-600 whitespace-nowrap">{order.city}</td>
                        <td className="px-4 whitespace-nowrap text-xs font-medium text-slate-700">
                          {order.status}
                        </td>
                        <td className="px-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                          {order.etaMinutes} min
                        </td>
                        <td className="px-4 text-right font-mono tabular-nums text-xs text-slate-900 whitespace-nowrap">
                          ${(order.totalCents / 100).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
};
