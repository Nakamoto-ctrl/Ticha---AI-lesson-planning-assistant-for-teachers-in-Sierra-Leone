import React, {useMemo, useState} from 'react';
import {ArrowLeft, Download, RefreshCw, Trash2} from 'lucide-react';
import {
  buildEvaluationCsv,
  clearEvaluationLogs,
  getEvaluationLogs,
} from '../services/storage';
import type {EvaluationLogEntry} from '../types';
import {TichaBubbleIcon} from './TichaLogo';

interface AdminPageProps {
  onBackToApp: () => void;
}

// Hidden /admin evaluation log dashboard for KYIC testing with aggregate metrics, table view, and CSV export
export const AdminPage: React.FC<AdminPageProps> = ({onBackToApp}) => {
  const [logs, setLogs] = useState<EvaluationLogEntry[]>(() => getEvaluationLogs());
  const [confirmClear, setConfirmClear] = useState(false);

  const stats = useMemo(() => {
    const total = logs.length;
    const rated = logs.filter((l) => typeof l.rating === 'number' && l.rating > 0);
    const avgRating =
      rated.length > 0
        ? rated.reduce((sum, l) => sum + (l.rating ?? 0), 0) / rated.length
        : null;
    const usedEditsCount = logs.filter((l) => l.usedEditButtons).length;
    const matchesCurriculum = logs.filter((l) =>
      l.ticks.includes('Matches curriculum'),
    ).length;
    const savedTime = logs.filter((l) => l.ticks.includes('Saved me time')).length;
    const easyToUse = logs.filter((l) => l.ticks.includes('Easy to use')).length;
    const containsError = logs.filter((l) =>
      l.ticks.includes('Contains an error'),
    ).length;

    return {
      total,
      ratedCount: rated.length,
      avgRating,
      usedEditsCount,
      matchesCurriculum,
      savedTime,
      easyToUse,
      containsError,
    };
  }, [logs]);

  const handleRefresh = () => {
    setLogs(getEvaluationLogs());
    setConfirmClear(false);
  };

  const handleExportCsv = () => {
    const csvContent = buildEvaluationCsv(logs);
    const blob = new Blob([csvContent], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `ticha-evaluation-logs-${dateStamp}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleConfirmClear = () => {
    clearEvaluationLogs();
    setLogs([]);
    setConfirmClear(false);
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F8F5] text-[#12332B]">
      <header className="sticky top-0 z-20 bg-[#0B6B4F] text-white px-4 sm:px-6 h-14 flex items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToApp}
            className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-lg hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-[#FFD84D]"
            aria-label="Back to Ticha"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <span
            aria-hidden="true"
            className="w-8 h-8 rounded-lg bg-[#F4F8F5] flex items-center justify-center shrink-0 p-1"
          >
            <TichaBubbleIcon className="w-6 h-6" />
          </span>
          <h1 className="text-base font-bold truncate whitespace-nowrap">
            Ticha Evaluation Admin
          </h1>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={logs.length === 0}
          className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#FFD84D] text-[#12332B] hover:bg-[#F3CA38] disabled:opacity-50 text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
        >
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Top summary KPI strip */}
        <section aria-label="Evaluation summary metrics">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white rounded-2xl border border-[#D8E6DF] p-4">
              <p className="text-xs font-medium text-[#526B63]">Plans logged</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[#12332B]">
                {stats.total}
              </p>
              <p className="mt-1 text-xs text-[#526B63] tabular-nums">
                {stats.ratedCount} rated
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#D8E6DF] p-4">
              <p className="text-xs font-medium text-[#526B63]">Average rating</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[#0B6B4F]">
                {stats.avgRating !== null ? `${stats.avgRating.toFixed(2)} / 5` : '—'}
              </p>
              <p className="mt-1 text-xs text-[#526B63] tabular-nums">
                Anonymous 1–5 scale
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#D8E6DF] p-4">
              <p className="text-xs font-medium text-[#526B63]">Used edit buttons</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[#12332B]">
                {stats.usedEditsCount}
              </p>
              <p className="mt-1 text-xs text-[#526B63] tabular-nums">
                {stats.total > 0
                  ? `${Math.round((stats.usedEditsCount / stats.total) * 100)}% of plans`
                  : '0% of plans'}
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#D8E6DF] p-4">
              <p className="text-xs font-medium text-[#526B63]">Feedback ticks</p>
              <div className="mt-1.5 space-y-0.5 text-xs text-[#35524A] tabular-nums">
                <div>Matches curriculum: {stats.matchesCurriculum}</div>
                <div>Easy to use: {stats.easyToUse}</div>
                <div>Saved me time: {stats.savedTime}</div>
                <div>Contains an error: {stats.containsError}</div>
              </div>
            </div>
          </div>
        </section>

        {/* Table controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#526B63]">
            KYIC evaluation data stored anonymously in this device&apos;s browser storage. No names or personal data are recorded.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl border border-[#C6DBD1] bg-white hover:bg-[#F4F8F5] text-xs font-semibold text-[#12332B] whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Refresh</span>
            </button>

            {logs.length > 0 && !confirmClear && (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl border border-red-200 bg-white hover:bg-red-50 text-xs font-semibold text-red-700 whitespace-nowrap"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>Clear logs</span>
              </button>
            )}

            {confirmClear && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleConfirmClear}
                  className="min-h-[44px] px-3.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold whitespace-nowrap"
                >
                  Confirm delete all
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[44px] px-3.5 rounded-xl border border-[#C6DBD1] bg-white text-xs font-semibold text-[#12332B] whitespace-nowrap"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Evaluation table */}
        <section className="bg-white rounded-2xl border border-[#D8E6DF] overflow-hidden">
          {logs.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-semibold text-[#12332B]">
                No evaluation entries recorded on this device yet.
              </p>
              <p className="mt-1 text-xs text-[#526B63]">
                Generate a lesson plan in Ticha and submit a rating to see entries here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#D8E6DF] bg-[#F4F8F5] text-xs font-semibold text-[#526B63]">
                    <th className="py-3 px-4 whitespace-nowrap">Timestamp</th>
                    <th className="py-3 px-4 whitespace-nowrap">Class</th>
                    <th className="py-3 px-4 whitespace-nowrap">Subject</th>
                    <th className="py-3 px-4 whitespace-nowrap">Rating</th>
                    <th className="py-3 px-4">Ticks</th>
                    <th className="py-3 px-4">Edit buttons</th>
                    <th className="py-3 px-4">Comment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF4F0]">
                  {logs.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#F4F8F5]/70 align-top">
                      <td className="py-3 px-4 text-xs text-[#526B63] whitespace-nowrap tabular-nums">
                        {formatDate(entry.timestamp)}
                      </td>
                      <td className="py-3 px-4 font-medium whitespace-nowrap">
                        {entry.classLevel}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">{entry.subject}</td>
                      <td className="py-3 px-4 font-semibold tabular-nums whitespace-nowrap">
                        {entry.rating !== null ? `${entry.rating} / 5` : 'Unrated'}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#35524A]">
                        {entry.ticks.length > 0 ? entry.ticks.join(' · ') : '—'}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#35524A]">
                        {entry.usedEditButtons
                          ? entry.editButtonsPressed.join(' · ')
                          : 'No'}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#35524A] max-w-xs break-words">
                        {entry.comment || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
