import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Search } from 'lucide-react';
import { PROJECT_FILES, ProjectFile } from '../data/projectFiles';

const GROUP_ORDER: ProjectFile['group'][] = [
  'Build & Config',
  'Java Main Source',
  'JUnit 5 & Mockito Tests',
  'CI, Script & Docs',
];

export const ProjectFilesView: React.FC = () => {
  const [selectedPath, setSelectedPath] = useState<string>(PROJECT_FILES[0]?.path ?? '');
  const [filter, setFilter] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return PROJECT_FILES;
    return PROJECT_FILES.filter(
      (f) => f.path.toLowerCase().includes(q) || f.name.toLowerCase().includes(q)
    );
  }, [filter]);

  const activeFile =
    PROJECT_FILES.find((f) => f.path === selectedPath) ?? filtered[0] ?? PROJECT_FILES[0];

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = activeFile.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-xl font-semibold text-slate-900">Java 21 Maven Project Files</h1>
        <p className="text-xs text-slate-500 mt-1">
          {PROJECT_FILES.length} files synced verbatim from the repository root · Java 21 · Spring Boot 3.4.2 · JUnit
          5 &amp; Mockito
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200 rounded-lg overflow-hidden min-h-[600px]">
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50/70 flex flex-col">
          <div className="p-3 border-b border-slate-200">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filter files..."
                className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>
          <div className="overflow-y-auto flex-1 p-2 space-y-4 max-h-[540px]">
            {GROUP_ORDER.map((group) => {
              const items = filtered.filter((f) => f.group === group);
              if (items.length === 0) return null;
              return (
                <div key={group}>
                  <p className="px-2 pb-1 text-[11px] font-semibold text-slate-500">{group}</p>
                  <div className="space-y-0.5">
                    {items.map((file) => {
                      const isActive = activeFile?.path === file.path;
                      return (
                        <button
                          key={file.path}
                          type="button"
                          onClick={() => setSelectedPath(file.path)}
                          className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                            isActive
                              ? 'bg-blue-50 text-blue-800 font-medium'
                              : 'text-slate-700 hover:bg-slate-200/60'
                          }`}
                        >
                          <span className="font-mono truncate">{file.name}</span>
                          <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                            {file.lines}L
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        <div className="lg:col-span-8 flex flex-col min-w-0">
          {activeFile && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-white">
                <div className="min-w-0">
                  <p className="text-xs font-mono font-medium text-slate-900 truncate">
                    {activeFile.path}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {activeFile.language} · {activeFile.lines} lines
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    Download
                  </button>
                </div>
              </div>
              <pre className="p-4 text-xs font-mono leading-relaxed text-slate-800 bg-slate-50 overflow-auto flex-1 max-h-[540px]">
                <code>{activeFile.content}</code>
              </pre>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
