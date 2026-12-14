import { useMemo, useState } from 'react';
import {
  Briefcase,
  Check,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  Lock,
  Paperclip,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  AppTimestamp,
  EmploymentType,
  JobApplication,
  JobApplicationStatus,
  JobPosition,
  JobPositionStatus,
} from '../../types/models';
import { SEED_JOB_POSITIONS } from '../../data/seedData';
import {
  deleteJobApplicationAdmin,
  deleteJobPositionAdmin,
  downloadPrivateCareerFile,
  isJobPositionActiveForPublic,
  publishMissingStarterJobPositions,
  saveJobPosition,
  updateJobApplicationAdmin,
} from '../../services/api';
import { exportToCsv, formatFileSize, formatTimestamp, toTimestampMillis } from '../../lib/format';

interface AdminCareersModuleProps {
  positions: JobPosition[];
  applications: JobApplication[];
  onReload: () => Promise<void>;
}

const APP_STATUSES: { value: JobApplicationStatus; label: string; style: string }[] = [
  { value: 'new', label: 'New', style: 'bg-sky-50 text-sky-700 border-sky-200' },
  { value: 'under_review', label: 'Under Review', style: 'bg-amber-50 text-amber-800 border-amber-200' },
  { value: 'shortlisted', label: 'Shortlisted', style: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { value: 'interview', label: 'Interview', style: 'bg-violet-50 text-violet-700 border-violet-200' },
  { value: 'accepted', label: 'Accepted', style: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'rejected', label: 'Rejected', style: 'bg-red-50 text-red-700 border-red-200' },
];

const EMPLOYMENT_OPTIONS: { value: EmploymentType; label: string }[] = [
  { value: 'full_time', label: 'Full-Time' },
  { value: 'part_time', label: 'Part-Time' },
  { value: 'contract', label: 'Contract' },
  { value: 'internship', label: 'Internship' },
];

function getAppStatusStyle(status: JobApplicationStatus): string {
  return (
    APP_STATUSES.find((s) => s.value === status)?.style ||
    'bg-slate-100 text-slate-700 border-slate-200'
  );
}

function emptyPositionDraft(): Omit<JobPosition, 'createdAt' | 'updatedAt'> {
  return {
    id: '',
    title: { en: '', my: '' },
    department: '',
    employmentType: 'full_time',
    location: 'Myitkyina, Kachin State',
    vacancies: 1,
    description: { en: '', my: '' },
    responsibilities: { en: '', my: '' },
    requirements: { en: '', my: '' },
    experience: { en: '', my: '' },
    benefits: { en: '', my: '' },
    salary: '',
    workingHours: 'Monday – Saturday, 9:00 AM – 5:30 PM',
    genderRequirement: '',
    ageRequirement: '',
    deadline: '',
    status: 'open',
    published: true,
  };
}

function toIsoDateString(ts: AppTimestamp | undefined): string {
  const ms = toTimestampMillis(ts);
  if (!ms) return '';
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function AdminCareersModule({ positions, applications, onReload }: AdminCareersModuleProps) {
  const [subTab, setSubTab] = useState<'positions' | 'applications'>('positions');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [seedingJobs, setSeedingJobs] = useState(false);

  // Position editor state
  const [posSearch, setPosSearch] = useState('');
  const [editingPos, setEditingPos] = useState<Omit<JobPosition, 'createdAt' | 'updatedAt'> | null>(
    null
  );
  const [isNewPos, setIsNewPos] = useState(false);
  const [confirmDeletePosId, setConfirmDeletePosId] = useState<string | null>(null);

  // Applications inbox state
  const [appSearch, setAppSearch] = useState('');
  const [appStatusFilter, setAppStatusFilter] = useState<'all' | JobApplicationStatus>('all');
  const [appPositionFilter, setAppPositionFilter] = useState('all');
  const [appDateFilter, setAppDateFilter] = useState('');
  const [selectedApp, setSelectedApp] = useState<JobApplication | null>(null);
  const [draftAppStatus, setDraftAppStatus] = useState<JobApplicationStatus>('new');
  const [draftAppNotes, setDraftAppNotes] = useState('');
  const [confirmDeleteAppId, setConfirmDeleteAppId] = useState<string | null>(null);
  const [downloadingPath, setDownloadingPath] = useState<string | null>(null);

  // Missing starter job positions check
  const missingStarterJobs = useMemo(
    () => SEED_JOB_POSITIONS.filter((sp) => !positions.some((p) => p.id === sp.id)),
    [positions]
  );

  // Stats breakdown
  const stats = useMemo(() => {
    const activePositions = positions.filter(isJobPositionActiveForPublic);
    const activeVacancies = activePositions.reduce((acc, p) => acc + (p.vacancies || 1), 0);
    const newApps = applications.filter((a) => a.status === 'new').length;
    const byPositionMap = new Map<string, number>();
    applications.forEach((a) => {
      const label = a.positionTitle || a.positionId || 'Other';
      byPositionMap.set(label, (byPositionMap.get(label) || 0) + 1);
    });
    const byPosition = Array.from(byPositionMap.entries()).sort((a, b) => b[1] - a[1]);
    return {
      totalPositions: positions.length,
      activePositionsCount: activePositions.length,
      activeVacancies,
      totalApplications: applications.length,
      newApps,
      byPosition,
    };
  }, [positions, applications]);

  const filteredPositions = useMemo(() => {
    const q = posSearch.trim().toLowerCase();
    if (!q) return positions;
    return positions.filter(
      (p) =>
        p.title.en.toLowerCase().includes(q) ||
        p.title.my.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q)
    );
  }, [positions, posSearch]);

  const positionFilterOptions = useMemo(() => {
    const map = new Map<string, string>();
    positions.forEach((p) => map.set(p.id, p.title.en || p.id));
    applications.forEach((a) => {
      if (a.positionId && !map.has(a.positionId)) {
        map.set(a.positionId, a.positionTitle || a.positionId);
      }
    });
    return Array.from(map.entries());
  }, [positions, applications]);

  const appCountsByStatus = useMemo(() => {
    const map: Record<string, number> = { all: applications.length };
    for (const s of APP_STATUSES) map[s.value] = 0;
    for (const a of applications) map[a.status] = (map[a.status] || 0) + 1;
    return map;
  }, [applications]);

  const filteredApplications = useMemo(() => {
    const q = appSearch.trim().toLowerCase();
    return applications.filter((a) => {
      if (appStatusFilter !== 'all' && a.status !== appStatusFilter) return false;
      if (appPositionFilter !== 'all' && a.positionId !== appPositionFilter) return false;
      if (appDateFilter && toIsoDateString(a.submittedAt) !== appDateFilter) return false;
      if (!q) return true;
      return (
        a.applicationReference.toLowerCase().includes(q) ||
        a.fullName.toLowerCase().includes(q) ||
        a.phone.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.positionTitle.toLowerCase().includes(q) ||
        a.education.toLowerCase().includes(q)
      );
    });
  }, [applications, appSearch, appStatusFilter, appPositionFilter, appDateFilter]);

  const handleSeedMissingJobs = async () => {
    setSeedingJobs(true);
    setFeedback(null);
    try {
      const existing = new Set(positions.map((p) => p.id));
      const added = await publishMissingStarterJobPositions(existing);
      await onReload();
      setFeedback({
        type: 'ok',
        text:
          added > 0
            ? `Published ${added} initial job position${added === 1 ? '' : 's'} to MySQL Database.`
            : 'All 4 initial job positions are already in MySQL Database.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to publish initial job positions.',
      });
    } finally {
      setSeedingJobs(false);
    }
  };

  const openAddPos = () => {
    setEditingPos(emptyPositionDraft());
    setIsNewPos(true);
    setFeedback(null);
  };

  const openEditPos = (pos: JobPosition) => {
    const { createdAt: _c, updatedAt: _u, ...rest } = pos;
    setEditingPos({ ...rest });
    setIsNewPos(false);
    setFeedback(null);
  };

  const handleSavePos = async () => {
    if (!editingPos) return;
    if (!editingPos.title.en.trim() || !editingPos.department.trim() || !editingPos.location.trim()) {
      setFeedback({
        type: 'err',
        text: 'Job Title (English), Department, and Location are required.',
      });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await saveJobPosition(editingPos, isNewPos);
      setEditingPos(null);
      await onReload();
      setFeedback({
        type: 'ok',
        text: isNewPos ? 'Job position created.' : 'Job position updated.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save job position.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleQuickTogglePos = async (
    pos: JobPosition,
    patch: { published?: boolean; status?: JobPositionStatus }
  ) => {
    setBusy(true);
    setFeedback(null);
    try {
      const { createdAt: _c, updatedAt: _u, ...rest } = pos;
      await saveJobPosition({ ...rest, ...patch }, false);
      await onReload();
      setFeedback({ type: 'ok', text: `Updated "${pos.title.en}".` });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update job position.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePos = async (id: string) => {
    setBusy(true);
    setFeedback(null);
    try {
      await deleteJobPositionAdmin(id);
      setConfirmDeletePosId(null);
      await onReload();
      setFeedback({ type: 'ok', text: 'Job position deleted.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to delete job position.',
      });
    } finally {
      setBusy(false);
    }
  };

  const openAppDetail = (item: JobApplication) => {
    setSelectedApp(item);
    setDraftAppStatus(item.status);
    setDraftAppNotes(item.adminNotes || '');
    setConfirmDeleteAppId(null);
  };

  const handleSaveApp = async () => {
    if (!selectedApp) return;
    setBusy(true);
    setFeedback(null);
    try {
      await updateJobApplicationAdmin(selectedApp.id, {
        status: draftAppStatus,
        adminNotes: draftAppNotes,
      });
      await onReload();
      setSelectedApp({
        ...selectedApp,
        status: draftAppStatus,
        adminNotes: draftAppNotes,
      });
      setFeedback({
        type: 'ok',
        text: `Application ${selectedApp.applicationReference} updated.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update application.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteApp = async (app: JobApplication) => {
    setBusy(true);
    setFeedback(null);
    try {
      await deleteJobApplicationAdmin(app);
      if (selectedApp?.id === app.id) setSelectedApp(null);
      setConfirmDeleteAppId(null);
      await onReload();
      setFeedback({ type: 'ok', text: 'Application and uploaded files deleted.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to delete application.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handlePrivateDownload = async (storagePath: string, fileName: string) => {
    setDownloadingPath(storagePath);
    try {
      await downloadPrivateCareerFile(storagePath, fileName);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to download private file.',
      });
    } finally {
      setDownloadingPath(null);
    }
  };

  const handleExportAppsCsv = () => {
    const headers = [
      'Reference',
      'Submitted Date',
      'Status',
      'Full Name',
      'Phone',
      'Email',
      'Address',
      'Date of Birth',
      'Applied Position',
      'Preferred Position',
      'Expected Salary',
      'Highest Education',
      'Experience',
      'Introduction',
      'CV File Name',
      'CV Storage Path',
      'Admin Notes',
    ];
    const rows = filteredApplications.map((a) => [
      a.applicationReference,
      formatTimestamp(a.submittedAt, 'en'),
      a.status,
      a.fullName,
      a.phone,
      a.email,
      a.address,
      a.dateOfBirth,
      a.positionTitle,
      a.preferredPosition,
      a.expectedSalary,
      a.education,
      a.experience,
      a.introduction,
      a.cvFileName,
      a.cvStoragePath,
      a.adminNotes,
    ]);
    const dateStamp = new Date().toISOString().slice(0, 10);
    exportToCsv(`xingtai-job-applications-${dateStamp}.csv`, headers, rows);
  };

  return (
    <div className="space-y-6">
      {/* KPI Dashboard Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Job Positions
          </span>
          <div className="mt-1.5 font-mono tabular-nums text-2xl font-bold text-[#102D50]">
            {stats.totalPositions}
          </div>
          <div className="text-xs text-[#64748B] mt-0.5">
            {stats.activePositionsCount} live on public site
          </div>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Active Vacancies
          </span>
          <div className="mt-1.5 font-mono tabular-nums text-2xl font-bold text-[#2391FF]">
            {stats.activeVacancies}
          </div>
          <div className="text-xs text-[#64748B] mt-0.5">Total open headcount</div>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Total Applications
          </span>
          <div className="mt-1.5 font-mono tabular-nums text-2xl font-bold text-[#102D50]">
            {stats.totalApplications}
          </div>
          <div className="text-xs text-[#64748B] mt-0.5">All submitted candidates</div>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            New Applications
          </span>
          <div
            className={`mt-1.5 font-mono tabular-nums text-2xl font-bold ${
              stats.newApps > 0 ? 'text-[#2391FF]' : 'text-[#102D50]'
            }`}
          >
            {stats.newApps}
          </div>
          <div className="text-xs text-[#64748B] mt-0.5">Awaiting HR review</div>
        </div>
      </div>

      {/* Applications per Position Breakdown */}
      {stats.byPosition.length > 0 && (
        <div className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-[#475569] mr-1">Applications by Position:</span>
          {stats.byPosition.map(([title, count]) => (
            <span
              key={title}
              className="inline-flex items-center gap-1.5 rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[#102D50]"
            >
              <span>{title}</span>
              <strong className="font-mono tabular-nums text-[#2391FF]">{count}</strong>
            </span>
          ))}
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('positions')}
            className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs font-semibold rounded-md transition ${
              subTab === 'positions'
                ? 'bg-[#102D50] text-white'
                : 'bg-white border border-[#CBD5E1] text-[#102D50] hover:bg-[#F5F7FA]'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Job Positions ({positions.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('applications')}
            className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs font-semibold rounded-md transition ${
              subTab === 'applications'
                ? 'bg-[#102D50] text-white'
                : 'bg-white border border-[#CBD5E1] text-[#102D50] hover:bg-[#F5F7FA]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Applications ({applications.length})</span>
            {stats.newApps > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-[#2391FF] text-white font-mono text-[10px]">
                {stats.newApps}
              </span>
            )}
          </button>
        </div>

        {subTab === 'positions' && (
          <button
            type="button"
            onClick={openAddPos}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-md bg-[#2391FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#197DE2]"
          >
            <Plus className="w-4 h-4" />
            <span>Add Job Position</span>
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between rounded-md border px-4 py-2.5 text-sm ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* SUB-TAB 1: JOB POSITIONS */}
      {subTab === 'positions' && (
        <div className="space-y-4">
          {missingStarterJobs.length > 0 && (
            <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-sm font-bold text-[#102D50]">
                  Publish Initial {missingStarterJobs.length} Starter Job Position
                  {missingStarterJobs.length === 1 ? '' : 's'}
                </div>
                <p className="text-xs text-[#334155]">
                  {missingStarterJobs.map((j) => j.title.en).join(', ')} — adds missing starter
                  vacancies to MySQL Database dynamically without overwriting existing roles.
                </p>
              </div>
              <button
                type="button"
                disabled={seedingJobs}
                onClick={() => void handleSeedMissingJobs()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-[#2391FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#197DE2] disabled:opacity-60 shrink-0"
              >
                {seedingJobs ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                <span>Publish Starter Positions</span>
              </button>
            </div>
          )}

          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={posSearch}
              onChange={(e) => setPosSearch(e.target.value)}
              placeholder="Search positions by title, department, or location..."
              className="w-full rounded-md border border-[#CBD5E1] bg-white pl-9 pr-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none"
            />
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[820px]">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#475569]">
                <tr>
                  <th className="px-4 py-3">Position Title</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Type &amp; Location</th>
                  <th className="px-4 py-3 text-center">Vacancies</th>
                  <th className="px-4 py-3">Deadline</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredPositions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-sm text-[#64748B]">
                      No job positions found. Click &ldquo;Publish Starter Positions&rdquo; or
                      &ldquo;Add Job Position&rdquo; to create vacancies.
                    </td>
                  </tr>
                ) : (
                  filteredPositions.map((pos) => (
                    <tr key={pos.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#102D50]">{pos.title.en}</div>
                        <div className="text-xs text-[#64748B]">{pos.title.my}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#475569]">{pos.department}</td>
                      <td className="px-4 py-3 text-xs text-[#475569]">
                        <div className="font-medium text-[#102D50] capitalize">
                          {pos.employmentType.replace('_', '-')}
                        </div>
                        <div className="text-[#64748B]">{pos.location}</div>
                      </td>
                      <td className="px-4 py-3 text-center font-mono tabular-nums font-semibold text-[#102D50]">
                        {pos.vacancies}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-xs text-[#475569]">
                        {pos.deadline || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`inline-block rounded border px-2 py-0.5 text-[11px] font-semibold ${
                              pos.published
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {pos.published ? 'Published' : 'Draft'}
                          </span>
                          <span
                            className={`inline-block rounded border px-2 py-0.5 text-[11px] font-semibold capitalize ${
                              pos.status === 'open'
                                ? 'bg-sky-50 text-sky-700 border-sky-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {pos.status}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busy}
                            title={pos.published ? 'Unpublish' : 'Publish'}
                            onClick={() =>
                              void handleQuickTogglePos(pos, { published: !pos.published })
                            }
                            className="p-1.5 rounded border border-[#CBD5E1] text-[#475569] hover:text-[#102D50] hover:bg-[#F5F7FA]"
                          >
                            {pos.published ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void handleQuickTogglePos(pos, {
                                status: pos.status === 'open' ? 'closed' : 'open',
                              })
                            }
                            className="px-2 py-1 rounded border border-[#CBD5E1] text-[11px] font-semibold text-[#102D50] hover:bg-[#F5F7FA]"
                          >
                            {pos.status === 'open' ? 'Close' : 'Reopen'}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditPos(pos)}
                            className="p-1.5 rounded border border-[#CBD5E1] text-[#2391FF] hover:bg-[#EFF6FF]"
                            title="Edit Position"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {confirmDeletePosId === pos.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleDeletePos(pos.id)}
                                className="px-2 py-1 rounded bg-red-600 text-[11px] font-semibold text-white"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeletePosId(null)}
                                className="px-2 py-1 rounded border border-[#CBD5E1] text-[11px]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeletePosId(pos.id)}
                              className="p-1.5 rounded border border-red-200 text-red-600 hover:bg-red-50"
                              title="Delete Position"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: APPLICATIONS INBOX */}
      {subTab === 'applications' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 border-b border-[#E2E8F0] pb-2 flex-1">
              <button
                type="button"
                onClick={() => setAppStatusFilter('all')}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded transition ${
                  appStatusFilter === 'all'
                    ? 'bg-[#102D50] text-white'
                    : 'text-[#475569] hover:bg-[#E2E8F0]/60'
                }`}
              >
                All <span className="font-mono tabular-nums">({appCountsByStatus.all})</span>
              </button>
              {APP_STATUSES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => setAppStatusFilter(s.value)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded transition ${
                    appStatusFilter === s.value
                      ? 'bg-[#102D50] text-white'
                      : 'text-[#475569] hover:bg-[#E2E8F0]/60'
                  }`}
                >
                  {s.label}{' '}
                  <span className="font-mono tabular-nums">
                    ({appCountsByStatus[s.value] || 0})
                  </span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleExportAppsCsv}
              disabled={filteredApplications.length === 0}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#102D50] hover:bg-[#F5F7FA] disabled:opacity-50 shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV ({filteredApplications.length})
            </button>
          </div>

          {/* Search, Position Filter & Date Filter */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-6 relative">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={appSearch}
                onChange={(e) => setAppSearch(e.target.value)}
                placeholder="Search by applicant name, XT-JOB reference, phone, email, or education..."
                className="w-full rounded-md border border-[#CBD5E1] bg-white pl-9 pr-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-3">
              <select
                value={appPositionFilter}
                onChange={(e) => setAppPositionFilter(e.target.value)}
                className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#102D50]"
              >
                <option value="all">All Positions</option>
                {positionFilterOptions.map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3 flex items-center gap-2">
              <input
                type="date"
                value={appDateFilter}
                onChange={(e) => setAppDateFilter(e.target.value)}
                aria-label="Filter by submission date"
                className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-mono text-[#102D50]"
              />
              {appDateFilter && (
                <button
                  type="button"
                  onClick={() => setAppDateFilter('')}
                  className="p-2 text-xs text-[#64748B] hover:text-[#102D50]"
                  title="Clear date filter"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[860px]">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#475569]">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Applicant</th>
                  <th className="px-4 py-3">Applied Position</th>
                  <th className="px-4 py-3">Education</th>
                  <th className="px-4 py-3">CV File</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredApplications.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-sm text-[#64748B]">
                      No job applications match the current filters.
                    </td>
                  </tr>
                ) : (
                  filteredApplications.map((app) => (
                    <tr
                      key={app.id}
                      onClick={() => openAppDetail(app)}
                      className="hover:bg-[#F8FAFC] cursor-pointer"
                    >
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-[#102D50]">
                        {app.applicationReference}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#102D50]">{app.fullName}</div>
                        <div className="text-xs font-mono text-[#64748B]">{app.phone}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#102D50] font-medium">
                        {app.positionTitle}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#475569] max-w-[160px] truncate">
                        {app.education}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#475569]">
                        <span className="inline-flex items-center gap-1 max-w-[150px] truncate">
                          <FileText className="w-3.5 h-3.5 text-[#2391FF] shrink-0" />
                          <span className="truncate">{app.cvFileName}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded border px-2 py-0.5 text-[11px] font-semibold ${getAppStatusStyle(
                            app.status
                          )}`}
                        >
                          {APP_STATUSES.find((s) => s.value === app.status)?.label || app.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#64748B] tabular-nums">
                        {formatTimestamp(app.submittedAt, 'en')}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openAppDetail(app);
                          }}
                          className="text-xs font-semibold text-[#2391FF] hover:underline"
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* JOB POSITION ADD / EDIT MODAL */}
      {editingPos && (
        <div className="fixed inset-0 z-50 bg-[#0B203A]/50 flex items-center justify-center p-2 sm:p-4">
          <div className="w-full max-w-3xl max-h-[92vh] rounded-lg bg-white border border-[#E2E8F0] shadow-xl flex flex-col">
            <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] px-4 sm:px-6 py-3 sm:py-4">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#102D50] truncate">
                {isNewPos ? 'Add New Job Position' : `Edit Job Position: ${editingPos.title.en}`}
              </h2>
              <button type="button" onClick={() => setEditingPos(null)} className="p-1 shrink-0">
                <X className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Title (English) *
                  </label>
                  <input
                    type="text"
                    value={editingPos.title.en}
                    onChange={(e) =>
                      setEditingPos({
                        ...editingPos,
                        title: { ...editingPos.title, en: e.target.value },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Title (Myanmar Unicode)
                  </label>
                  <input
                    type="text"
                    value={editingPos.title.my}
                    onChange={(e) =>
                      setEditingPos({
                        ...editingPos,
                        title: { ...editingPos.title, my: e.target.value },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Department *
                  </label>
                  <input
                    type="text"
                    value={editingPos.department}
                    onChange={(e) => setEditingPos({ ...editingPos, department: e.target.value })}
                    placeholder="e.g. Sales & Customer Advisory"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Employment Type
                  </label>
                  <select
                    value={editingPos.employmentType}
                    onChange={(e) =>
                      setEditingPos({
                        ...editingPos,
                        employmentType: e.target.value as EmploymentType,
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#102D50]"
                  >
                    {EMPLOYMENT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Location *
                  </label>
                  <input
                    type="text"
                    value={editingPos.location}
                    onChange={(e) => setEditingPos({ ...editingPos, location: e.target.value })}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Number of Vacancies
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={editingPos.vacancies}
                    onChange={(e) =>
                      setEditingPos({
                        ...editingPos,
                        vacancies: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm font-mono tabular-nums text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Salary (Optional)
                  </label>
                  <input
                    type="text"
                    value={editingPos.salary}
                    onChange={(e) => setEditingPos({ ...editingPos, salary: e.target.value })}
                    placeholder="e.g. Negotiable / 350,000 - 500,000 MMK"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Application Deadline
                  </label>
                  <input
                    type="date"
                    value={editingPos.deadline}
                    onChange={(e) => setEditingPos({ ...editingPos, deadline: e.target.value })}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm font-mono text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Working Hours
                  </label>
                  <input
                    type="text"
                    value={editingPos.workingHours}
                    onChange={(e) =>
                      setEditingPos({ ...editingPos, workingHours: e.target.value })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">
                      Gender (Optional)
                    </label>
                    <input
                      type="text"
                      value={editingPos.genderRequirement}
                      onChange={(e) =>
                        setEditingPos({ ...editingPos, genderRequirement: e.target.value })
                      }
                      placeholder="Leave blank if open"
                      className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">
                      Age (Optional)
                    </label>
                    <input
                      type="text"
                      value={editingPos.ageRequirement}
                      onChange={(e) =>
                        setEditingPos({ ...editingPos, ageRequirement: e.target.value })
                      }
                      placeholder="e.g. 20 - 35"
                      className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Job Description (EN)
                  </label>
                  <textarea
                    rows={3}
                    value={editingPos.description.en}
                    onChange={(e) =>
                      setEditingPos({
                        ...editingPos,
                        description: { ...editingPos.description, en: e.target.value },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Job Description (MY)
                  </label>
                  <textarea
                    rows={3}
                    value={editingPos.description.my}
                    onChange={(e) =>
                      setEditingPos({
                        ...editingPos,
                        description: { ...editingPos.description, my: e.target.value },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Responsibilities (EN — one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={editingPos.responsibilities.en}
                    onChange={(e) =>
                      setEditingPos({
                        ...editingPos,
                        responsibilities: { ...editingPos.responsibilities, en: e.target.value },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Responsibilities (MY — one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={editingPos.responsibilities.my}
                    onChange={(e) =>
                      setEditingPos({
                        ...editingPos,
                        responsibilities: { ...editingPos.responsibilities, my: e.target.value },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Qualifications / Requirements (EN)
                  </label>
                  <textarea
                    rows={4}
                    value={editingPos.requirements.en}
                    onChange={(e) =>
                      setEditingPos({
                        ...editingPos,
                        requirements: { ...editingPos.requirements, en: e.target.value },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Qualifications / Requirements (MY)
                  </label>
                  <textarea
                    rows={4}
                    value={editingPos.requirements.my}
                    onChange={(e) =>
                      setEditingPos({
                        ...editingPos,
                        requirements: { ...editingPos.requirements, my: e.target.value },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Experience Required (EN)
                  </label>
                  <textarea
                    rows={2}
                    value={editingPos.experience.en}
                    onChange={(e) =>
                      setEditingPos({
                        ...editingPos,
                        experience: { ...editingPos.experience, en: e.target.value },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Experience Required (MY)
                  </label>
                  <textarea
                    rows={2}
                    value={editingPos.experience.my}
                    onChange={(e) =>
                      setEditingPos({
                        ...editingPos,
                        experience: { ...editingPos.experience, my: e.target.value },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Benefits (EN, optional)
                  </label>
                  <textarea
                    rows={2}
                    value={editingPos.benefits.en}
                    onChange={(e) =>
                      setEditingPos({
                        ...editingPos,
                        benefits: { ...editingPos.benefits, en: e.target.value },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Benefits (MY, optional)
                  </label>
                  <textarea
                    rows={2}
                    value={editingPos.benefits.my}
                    onChange={(e) =>
                      setEditingPos({
                        ...editingPos,
                        benefits: { ...editingPos.benefits, my: e.target.value },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 pt-2 border-t border-[#E2E8F0]">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#102D50]">
                  <input
                    type="checkbox"
                    checked={editingPos.published}
                    onChange={(e) =>
                      setEditingPos({ ...editingPos, published: e.target.checked })
                    }
                    className="rounded border-[#CBD5E1]"
                  />
                  <span>Published on Public Website</span>
                </label>

                <div className="inline-flex items-center gap-2 text-xs">
                  <span className="font-semibold text-[#475569]">Vacancy Status:</span>
                  <select
                    value={editingPos.status}
                    onChange={(e) =>
                      setEditingPos({
                        ...editingPos,
                        status: e.target.value as JobPositionStatus,
                      })
                    }
                    className="rounded border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs text-[#102D50]"
                  >
                    <option value="open">Open</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 border-t border-[#E2E8F0] px-4 sm:px-6 py-3.5 sm:py-4 bg-[#F8FAFC]">
              <button
                type="button"
                onClick={() => setEditingPos(null)}
                className="w-full sm:w-auto rounded-md border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#102D50]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSavePos()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-[#2391FF] px-5 py-2 text-sm font-semibold text-white hover:bg-[#197DE2] disabled:opacity-60"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                Save Position
              </button>
            </div>
          </div>
        </div>
      )}

      {/* APPLICATION DETAIL MODAL */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 bg-[#0B203A]/50 flex items-center justify-center p-2 sm:p-4">
          <div className="w-full max-w-2xl max-h-[92vh] rounded-lg bg-white border border-[#E2E8F0] shadow-xl flex flex-col">
            <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] px-4 sm:px-6 py-3 sm:py-4">
              <div className="min-w-0">
                <div className="font-mono text-xs text-[#2391FF] font-semibold">
                  {selectedApp.applicationReference}
                </div>
                <h2 className="font-display text-base sm:text-lg font-bold text-[#102D50] truncate">
                  {selectedApp.fullName}
                </h2>
              </div>
              <button type="button" onClick={() => setSelectedApp(null)} className="p-1 shrink-0">
                <X className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-sm">
              {/* Applicant Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#64748B]">Phone</div>
                  <a
                    href={`tel:${selectedApp.phone}`}
                    className="font-mono font-semibold text-[#102D50] hover:text-[#2391FF]"
                  >
                    {selectedApp.phone}
                  </a>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#64748B]">Email</div>
                  <div className="text-[#102D50] break-all">{selectedApp.email || '—'}</div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#64748B]">
                    Applied Position
                  </div>
                  <div className="font-semibold text-[#102D50]">{selectedApp.positionTitle}</div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#64748B]">
                    Submitted Date
                  </div>
                  <div className="text-[#102D50] tabular-nums">
                    {formatTimestamp(selectedApp.submittedAt, 'en')}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#64748B]">
                    Preferred Position
                  </div>
                  <div className="text-[#102D50]">{selectedApp.preferredPosition || '—'}</div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#64748B]">
                    Expected Salary
                  </div>
                  <div className="text-[#102D50]">{selectedApp.expectedSalary || '—'}</div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#64748B]">
                    Date of Birth
                  </div>
                  <div className="text-[#102D50] font-mono">{selectedApp.dateOfBirth || '—'}</div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#64748B]">
                    Highest Education
                  </div>
                  <div className="text-[#102D50] font-medium">{selectedApp.education}</div>
                </div>
                <div className="sm:col-span-2">
                  <div className="text-[11px] uppercase tracking-wider text-[#64748B]">
                    Current Address
                  </div>
                  <div className="text-[#102D50]">{selectedApp.address}</div>
                </div>
              </div>

              {selectedApp.experience && (
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                    Previous Work Experience
                  </div>
                  <div className="rounded-md border border-[#E2E8F0] p-3 text-sm text-[#334155] whitespace-pre-wrap leading-relaxed">
                    {selectedApp.experience}
                  </div>
                </div>
              )}

              {selectedApp.introduction && (
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                    Introduction / Message
                  </div>
                  <div className="rounded-md border border-[#E2E8F0] p-3 text-sm text-[#334155] whitespace-pre-wrap leading-relaxed">
                    {selectedApp.introduction}
                  </div>
                </div>
              )}

              {/* Private Admin-Only CV & Attachments */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#102D50]/80">
                  <Lock className="w-3.5 h-3.5 text-[#2391FF]" />
                  <span>Private Candidate Documents (Admin Only)</span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 py-2.5">
                  <div className="flex items-center gap-2 text-xs text-[#102D50] min-w-0">
                    <FileText className="w-4 h-4 text-[#2391FF] shrink-0" />
                    <span className="font-semibold truncate">{selectedApp.cvFileName}</span>
                    <span className="font-mono text-[#64748B] shrink-0">
                      ({formatFileSize(selectedApp.cvSizeBytes)})
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={downloadingPath === selectedApp.cvStoragePath}
                    onClick={() =>
                      void handlePrivateDownload(selectedApp.cvStoragePath, selectedApp.cvFileName)
                    }
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded bg-[#2391FF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#197DE2] disabled:opacity-60 shrink-0"
                  >
                    {downloadingPath === selectedApp.cvStoragePath ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    <span>Download CV</span>
                  </button>
                </div>

                {selectedApp.additionalDocuments?.map((docItem, idx) => (
                  <div
                    key={`${docItem.path}-${idx}`}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 rounded-md border border-[#E2E8F0] px-3.5 py-2"
                  >
                    <div className="flex items-center gap-2 text-xs text-[#102D50] min-w-0">
                      <Paperclip className="w-4 h-4 text-[#2391FF] shrink-0" />
                      <span className="truncate">{docItem.fileName}</span>
                      <span className="font-mono text-[#64748B] shrink-0">
                        ({formatFileSize(docItem.sizeBytes)})
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={downloadingPath === docItem.path}
                      onClick={() => void handlePrivateDownload(docItem.path, docItem.fileName)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2391FF] hover:underline shrink-0 self-start sm:self-auto"
                    >
                      {downloadingPath === docItem.path ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      <span>Download</span>
                    </button>
                  </div>
                ))}
              </div>

              {/* Admin Status & Internal Notes */}
              <div className="border-t border-[#E2E8F0] pt-4 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#102D50]">
                  Recruitment Status &amp; Notes
                </h3>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Application Status
                  </label>
                  <select
                    value={draftAppStatus}
                    onChange={(e) => setDraftAppStatus(e.target.value as JobApplicationStatus)}
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#102D50]"
                  >
                    {APP_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Internal HR Notes
                  </label>
                  <textarea
                    rows={3}
                    value={draftAppNotes}
                    onChange={(e) => setDraftAppNotes(e.target.value)}
                    placeholder="Interview date, phone screening notes, salary agreement..."
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 border-t border-[#E2E8F0] px-4 sm:px-6 py-3.5 sm:py-4 bg-[#F8FAFC]">
              {confirmDeleteAppId === selectedApp.id ? (
                <div className="inline-flex flex-wrap items-center gap-2">
                  <span className="text-xs text-red-700 font-medium">Confirm delete?</span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleDeleteApp(selectedApp)}
                    className="rounded bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                  >
                    Yes, Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteAppId(null)}
                    className="rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteAppId(selectedApp.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 hover:underline self-start sm:self-auto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Application
                </button>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedApp(null)}
                  className="flex-1 sm:flex-none rounded-md border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#102D50]"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleSaveApp()}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-md bg-[#2391FF] px-5 py-2 text-sm font-semibold text-white hover:bg-[#197DE2] disabled:opacity-60"
                >
                  {busy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  Save Update
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
