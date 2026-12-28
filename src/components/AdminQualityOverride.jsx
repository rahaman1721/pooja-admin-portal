import { useState, useEffect } from 'react';
import {
  Search, Loader2, Edit3, Save, CheckCircle, ShieldAlert, CheckSquare, Square,
  Layers, RefreshCw, Eye, X, Camera, Play, Volume2, MapPin, User, Phone,
  ExternalLink, RotateCcw, ZoomIn, AlertTriangle,
} from 'lucide-react';
import { useToast } from '../context/toastContextValue';
import { awsService, awsClient } from '../services/awsService';
import { formatDisplayCity } from '../utils/locationFormat';

const GRADES = ['A+', 'A', 'B', 'C', 'REJECT'];

const GRADE_SCORE_PRESETS = {
  'A+': 92,
  'A': 85,
  'B': 70,
  'C': 50,
  'REJECT': 0,
};

const OVERRIDE_REASONS = [
  'Verified healthy coconut visually & acoustically',
  'Lighting / camera glare misclassified by AI',
  'Defective shell / mold confirmed in media',
  'Non-coconut or covered lens confirmed (0%)',
];

const parseNotes = (notes) => {
  try {
    return typeof notes === 'string' && notes.trim().startsWith('{') ? JSON.parse(notes) : {};
  } catch {
    return {};
  }
};

function parseSampleImages(raw, imageUrl) {
  const list = [];
  if (Array.isArray(raw)) {
    raw.forEach((x) => { if (x) list.push(String(x)); });
  } else if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) parsed.forEach((x) => { if (x) list.push(String(x)); });
      else list.push(raw.trim());
    } catch {
      list.push(raw.trim());
    }
  }
  if (imageUrl && !list.includes(imageUrl)) list.unshift(imageUrl);
  return list;
}

const mapInspection = (insp) => {
  const meta = parseNotes(insp.inspectorNotes);
  const origScore = Number(meta.aiScore ?? insp.aiGradeScore ?? insp.aiScore ?? insp.score ?? 0);
  const isNoCoconut = meta.error === 'NO_COCONUT_DETECTED' || insp.aiGradeLabel === 'No Coconut Detected';
  const fallbackGrade = isNoCoconut
    ? 'REJECT'
    : (origScore >= 80 ? 'A' : origScore >= 60 ? 'B' : origScore >= 40 ? 'C' : 'REJECT');
  const origGrade = meta.aiGrade || meta.grade || (!isNoCoconut && insp.aiGradeLabel) || insp.aiGrade || insp.grade || fallbackGrade;

  return {
    id:             insp.id,
    batchId:        insp.inspectionId || insp.batchId || insp.id?.slice(0, 10)?.toUpperCase() || 'BATCH-???',
    seller:         meta.userName || insp.sellerName || insp.inspectorId || insp.buyerId || 'App User',
    phone:          meta.phone || '—',
    location:       formatDisplayCity(meta.location && meta.location !== 'Pollachi, Tamil Nadu' ? meta.location : (meta.location || 'Location Pending')),
    batchName:      meta.batchName || 'Standard Quality Scan',
    dateLabel:      insp.createdAt
      ? new Date(insp.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
      : 'Recent',
    aiGrade:        origGrade,
    aiScore:        origScore,
    noCoconut:      isNoCoconut,
    pictureScore:   meta.imageScore ?? null,
    videoScore:     meta.videoScore ?? null,
    audioScore:     meta.audioScore ?? null,
    scans:          parseSampleImages(insp.sampleImages, insp.imageUrl),
    videoUrl:       insp.videoUrl || null,
    audioUrl:       insp.audioUrl || null,
    manualOverride: Boolean(meta.manualOverride),
    adminGrade:     meta.adminGrade || null,
    adminScore:     meta.adminScore != null ? Number(meta.adminScore) : null,
    overrideReason: meta.overrideReason || '',
    overriddenAt:   meta.overriddenAt || null,
    _meta:          meta,
    _raw:           insp,
  };
};

function getGradeColorClass(grade, isAdminOverride = false) {
  if (isAdminOverride) return 'bg-indigo-600 shadow-sm shadow-indigo-500/20';
  const norm = String(grade || '').trim().toUpperCase();
  if (norm.startsWith('A')) return 'bg-emerald-500';
  if (norm.startsWith('B')) return 'bg-blue-500';
  if (norm.startsWith('C')) return 'bg-orange-500';
  return 'bg-rose-600';
}

function GradeResultCell({ grade, score, isAdminOverride = false, showOverrideIcon = false }) {
  const label = String(grade || '—').trim().toUpperCase();
  const displayLabel = label === 'NO COCONUT DETECTED' ? 'NO COCONUT' : label;
  const colorCls = getGradeColorClass(displayLabel, isAdminOverride);

  return (
    <div className="inline-flex items-center gap-2.5 whitespace-nowrap">
      <span
        className={`inline-flex items-center justify-center min-w-[2.1rem] h-7 px-2.5 rounded-lg text-[11px] font-black tracking-wide text-white leading-none flex-shrink-0 ${colorCls}`}
      >
        {displayLabel}
      </span>
      <span className={`text-xs font-bold tabular-nums ${isAdminOverride ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-700 dark:text-zinc-300'}`}>
        {score}%
      </span>
      {showOverrideIcon && (
        <span title="Manually Overridden" aria-label="Manually Overridden" className="inline-flex flex-shrink-0">
          <ShieldAlert size={13} className="text-indigo-500" />
        </span>
      )}
    </div>
  );
}

function ModalityPill({ label, value }) {
  const num = value !== null && value !== undefined ? Number(value) : null;
  const cls = num === null
    ? 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-white/5 dark:text-zinc-400 dark:border-white/10'
    : num >= 70
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
      : num >= 50
        ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30'
        : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30';

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border tabular-nums ${cls}`}>
      <span>{label}:</span>
      <span>{num === null ? '—' : `${num}%`}</span>
    </span>
  );
}

export default function AdminQualityOverride() {
  const { addToast } = useToast();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState('all');

  // Inspect & Override modal state
  const [inspectItem, setInspectItem] = useState(null);
  const [mediaUrls, setMediaUrls] = useState({ photos: [], video: null, audio: null, loading: false, videoError: false });
  const [lightboxUrl, setLightboxUrl] = useState(null);
  const [editGrade, setEditGrade] = useState('A');
  const [editScore, setEditScore] = useState('85');
  const [editReason, setEditReason] = useState('');
  const [savingId, setSavingId] = useState(null);

  // Batch override state
  const [selected, setSelected] = useState(new Set());
  const [batchGrade, setBatchGrade] = useState('A');
  const [batchScore, setBatchScore] = useState('85');
  const [batchReason, setBatchReason] = useState('');
  const [batchSaving, setBatchSaving] = useState(false);
  const [showBatchPanel, setShowBatchPanel] = useState(false);

  const fetchAndMapInspections = async () => {
    const inspections = await awsService.fetchInspections();
    return inspections && inspections.length > 0 ? inspections.map(mapInspection) : [];
  };

  const loadInspections = async () => {
    setRefreshing(true);
    try {
      setReports(await fetchAndMapInspections());
    } catch (err) {
      console.error('[QualityOverride] AWS fetch error:', err);
      addToast('error', 'Failed to load inspection data from AWS.');
      setReports([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const mapped = await fetchAndMapInspections();
        if (active) setReports(mapped);
      } catch (err) {
        console.error('[QualityOverride] AWS fetch error:', err);
        if (active) {
          addToast('error', 'Failed to load inspection data from AWS.');
          setReports([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── Open Inspection Report before Override ── */
  const openInspectionModal = async (report) => {
    setInspectItem(report);
    const activeGrade = report.manualOverride ? (report.adminGrade || report.aiGrade) : report.aiGrade;
    const activeScore = report.manualOverride ? (report.adminScore ?? report.aiScore) : report.aiScore;
    setEditGrade(GRADES.includes(activeGrade) ? activeGrade : (activeScore >= 80 ? 'A' : activeScore >= 60 ? 'B' : activeScore >= 40 ? 'C' : 'REJECT'));
    setEditScore(String(activeScore));
    setEditReason(report.overrideReason || '');
    setMediaUrls({ photos: [], video: null, audio: null, loading: true, videoError: false });

    try {
      const [resolvedPhotos, resolvedVideo, resolvedAudio] = await Promise.all([
        Promise.all((report.scans || []).map((p) => awsService.getFileUrl(p).catch(() => null))),
        report.videoUrl ? awsService.getFileUrl(report.videoUrl).catch(() => null) : Promise.resolve(null),
        report.audioUrl ? awsService.getFileUrl(report.audioUrl).catch(() => null) : Promise.resolve(null),
      ]);
      setMediaUrls({
        photos: resolvedPhotos.filter(Boolean),
        video: resolvedVideo || null,
        audio: resolvedAudio || null,
        loading: false,
        videoError: false,
      });
    } catch {
      setMediaUrls({ photos: [], video: null, audio: null, loading: false, videoError: false });
    }
  };

  const handleGradeChange = (nextGrade) => {
    setEditGrade(nextGrade);
    if (GRADE_SCORE_PRESETS[nextGrade] !== undefined) {
      setEditScore(String(GRADE_SCORE_PRESETS[nextGrade]));
    }
  };

  const handleSaveOverride = async () => {
    if (!inspectItem) return;
    const numScore = Number(editScore);
    if (!Number.isFinite(numScore) || numScore < 0 || numScore > 100) {
      addToast('error', 'Score must be a valid number between 0 and 100.');
      return;
    }
    const cleanReason = editReason.trim();
    if (!cleanReason) {
      addToast('error', 'Select or enter an override reason after reviewing the scan.');
      return;
    }

    const updatedNotesObj = {
      ...(inspectItem._meta || {}),
      aiGrade: inspectItem.aiGrade,
      aiScore: inspectItem.aiScore,
      adminGrade: editGrade,
      adminScore: Math.round(numScore),
      overrideReason: cleanReason,
      manualOverride: true,
      overriddenAt: new Date().toISOString(),
    };
    const updatedNotes = JSON.stringify(updatedNotesObj);

    setSavingId(inspectItem.id);
    try {
      await awsClient.models.Inspection.update({
        id: inspectItem.id,
        aiGradeLabel: editGrade,
        aiGradeScore: Math.round(numScore),
        isApproved: editGrade !== 'REJECT' && Math.round(numScore) >= 40,
        inspectorNotes: updatedNotes,
      });
      setReports((prev) => prev.map((r) =>
        r.id === inspectItem.id
          ? {
              ...r,
              manualOverride: true,
              adminGrade: editGrade,
              adminScore: Math.round(numScore),
              overrideReason: cleanReason,
              overriddenAt: updatedNotesObj.overriddenAt,
              _meta: updatedNotesObj,
            }
          : r
      ));
      addToast('success', `Override saved for ${inspectItem.batchId}.`);
      setInspectItem(null);
    } catch (err) {
      console.error('[QualityOverride] Update error:', err);
      addToast('error', 'Failed to sync quality override to AWS.');
    } finally {
      setSavingId(null);
    }
  };

  const handleRevertToAI = async () => {
    if (!inspectItem) return;
    const revertedNotesObj = {
      ...(inspectItem._meta || {}),
      aiGrade: inspectItem.aiGrade,
      aiScore: inspectItem.aiScore,
      adminGrade: null,
      adminScore: null,
      overrideReason: '',
      manualOverride: false,
      revertedAt: new Date().toISOString(),
    };
    const updatedNotes = JSON.stringify(revertedNotesObj);

    setSavingId(inspectItem.id);
    try {
      await awsClient.models.Inspection.update({
        id: inspectItem.id,
        aiGradeLabel: inspectItem.noCoconut ? 'No Coconut Detected' : inspectItem.aiGrade,
        aiGradeScore: inspectItem.aiScore,
        isApproved: inspectItem.aiGrade !== 'REJECT' && inspectItem.aiScore >= 40,
        inspectorNotes: updatedNotes,
      });
      setReports((prev) => prev.map((r) =>
        r.id === inspectItem.id
          ? {
              ...r,
              manualOverride: false,
              adminGrade: null,
              adminScore: null,
              overrideReason: '',
              overriddenAt: null,
              _meta: revertedNotesObj,
            }
          : r
      ));
      addToast('success', `Reverted ${inspectItem.batchId} back to original AI result.`);
      setInspectItem(null);
    } catch (err) {
      console.error('[QualityOverride] Revert error:', err);
      addToast('error', 'Failed to revert override in AWS.');
    } finally {
      setSavingId(null);
    }
  };

  /* ── Batch select & apply ── */
  const toggleSelect = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const filtered = reports.filter((r) => {
    const q = search.trim().toLowerCase();
    const matchesSearch = !q
      || r.batchId.toLowerCase().includes(q)
      || r.seller.toLowerCase().includes(q)
      || r.location.toLowerCase().includes(q);
    const matchesTab =
      filterTab === 'all' ? true
      : filterTab === 'rejected' ? (r.aiGrade === 'REJECT' || r.aiScore < 40 || r.noCoconut)
      : r.manualOverride;
    return matchesSearch && matchesTab;
  });

  const allSelected = filtered.length > 0 && selected.size === filtered.length;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((r) => r.id)));
    }
  };

  const handleBatchApply = async () => {
    if (selected.size === 0) {
      addToast('error', 'Select at least one scan to override.');
      return;
    }
    const numBatchScore = Number(batchScore);
    if (!Number.isFinite(numBatchScore) || numBatchScore < 0 || numBatchScore > 100) {
      addToast('error', 'Batch score must be between 0 and 100.');
      return;
    }
    const cleanReason = batchReason.trim() || `Batch admin quality override (${batchGrade} · ${Math.round(numBatchScore)}%)`;
    setBatchSaving(true);
    const targets = reports.filter((r) => selected.has(r.id));

    try {
      await Promise.all(targets.map((item) => {
        const nextNotes = JSON.stringify({
          ...(item._meta || {}),
          aiGrade: item.aiGrade,
          aiScore: item.aiScore,
          adminGrade: batchGrade,
          adminScore: Math.round(numBatchScore),
          overrideReason: cleanReason,
          manualOverride: true,
          overriddenAt: new Date().toISOString(),
        });
        return awsClient.models.Inspection.update({
          id: item.id,
          aiGradeLabel: batchGrade,
          aiGradeScore: Math.round(numBatchScore),
          isApproved: batchGrade !== 'REJECT' && Math.round(numBatchScore) >= 40,
          inspectorNotes: nextNotes,
        });
      }));
      await awsService.createNotification({
        notificationId: `QUALITY-OVERRIDE-${Date.now()}`,
        userId: 'admin',
        title: 'Quality Override Applied',
        message: JSON.stringify({ batchGrade, batchScore: Math.round(numBatchScore), count: selected.size }),
        type: 'inspection',
        isRead: true,
        createdAt: new Date().toISOString(),
      });
      setReports((prev) => prev.map((r) =>
        selected.has(r.id)
          ? { ...r, manualOverride: true, adminGrade: batchGrade, adminScore: Math.round(numBatchScore), overrideReason: cleanReason }
          : r
      ));
      addToast('success', `Batch override applied to ${selected.size} scan(s) successfully.`);
      setSelected(new Set());
      setBatchReason('');
      setShowBatchPanel(false);
    } catch (e) {
      console.error('Quality override AWS save failed:', e);
      addToast('error', 'Batch override sync to AWS failed.');
    } finally {
      setBatchSaving(false);
    }
  };

  return (
    <>
      <div className="p-4 sm:p-6 md:p-8 space-y-5 bg-slate-50/30 dark:bg-transparent min-h-full">

        {/* ── Header ── */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 dark:border-white/5 pb-5">
          <div>
            <h2 className="text-slate-900 dark:text-white font-black text-2xl sm:text-3xl tracking-tight leading-none">
              AI Quality Override
            </h2>
            <p className="text-slate-400 dark:text-zinc-500 text-xs sm:text-sm mt-2 font-semibold">
              Click any scan row to inspect Photo, 360° Video &amp; Sound evidence before overriding.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
            {selected.size > 0 && (
              <button
                type="button"
                onClick={() => setShowBatchPanel((v) => !v)}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-lg shadow-indigo-500/20"
              >
                <Layers size={14} />
                Batch Override ({selected.size})
              </button>
            )}
            <button
              type="button"
              onClick={loadInspections}
              disabled={loading || refreshing}
              title="Refresh from AWS DynamoDB"
              className="p-2.5 rounded-xl bg-white dark:bg-[#1a1a1a] border border-slate-200 dark:border-white/10 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
            </button>
            <div className="relative flex-1 sm:flex-initial">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Scan ID, User, Region..."
                className="pl-9 pr-4 py-2 bg-white dark:bg-[#1a1a1a] border border-slate-200 dark:border-white/10 rounded-xl text-xs font-medium w-full sm:w-64 outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* ── Filter Tabs ── */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex bg-white dark:bg-[#1a1a1a] border border-slate-200 dark:border-white/10 rounded-xl p-1 gap-1">
            {[
              { id: 'all', label: `All Scans (${reports.length})` },
              { id: 'rejected', label: `Rejected / Low (${reports.filter((r) => r.aiGrade === 'REJECT' || r.aiScore < 60 || r.noCoconut).length})` },
              { id: 'overridden', label: `Overridden (${reports.filter((r) => r.manualOverride).length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilterTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                  filterTab === t.id
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <span className="text-[11px] font-semibold text-slate-400 dark:text-zinc-500">
            Showing {filtered.length} inspection{filtered.length === 1 ? '' : 's'}
          </span>
        </div>

        {/* ── Batch Override Panel ── */}
        {showBatchPanel && selected.size > 0 && (
          <div className="bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 rounded-2xl p-5 flex flex-wrap items-end gap-4">
            <div className="flex items-center gap-2 self-center">
              <Layers size={16} className="text-indigo-600 dark:text-indigo-400" />
              <span className="text-indigo-800 dark:text-indigo-300 text-sm font-bold">
                Applying to {selected.size} scan(s):
              </span>
            </div>
            <div className="flex items-end gap-3 flex-wrap flex-1">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400">Grade</label>
                <select
                  value={batchGrade}
                  onChange={(e) => {
                    const g = e.target.value;
                    setBatchGrade(g);
                    if (GRADE_SCORE_PRESETS[g] !== undefined) setBatchScore(String(GRADE_SCORE_PRESETS[g]));
                  }}
                  className="min-w-[6.5rem] bg-white dark:bg-[#1a1a1a] border border-indigo-300 dark:border-indigo-500/40 rounded-lg px-2.5 py-1.5 text-sm font-bold outline-none text-slate-900 dark:text-white"
                >
                  {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400">Score %</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={batchScore}
                  onChange={(e) => setBatchScore(e.target.value)}
                  className="w-20 bg-white dark:bg-[#1a1a1a] border border-indigo-300 dark:border-indigo-500/40 rounded-lg px-2.5 py-1.5 text-sm font-bold outline-none text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex flex-col gap-1 flex-1 min-w-[200px]">
                <label className="text-[10px] font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400">Batch Reason</label>
                <input
                  type="text"
                  value={batchReason}
                  onChange={(e) => setBatchReason(e.target.value)}
                  placeholder="Optional reason for audit log..."
                  className="w-full bg-white dark:bg-[#1a1a1a] border border-indigo-300 dark:border-indigo-500/40 rounded-lg px-3 py-1.5 text-xs font-medium outline-none text-slate-900 dark:text-white"
                />
              </div>
              <button
                type="button"
                onClick={handleBatchApply}
                disabled={batchSaving}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all"
              >
                {batchSaving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
                {batchSaving ? 'Applying...' : 'Apply to All'}
              </button>
              <button
                type="button"
                onClick={() => { setShowBatchPanel(false); setSelected(new Set()); }}
                className="px-3 py-2 text-xs font-bold text-slate-500 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-white transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* ── Table ── */}
        <div className="w-full max-h-[540px] overflow-x-auto overflow-y-auto bg-white dark:bg-[#1a1a1a] border border-slate-200 dark:border-white/10 rounded-2xl shadow-sm">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-50/95 dark:bg-[#18191c]/95 backdrop-blur-sm">
              <tr className="border-b border-slate-100 dark:border-white/5 text-[11px] text-slate-400 uppercase tracking-wider font-extrabold">
                <th className="px-4 py-3.5 w-10">
                  <button type="button" onClick={toggleSelectAll} className="text-slate-400 hover:text-indigo-500 transition-colors" aria-label="Select all scans">
                    {allSelected ? <CheckSquare size={16} className="text-indigo-500" /> : <Square size={16} />}
                  </button>
                </th>
                <th className="px-4 py-3.5 whitespace-nowrap">Scan ID / Time</th>
                <th className="px-4 py-3.5 whitespace-nowrap">User / Location</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Modalities</th>
                <th className="px-4 py-3.5 whitespace-nowrap">AI Result</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Final / Admin Result</th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            {loading ? (
              <tbody>
                <tr>
                  <td colSpan={7} className="py-14 text-center">
                    <Loader2 className="animate-spin text-indigo-500 mx-auto" size={24} />
                  </td>
                </tr>
              </tbody>
            ) : filtered.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={7} className="py-14 text-center text-slate-400 font-bold uppercase text-xs tracking-wider">
                    No scan reports found.
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {filtered.map((r) => {
                  const isSelected = selected.has(r.id);
                  return (
                    <tr
                      key={r.id}
                      onClick={() => openInspectionModal(r)}
                      className={`hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors cursor-pointer ${isSelected ? 'bg-indigo-50/50 dark:bg-indigo-500/5' : ''}`}
                    >
                      <td className="px-4 py-4 align-middle" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => toggleSelect(r.id)}
                          aria-label={isSelected ? `Deselect ${r.batchId}` : `Select ${r.batchId}`}
                          className="text-slate-300 hover:text-indigo-500 transition-colors"
                        >
                          {isSelected ? <CheckSquare size={16} className="text-indigo-500" /> : <Square size={16} />}
                        </button>
                      </td>
                      <td className="px-4 py-4 align-middle">
                        <p className="text-slate-900 dark:text-white font-bold text-xs whitespace-nowrap">{r.batchId}</p>
                        <p className="text-slate-400 dark:text-zinc-500 text-[10px] font-medium mt-0.5 whitespace-nowrap">{r.dateLabel}</p>
                      </td>
                      <td className="px-4 py-4 align-middle">
                        <p className="text-slate-800 dark:text-zinc-200 text-xs font-semibold whitespace-nowrap">{r.seller}</p>
                        <p className="text-slate-400 dark:text-zinc-500 text-[10px] font-medium mt-0.5 truncate max-w-[180px]">{r.location}</p>
                      </td>
                      <td className="px-4 py-4 align-middle">
                        <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                          <ModalityPill label="P" value={r.pictureScore} />
                          <ModalityPill label="V" value={r.videoScore} />
                          <ModalityPill label="S" value={r.audioScore} />
                        </div>
                      </td>
                      <td className="px-4 py-4 align-middle">
                        <GradeResultCell grade={r.aiGrade} score={r.aiScore} />
                      </td>
                      <td className="px-4 py-4 align-middle">
                        {r.manualOverride ? (
                          <div>
                            <GradeResultCell grade={r.adminGrade} score={r.adminScore} isAdminOverride showOverrideIcon />
                            {r.overrideReason && (
                              <p className="text-[10px] text-slate-400 dark:text-zinc-500 mt-1 truncate max-w-[200px]" title={r.overrideReason}>
                                {r.overrideReason}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 dark:text-zinc-500 font-medium italic whitespace-nowrap">Same as AI</span>
                        )}
                      </td>
                      <td className="px-4 py-4 align-middle text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => openInspectionModal(r)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-white hover:bg-indigo-50 hover:border-indigo-300 dark:hover:bg-indigo-500/15 dark:hover:border-indigo-500/30 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all"
                        >
                          {r.manualOverride ? <Edit3 size={12} /> : <Eye size={12} />}
                          {r.manualOverride ? 'Inspect / Edit' : 'Inspect & Override'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            )}
          </table>
        </div>
      </div>

      {/* ── Inspection Review & Quality Override Modal ── */}
      {inspectItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto"
          onClick={() => setInspectItem(null)}
        >
          <div
            className="bg-slate-50 dark:bg-[#141518] border border-slate-200 dark:border-white/10 rounded-3xl w-full max-w-4xl max-h-[92vh] overflow-y-auto shadow-2xl my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sticky Modal Header */}
            <div className="sticky top-0 z-20 flex items-center justify-between gap-4 px-6 py-4 bg-white/95 dark:bg-[#18191d]/95 backdrop-blur-md border-b border-slate-200 dark:border-white/10">
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                  Inspection Evidence &amp; Quality Override
                </p>
                <div className="flex flex-wrap items-center gap-2.5 mt-0.5">
                  <h3 className="text-slate-900 dark:text-white font-black text-base tracking-tight">{inspectItem.batchId}</h3>
                  <span className="text-xs text-slate-400 dark:text-zinc-500 font-semibold">· {inspectItem.dateLabel}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectItem(null)}
                className="p-2 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-colors"
                aria-label="Close inspection modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Captured Scan Evidence */}
              <div className="lg:col-span-7 space-y-4">
                {inspectItem.noCoconut && (
                  <div className="flex items-start gap-2.5 px-4 py-3 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300">
                    <AlertTriangle size={16} className="mt-0.5 flex-shrink-0" />
                    <div className="text-xs">
                      <p className="font-black uppercase tracking-wider">No Coconut Detected by Edge AI</p>
                      <p className="font-medium mt-0.5 opacity-90">
                        Verify the photo and 360° video below before overriding this 0% rejection.
                      </p>
                    </div>
                  </div>
                )}

                {/* User / Region Info Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    { icon: User, label: 'Account', value: inspectItem.seller },
                    { icon: Phone, label: 'Mobile', value: inspectItem.phone },
                    { icon: MapPin, label: 'Location', value: inspectItem.location },
                  ].map(({ icon: Icon, label, value }) => (
                    <div key={label} className="bg-white dark:bg-[#1a1b1f] rounded-xl px-3 py-2.5 border border-slate-200/80 dark:border-white/10 flex items-center gap-2.5">
                      <Icon size={14} className="text-indigo-500 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 dark:text-zinc-500">{label}</p>
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{value || '—'}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Captured Photo */}
                <div className="bg-white dark:bg-[#1a1b1f] rounded-2xl border border-slate-200/80 dark:border-white/10 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-white/10">
                    <div className="flex items-center gap-2">
                      <Camera size={15} className="text-orange-500" />
                      <span className="text-xs font-black text-slate-900 dark:text-white">Captured Photo</span>
                    </div>
                    <ModalityPill label="Score" value={inspectItem.pictureScore} />
                  </div>
                  {mediaUrls.loading ? (
                    <p className="p-6 text-xs text-slate-400 text-center font-semibold">Loading photo from S3...</p>
                  ) : mediaUrls.photos.length > 0 ? (
                    <div className="p-4 flex flex-wrap gap-3">
                      {mediaUrls.photos.map((url, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setLightboxUrl(url)}
                          className="relative group rounded-xl overflow-hidden border border-slate-200 dark:border-white/10 w-36 h-36 bg-black flex-shrink-0"
                        >
                          <img src={url} alt={`Coconut capture ${idx + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                          <span className="absolute inset-x-1.5 bottom-1.5 bg-black/70 text-white text-[10px] font-bold rounded-full py-1 px-2 flex items-center justify-center gap-1">
                            <ZoomIn size={11} /> Zoom
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="p-5 text-xs text-slate-400 text-center font-semibold">No captured photo attached</p>
                  )}
                </div>

                {/* 360° Video */}
                <div className="bg-white dark:bg-[#1a1b1f] rounded-2xl border border-slate-200/80 dark:border-white/10 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-white/10">
                    <div className="flex items-center gap-2">
                      <Play size={15} className="text-indigo-500" />
                      <span className="text-xs font-black text-slate-900 dark:text-white">360° Video</span>
                    </div>
                    <ModalityPill label="Score" value={inspectItem.videoScore} />
                  </div>
                  {mediaUrls.loading ? (
                    <p className="p-6 text-xs text-slate-400 text-center font-semibold">Loading 360° video...</p>
                  ) : mediaUrls.video ? (
                    <div className="p-4 space-y-2">
                      {!mediaUrls.videoError ? (
                        <video
                          src={mediaUrls.video}
                          controls
                          playsInline
                          preload="metadata"
                          onError={() => setMediaUrls((prev) => ({ ...prev, videoError: true }))}
                          className="w-full max-h-60 rounded-xl bg-black object-contain"
                        />
                      ) : (
                        <div className="rounded-xl bg-slate-100 dark:bg-black/30 p-4 text-center">
                          <p className="text-xs text-slate-500 font-semibold">Browser could not render inline video preview.</p>
                        </div>
                      )}
                      <div className="flex justify-end">
                        <a
                          href={mediaUrls.video}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                        >
                          <ExternalLink size={11} /> Open / Download Video
                        </a>
                      </div>
                    </div>
                  ) : (
                    <p className="p-5 text-xs text-slate-400 text-center font-semibold">No video attached</p>
                  )}
                </div>

                {/* Acoustic Sound */}
                <div className="bg-white dark:bg-[#1a1b1f] rounded-2xl border border-slate-200/80 dark:border-white/10 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-white/10">
                    <div className="flex items-center gap-2">
                      <Volume2 size={15} className="text-emerald-500" />
                      <span className="text-xs font-black text-slate-900 dark:text-white">Acoustic Tap Sound</span>
                    </div>
                    <ModalityPill label="Score" value={inspectItem.audioScore} />
                  </div>
                  {mediaUrls.loading ? (
                    <p className="p-5 text-xs text-slate-400 text-center font-semibold">Loading audio...</p>
                  ) : mediaUrls.audio ? (
                    <div className="p-4 space-y-2">
                      <audio
                        src={mediaUrls.audio}
                        controls
                        preload="auto"
                        onLoadedMetadata={(e) => {
                          const el = e.currentTarget;
                          if (el.duration === Infinity) {
                            el.currentTime = 1e6;
                            const restore = () => { el.currentTime = 0; el.removeEventListener('timeupdate', restore); };
                            el.addEventListener('timeupdate', restore);
                          }
                        }}
                        className="w-full"
                      />
                      <div className="flex justify-end">
                        <a
                          href={mediaUrls.audio}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                        >
                          <ExternalLink size={11} /> Open / Download Audio
                        </a>
                      </div>
                    </div>
                  ) : (
                    <p className="p-5 text-xs text-slate-400 text-center font-semibold">No tap audio attached</p>
                  )}
                </div>
              </div>

              {/* Right: Original AI vs Admin Override Decision Panel */}
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-white dark:bg-[#1a1b1f] rounded-2xl border border-slate-200/80 dark:border-white/10 p-5 space-y-4">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-zinc-500">Original Edge AI Result</p>
                    <div className="mt-2.5 flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-100 dark:border-white/5">
                      <GradeResultCell grade={inspectItem.aiGrade} score={inspectItem.aiScore} />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                        {inspectItem.aiGrade === 'REJECT' ? 'Rejected' : 'Approved'}
                      </span>
                    </div>
                  </div>

                  {inspectItem.manualOverride && (
                    <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20">
                      <p className="text-[10px] font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                        Current Active Admin Override
                      </p>
                      <div className="mt-2">
                        <GradeResultCell grade={inspectItem.adminGrade} score={inspectItem.adminScore} isAdminOverride showOverrideIcon />
                      </div>
                      {inspectItem.overrideReason && (
                        <p className="text-[11px] text-indigo-800 dark:text-indigo-300 mt-1.5 font-medium">
                          Reason: {inspectItem.overrideReason}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-100 dark:border-white/10 space-y-3.5">
                    <p className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                      Apply Quality Override
                    </p>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-zinc-500 mb-1.5">
                          Final Grade
                        </label>
                        <select
                          value={editGrade}
                          onChange={(e) => handleGradeChange(e.target.value)}
                          className="w-full bg-slate-50 dark:bg-[#141518] border border-slate-200 dark:border-white/15 rounded-xl px-3 py-2 text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white"
                        >
                          {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-zinc-500 mb-1.5">
                          Final Score (%)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={editScore}
                          onChange={(e) => setEditScore(e.target.value)}
                          className="w-full bg-slate-50 dark:bg-[#141518] border border-slate-200 dark:border-white/15 rounded-xl px-3 py-2 text-sm font-bold tabular-nums outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-zinc-500 mb-1.5">
                        Override Reason (Required)
                      </label>
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {OVERRIDE_REASONS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setEditReason(preset)}
                            className={`text-[10px] px-2.5 py-1 rounded-full font-semibold border transition-colors text-left ${
                              editReason === preset
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-slate-50 dark:bg-white/5 text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-white/10 hover:border-indigo-400'
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                      <textarea
                        rows={3}
                        value={editReason}
                        onChange={(e) => setEditReason(e.target.value)}
                        placeholder="State why this scan grade/score is being overridden..."
                        className="w-full bg-slate-50 dark:bg-[#141518] border border-slate-200 dark:border-white/15 rounded-xl px-3 py-2 text-xs font-medium outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white resize-none"
                      />
                    </div>

                    <div className="flex flex-col gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleSaveOverride}
                        disabled={savingId === inspectItem.id}
                        className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20 transition-all"
                      >
                        {savingId === inspectItem.id ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                        {savingId === inspectItem.id ? 'Saving to AWS...' : 'Save Override to AWS'}
                      </button>

                      {inspectItem.manualOverride && (
                        <button
                          type="button"
                          onClick={handleRevertToAI}
                          disabled={savingId === inspectItem.id}
                          className="w-full py-2 px-4 bg-slate-100 dark:bg-white/5 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-slate-600 dark:text-zinc-300 hover:text-rose-600 dark:hover:text-rose-400 border border-slate-200 dark:border-white/10 rounded-xl text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all"
                        >
                          <RotateCcw size={13} /> Revert to Original AI ({inspectItem.aiGrade} · {inspectItem.aiScore}%)
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Fullscreen Photo Lightbox ── */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
          onClick={() => setLightboxUrl(null)}
        >
          <div className="relative max-w-3xl w-full flex flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
            <div className="w-full flex items-center justify-between text-white">
              <span className="text-xs font-bold uppercase tracking-widest text-zinc-300">Captured Scan Photo</span>
              <div className="flex items-center gap-2">
                <a
                  href={lightboxUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1"
                >
                  <ExternalLink size={12} /> Open Original
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxUrl(null)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                  aria-label="Close photo preview"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <img src={lightboxUrl} alt="Captured scan full preview" className="max-h-[82vh] w-auto rounded-2xl border border-white/15 shadow-2xl object-contain bg-black" />
          </div>
        </div>
      )}
    </>
  );
}
