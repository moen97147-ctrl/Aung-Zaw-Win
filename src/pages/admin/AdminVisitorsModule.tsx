import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Download,
  Eye,
  Globe,
  Info,
  Laptop,
  Loader2,
  RefreshCw,
  Search,
  Smartphone,
  Tablet,
  Trash2,
  Users,
} from 'lucide-react';
import type { VisitorAnalyticsData, VisitorLogEntry } from '../../types/models';
import {
  clearAdminVisitorLogs,
  fetchAdminVisitorAnalytics,
} from '../../services/api';
import { exportToCsv, toTimestampMillis } from '../../lib/format';

interface AdminVisitorsModuleProps {
  onTodayCountChange?: (count: number) => void;
}

function formatVisitDateTime(ts: VisitorLogEntry['visitedAt']): { date: string; time: string } {
  const ms = toTimestampMillis(ts);
  if (!ms) return { date: '—', time: '' };
  const dt = new Date(ms);
  try {
    const date = dt.toLocaleDateString('en-GB', {
      timeZone: 'Asia/Yangon',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const time = dt.toLocaleTimeString('en-US', {
      timeZone: 'Asia/Yangon',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    return { date, time };
  } catch {
    return {
      date: dt.toLocaleDateString('en-GB'),
      time: dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    };
  }
}

function formatShortDay(isoDay: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDay)) return isoDay;
  const [, m, d] = isoDay.split('-');
  return `${d}/${m}`;
}

function DeviceIcon({ deviceType }: { deviceType: string }) {
  const lower = deviceType.toLowerCase();
  if (lower === 'mobile') return <Smartphone className="w-3.5 h-3.5 text-[#2391FF] shrink-0" />;
  if (lower === 'tablet') return <Tablet className="w-3.5 h-3.5 text-indigo-500 shrink-0" />;
  return <Laptop className="w-3.5 h-3.5 text-slate-600 shrink-0" />;
}

export function AdminVisitorsModule({ onTodayCountChange }: AdminVisitorsModuleProps) {
  const [data, setData] = useState<VisitorAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [deviceFilter, setDeviceFilter] = useState<'all' | 'Mobile' | 'Desktop' | 'Tablet'>('all');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminVisitorAnalytics();
      setData(res);
      onTodayCountChange?.(res.summary.todayViews);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load visitor analytics from MySQL database.'
      );
    } finally {
      setLoading(false);
    }
  }, [onTodayCountChange]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const handleClear = async () => {
    setClearing(true);
    setError(null);
    setNotice(null);
    try {
      await clearAdminVisitorLogs();
      setConfirmClear(false);
      await loadAnalytics();
      setNotice('Visitor log history has been cleared.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to clear visitor logs.');
    } finally {
      setClearing(false);
    }
  };

  const filteredVisits = useMemo(() => {
    const visits = data?.recentVisits || [];
    const q = search.trim().toLowerCase();
    return visits.filter((v) => {
      if (deviceFilter !== 'all' && v.deviceType !== deviceFilter) return false;
      if (!q) return true;
      return (
        v.visitorId.toLowerCase().includes(q) ||
        v.ipAddress.toLowerCase().includes(q) ||
        v.country.toLowerCase().includes(q) ||
        v.pagePath.toLowerCase().includes(q) ||
        v.pageTitle.toLowerCase().includes(q) ||
        v.referrerHost.toLowerCase().includes(q) ||
        v.browser.toLowerCase().includes(q) ||
        v.os.toLowerCase().includes(q)
      );
    });
  }, [data?.recentVisits, search, deviceFilter]);

  const maxDailyViews = useMemo(() => {
    const chart = data?.dailyChart || [];
    return Math.max(1, ...chart.map((d) => d.views));
  }, [data?.dailyChart]);

  const totalDeviceViews = useMemo(() => {
    return (data?.devices || []).reduce((acc, d) => acc + d.views, 0) || 1;
  }, [data?.devices]);

  const handleExportCsv = () => {
    const headers = [
      'Date (MMT)',
      'Time (MMT)',
      'Visitor ID',
      'Repeat Hits',
      'IP Address',
      'Country',
      'Page Path',
      'Page Title',
      'Traffic Source',
      'Device',
      'OS',
      'Browser',
      'Language',
    ];
    const rows = filteredVisits.map((v) => {
      const dt = formatVisitDateTime(v.visitedAt);
      return [
        dt.date,
        dt.time,
        v.visitorId,
        v.visitorTotalHits,
        v.ipAddress,
        v.country || '-',
        v.pagePath,
        v.pageTitle,
        v.referrerHost,
        v.deviceType,
        v.os,
        v.browser,
        v.lang.toUpperCase(),
      ];
    });
    exportToCsv(`xingtaisolar-visitors-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#102D50]">
            Website Visitor Analytics
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Automatic traffic logs from public pages (Myanmar Time UTC+6:30, 90-day rolling retention).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadAnalytics()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#102D50] hover:bg-[#F8FAFC] disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredVisits.length === 0}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#102D50] hover:bg-[#F8FAFC] disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>

          {confirmClear ? (
            <div className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5">
              <span className="text-xs font-medium text-red-700">Clear all logs?</span>
              <button
                type="button"
                disabled={clearing}
                onClick={() => void handleClear()}
                className="rounded bg-red-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {clearing ? 'Clearing...' : 'Confirm'}
              </button>
              <button
                type="button"
                disabled={clearing}
                onClick={() => setConfirmClear(false)}
                className="rounded border border-red-200 bg-white px-2 py-1 text-[11px] font-medium text-[#475569]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              disabled={!data || data.summary.totalViews === 0}
              className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-40"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Logs
            </button>
          )}
        </div>
      </div>

      {/* Privacy & Capability Info Note */}
      <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-3 flex items-start gap-3 text-xs text-[#1E3A8A]">
        <Info className="w-4 h-4 text-[#2391FF] shrink-0 mt-0.5" />
        <div className="space-y-0.5 leading-relaxed">
          <div className="font-semibold text-[#102D50]">
            What visitor tracking records (Privacy Notice)
          </div>
          <p>
            Web browsers protect visitor privacy and do not expose personal names, phone numbers, or Facebook accounts just from viewing a page (contact details are captured in <strong>Inquiries &amp; Quotes</strong> or <strong>Careers</strong> when submitted). This log tracks anonymous visitor IDs, IP addresses, country codes, traffic sources, viewed pages, devices, browsers, and Myanmar timestamps.
          </p>
        </div>
      </div>

      {notice && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          {notice}
        </div>
      )}

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-12 flex items-center justify-center gap-2 text-sm text-[#64748B]">
          <Loader2 className="w-5 h-5 animate-spin text-[#2391FF]" />
          Loading visitor analytics...
        </div>
      ) : data ? (
        <>
          {/* 4 KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                <span>Today Views</span>
                <Eye className="w-4 h-4 text-[#2391FF]" />
              </div>
              <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-[#102D50]">
                {data.summary.todayViews.toLocaleString()}
              </div>
              <div className="mt-1 text-xs text-[#64748B] tabular-nums">
                {data.summary.todayUnique.toLocaleString()} unique visitors today
              </div>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                <span>Last 7 Days Views</span>
                <Activity className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-[#102D50]">
                {data.summary.weekViews.toLocaleString()}
              </div>
              <div className="mt-1 text-xs text-[#64748B] tabular-nums">
                {data.summary.weekUnique.toLocaleString()} unique visitors (7d)
              </div>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                <span>Total Recorded Views</span>
                <BarChart3 className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-[#102D50]">
                {data.summary.totalViews.toLocaleString()}
              </div>
              <div className="mt-1 text-xs text-[#64748B]">
                All-time (90-day retention)
              </div>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                <span>Unique Visitors</span>
                <Users className="w-4 h-4 text-amber-600" />
              </div>
              <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-[#102D50]">
                {data.summary.uniqueVisitors.toLocaleString()}
              </div>
              <div className="mt-1 text-xs text-[#64748B]">
                Distinct browser visitors
              </div>
            </div>
          </div>

          {/* 14-Day Traffic Chart */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-display text-sm sm:text-base font-bold text-[#102D50]">
                  14-Day Daily Traffic (Myanmar Time)
                </h3>
                <p className="text-xs text-[#64748B]">
                  Page views vs. unique visitors over the past 14 days
                </p>
              </div>
              <div className="flex items-center gap-4 text-[11px] text-[#475569]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#2391FF]" />
                  Views
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#102D50]" />
                  Unique
                </span>
              </div>
            </div>

            <div className="overflow-x-auto pb-1">
              <div className="min-w-[540px] grid grid-cols-14 gap-2 items-end h-40 pt-6 border-b border-[#E2E8F0]">
                {data.dailyChart.map((day) => {
                  const viewPct = day.views > 0 ? Math.max(8, Math.round((day.views / maxDailyViews) * 100)) : 0;
                  const uniqPct =
                    day.uniqueVisitors > 0
                      ? Math.max(6, Math.round((day.uniqueVisitors / maxDailyViews) * 100))
                      : 0;
                  return (
                    <div key={day.date} className="flex flex-col items-center h-full justify-end group">
                      <div className="text-[10px] font-mono tabular-nums text-[#64748B] mb-1 opacity-80 group-hover:opacity-100">
                        {day.views > 0 ? day.views : ''}
                      </div>
                      <div className="w-full flex items-end justify-center gap-0.5 h-28">
                        <div
                          title={`${day.date}: ${day.views} views`}
                          style={{ height: `${viewPct}%` }}
                          className="w-2.5 rounded-t bg-[#2391FF] transition-all"
                        />
                        <div
                          title={`${day.date}: ${day.uniqueVisitors} unique visitors`}
                          style={{ height: `${uniqPct}%` }}
                          className="w-2 rounded-t bg-[#102D50] transition-all"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="min-w-[540px] grid grid-cols-14 gap-2 mt-1.5">
                {data.dailyChart.map((day) => (
                  <div
                    key={day.date}
                    className="text-center text-[10px] font-mono tabular-nums text-[#64748B]"
                  >
                    {formatShortDay(day.date)}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 3-Column Breakdown: Top Pages, Sources, Devices */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Top Pages */}
            <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
              <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#102D50]">Top Viewed Pages</h3>
                <span className="text-[11px] font-mono text-[#64748B]">Views / Uniq</span>
              </div>
              {data.topPages.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#64748B]">No page views recorded yet.</div>
              ) : (
                <div className="divide-y divide-[#F1F5F9]">
                  {data.topPages.map((p) => (
                    <div key={p.pagePath} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-[#102D50] truncate" title={p.pagePath}>
                        {p.pagePath}
                      </span>
                      <span className="font-mono tabular-nums text-[#475569] shrink-0">
                        <strong className="text-[#102D50]">{p.views}</strong> / {p.uniqueVisitors}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Traffic Sources */}
            <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
              <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#102D50]">Traffic Sources</h3>
                <Globe className="w-4 h-4 text-[#2391FF]" />
              </div>
              {data.topSources.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#64748B]">No referrer data recorded yet.</div>
              ) : (
                <div className="divide-y divide-[#F1F5F9]">
                  {data.topSources.map((s) => (
                    <div key={s.source} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[#102D50] truncate">{s.source || 'Direct'}</span>
                      <span className="font-mono tabular-nums font-semibold text-[#102D50] bg-[#F1F5F9] px-2 py-0.5 rounded">
                        {s.views}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Devices Breakdown */}
            <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
              <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#102D50]">Visitor Devices</h3>
                <Smartphone className="w-4 h-4 text-[#2391FF]" />
              </div>
              {data.devices.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#64748B]">No device stats recorded yet.</div>
              ) : (
                <div className="p-4 space-y-3">
                  {data.devices.map((d) => {
                    const pct = Math.round((d.views / totalDeviceViews) * 100);
                    return (
                      <div key={d.deviceType} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1.5 font-medium text-[#102D50]">
                            <DeviceIcon deviceType={d.deviceType} />
                            {d.deviceType}
                          </span>
                          <span className="font-mono tabular-nums text-[#475569]">
                            {d.views} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                          <div
                            className="h-full bg-[#2391FF] rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Recent Visits Log */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="p-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-[#102D50]">
                  Recent Visits Log
                </h3>
                <p className="text-xs text-[#64748B]">
                  Showing {filteredVisits.length} of latest {data.recentVisits.length} visits
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search IP, page, source, browser..."
                    className="w-full sm:w-64 rounded-md border border-[#CBD5E1] pl-9 pr-3 py-1.5 text-xs text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                  />
                </div>
                <select
                  value={deviceFilter}
                  onChange={(e) =>
                    setDeviceFilter(e.target.value as 'all' | 'Mobile' | 'Desktop' | 'Tablet')
                  }
                  className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                >
                  <option value="all">All Devices</option>
                  <option value="Mobile">Mobile</option>
                  <option value="Desktop">Desktop</option>
                  <option value="Tablet">Tablet</option>
                </select>
              </div>
            </div>

            {filteredVisits.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#64748B]">
                No matching visitor logs found yet. Public visits to your site will appear here automatically.
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                        <th className="py-2.5 px-4">Time (MMT)</th>
                        <th className="py-2.5 px-4">Visitor</th>
                        <th className="py-2.5 px-4">Page Viewed</th>
                        <th className="py-2.5 px-4">Source</th>
                        <th className="py-2.5 px-4">Device / Browser</th>
                        <th className="py-2.5 px-4">IP / Country</th>
                        <th className="py-2.5 px-3 text-center">Lang</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9] text-xs">
                      {filteredVisits.map((v) => {
                        const dt = formatVisitDateTime(v.visitedAt);
                        return (
                          <tr key={v.id} className="hover:bg-[#F8FAFC]">
                            <td className="py-2.5 px-4 whitespace-nowrap tabular-nums">
                              <div className="font-medium text-[#102D50]">{dt.date}</div>
                              <div className="text-[11px] text-[#64748B]">{dt.time}</div>
                            </td>
                            <td className="py-2.5 px-4 whitespace-nowrap">
                              <div className="font-mono text-[11px] text-[#475569]">
                                {v.visitorId.slice(0, 12)}
                              </div>
                              {v.visitorTotalHits > 1 ? (
                                <span className="inline-block mt-0.5 rounded bg-sky-50 border border-sky-200 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700">
                                  Repeat ×{v.visitorTotalHits}
                                </span>
                              ) : (
                                <span className="inline-block mt-0.5 rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                                  New
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-4 max-w-[260px]">
                              <div className="font-mono text-[#102D50] font-medium truncate" title={v.pagePath}>
                                {v.pagePath}
                              </div>
                              {v.pageTitle && (
                                <div className="text-[11px] text-[#64748B] truncate" title={v.pageTitle}>
                                  {v.pageTitle}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-4 whitespace-nowrap text-[#334155]">
                              {v.referrerHost || 'Direct'}
                            </td>
                            <td className="py-2.5 px-4 whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5 font-medium text-[#102D50]">
                                <DeviceIcon deviceType={v.deviceType} />
                                {v.deviceType}
                              </div>
                              <div className="text-[11px] text-[#64748B]">
                                {v.os} · {v.browser}
                              </div>
                            </td>
                            <td className="py-2.5 px-4 whitespace-nowrap font-mono text-[11px] text-[#334155]">
                              <div>{v.ipAddress || '—'}</div>
                              {v.country && (
                                <div className="text-[10px] text-[#64748B] font-sans">
                                  {v.country}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#102D50]">
                                {v.lang.toUpperCase()}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden divide-y divide-[#E2E8F0]">
                  {filteredVisits.map((v) => {
                    const dt = formatVisitDateTime(v.visitedAt);
                    return (
                      <div key={v.id} className="p-3.5 space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-[#102D50] truncate">
                            {v.pagePath}
                          </span>
                          <span className="text-[11px] text-[#64748B] tabular-nums shrink-0">
                            {dt.date} · {dt.time}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#475569]">
                          <span className="inline-flex items-center gap-1 font-medium text-[#102D50]">
                            <DeviceIcon deviceType={v.deviceType} />
                            {v.deviceType} ({v.os} / {v.browser})
                          </span>
                          <span>·</span>
                          <span>{v.referrerHost || 'Direct'}</span>
                          <span>·</span>
                          <span className="font-mono">{v.ipAddress}</span>
                          {v.country && <span>({v.country})</span>}
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-mono text-[#64748B]">
                            ID: {v.visitorId.slice(0, 12)}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {v.visitorTotalHits > 1 ? (
                              <span className="rounded bg-sky-50 border border-sky-200 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700">
                                Repeat ×{v.visitorTotalHits}
                              </span>
                            ) : (
                              <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                                New
                              </span>
                            )}
                            <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#102D50]">
                              {v.lang.toUpperCase()}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
