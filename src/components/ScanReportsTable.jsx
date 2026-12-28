import { Fragment, useState, useEffect } from 'react';
import { Download, Search, Eye, X, RefreshCw, Play, Volume2, Camera, MapPin, User, Phone, FileText, ZoomIn, ExternalLink, ChevronDown, ChevronUp } from 'lucide-react';
import { useToast } from '../context/toastContextValue';
import { generateScanPDF } from '../utils/PDFGenerator';
import { awsService } from '../services/awsService';
import { formatDisplayCity, isCoordinateString, resolveCityNameAsync } from '../utils/locationFormat';

function ScoreBadge({ score, noCoconut = false }) {
  if (noCoconut) {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black border text-rose-700 bg-rose-50 border-rose-200 dark:text-rose-300 dark:bg-rose-500/15 dark:border-rose-500/30 whitespace-nowrap">
        0% · No Coconut
      </span>
    );
  }
  const cls = score >= 80
    ? 'text-orange-700 bg-orange-50 border-orange-200 dark:text-orange-300 dark:bg-orange-500/15 dark:border-orange-500/30'
    : score >= 60
      ? 'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-500/15 dark:border-amber-500/30'
      : 'text-rose-700 bg-rose-50 border-rose-200 dark:text-rose-300 dark:bg-rose-500/15 dark:border-rose-500/30';
  return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black border ${cls}`}>{score}%</span>;
}

function getGradeMeta(score, explicitGrade, noCoconut = false) {
  if (noCoconut) {
    return { code: 'NO COCONUT', title: 'No Coconut Detected — AI Score 0%', tone: 'red', accent: '#EF4444' };
  }
  const g = String(explicitGrade || (score >= 80 ? 'A' : score >= 60 ? 'B' : score >= 40 ? 'C' : 'REJECT')).toUpperCase();
  if (g === 'A+' || g === 'A' || score >= 80) {
    return { code: g === 'A+' ? 'GRADE A+' : 'GRADE A', title: 'Certified Export Grade Coconut', tone: 'orange', accent: '#FF7138' };
  }
  if (g === 'B' || score >= 60) {
    return { code: 'GRADE B', title: 'Domestic Commercial Grade Coconut', tone: 'amber', accent: '#D97706' };
  }
  if (g === 'C' || score >= 40) {
    return { code: 'GRADE C', title: 'Local Mandi Grade Coconut', tone: 'amber', accent: '#EA580C' };
  }
  return { code: 'REJECTED', title: 'Below Export Quality Threshold', tone: 'red', accent: '#EF4444' };
}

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

/* Aligned 240° segmented speedometer matching mobile AnalysisScoreCard */
function ReportSpeedometer({ score }) {
  const size = 240;
  const cx = size / 2;
  const cy = size / 2 + 12;
  const R = 78;
  const START_DEG = 150;
  const SWEEP = 240;
  const progress = Math.max(0, Math.min(1, Number(score || 0) / 100));
  const toRad = (d) => (d * Math.PI) / 180;
  const polar = (deg, r) => ({
    x: cx + r * Math.cos(toRad(deg)),
    y: cy + r * Math.sin(toRad(deg)),
  });
  const arcPath = (a, b, r) => {
    const s = polar(a, r);
    const e = polar(b, r);
    return `M ${s.x} ${s.y} A ${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${e.x} ${e.y}`;
  };

  const numSegs = 24;
  const degPerSeg = SWEEP / numSegs;
  const needleAngle = START_DEG + progress * SWEEP;
  const tip = polar(needleAngle, R - 10);
  const tail = polar(needleAngle + 180, 12);
  const lowPos = polar(START_DEG + 4, R + 28);
  const medPos = polar(START_DEG + SWEEP * 0.5, R + 28);
  const highPos = polar(START_DEG + SWEEP - 4, R + 28);
  const activeColor = score >= 80 ? '#FF854A' : score >= 60 ? '#F59E0B' : '#EF4444';

  return (
    <div className="flex justify-center my-2">
      <svg width={size} height={192} viewBox={`0 0 ${size} 192`} className="overflow-visible">
        <path
          d={arcPath(START_DEG, START_DEG + SWEEP, R + 13)}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.14"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        {Array.from({ length: numSegs }, (_, i) => {
          const s = START_DEG + i * degPerSeg;
          const e = s + degPerSeg - 3;
          const mid = ((s + e) / 2 - START_DEG) / SWEEP;
          const filled = mid <= progress;
          return (
            <path
              key={i}
              d={arcPath(s, e, R)}
              fill="none"
              stroke={filled ? activeColor : '#94A3B8'}
              strokeOpacity={filled ? 0.95 : 0.22}
              strokeWidth="13"
              strokeLinecap="butt"
            />
          );
        })}
        <text x={lowPos.x - 10} y={lowPos.y + 4} fontSize="10" fontWeight="800" fill="#94A3B8" textAnchor="middle">LOW</text>
        <text x={medPos.x} y={medPos.y - 2} fontSize="10" fontWeight="800" fill="#F59E0B" textAnchor="middle">MED</text>
        <text x={highPos.x + 12} y={highPos.y + 4} fontSize="10" fontWeight="800" fill="#94A3B8" textAnchor="middle">HIGH</text>

        <line x1={tail.x} y1={tail.y} x2={tip.x} y2={tip.y} stroke={activeColor} strokeWidth="3.5" strokeLinecap="round" />
        <circle cx={cx} cy={cy} r="7" fill={activeColor} />
        <circle cx={cx} cy={cy} r="3" fill="#ffffff" />
      </svg>
    </div>
  );
}

export default function ScanReportsTable() {
  const [query, setQuery]               = useState('');
  const [modalityFilter, setModalityFilter] = useState('all');
  const [reportsData, setReportsData]   = useState([]);
  const [expandedRowId, setExpandedRowId] = useState(null);
  const [previewData, setPreviewData]   = useState(null);
  const [lightboxUrl, setLightboxUrl]   = useState(null);
  const [mediaUrls, setMediaUrls]       = useState({ photos: [], video: null, audio: null, loading: false, videoError: false });
  const [loading, setLoading]           = useState(true);

  const { addToast } = useToast();

  const fetchFormattedInspections = async () => {
    const inspections = await awsService.fetchInspections();
    if (inspections && inspections.length > 0) {
      return inspections.map((ins, i) => {
        let notes;
        try { notes = JSON.parse(ins.inspectorNotes || '{}'); } catch { notes = {}; }

        const score = Number(ins.aiGradeScore ?? 0);
        const overridden = Boolean(notes.manualOverride && notes.adminGrade);
        const noCoconut = overridden
          ? false
          : (notes.error === 'NO_COCONUT_DETECTED' || ins.aiGradeLabel === 'No Coconut Detected' || (score === 0 && Number(ins.defectPercentage) === 0));
        const rawLoc = notes.location && notes.location !== 'Pollachi, Tamil Nadu'
          ? notes.location
          : (notes.location || 'Location Pending');
        const cityLoc = formatDisplayCity(rawLoc);
        return {
          id: ins.inspectionId || ins.id || `REP-${2000 + i}`,
          date: ins.createdAt
            ? new Date(ins.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
            : 'Recent',
          createdTs: ins.createdAt ? new Date(ins.createdAt).getTime() : 0,
          userId: notes.userId || ins.buyerId || 'USR-?',
          userName: notes.userName || 'App User',
          location: cityLoc,
          rawLocation: rawLoc,
          phone: notes.phone || '—',
          batchName: notes.batchName || 'Standard Quality Scan',
          score,
          noCoconut,
          grade: overridden ? notes.adminGrade : (notes.grade || (score >= 80 ? 'A' : score >= 60 ? 'B' : score >= 40 ? 'C' : 'REJECT')),
          gradeLabel: ins.aiGradeLabel || '',
          isGuest: notes.guestMode || String(notes.userId || ins.buyerId || '').startsWith('GST-'),
          scans: parseSampleImages(ins.sampleImages, ins.imageUrl),
          videoUrl: ins.videoUrl || null,
          audioUrl: ins.audioUrl || null,
          pictureScore: notes.imageScore ?? null,
          videoScore: notes.videoScore ?? null,
          audioScore: notes.audioScore ?? null,
          rawData: ins,
        };
      });
    }
    return [];
  };

  const loadLiveInspections = async () => {
    setLoading(true);
    try {
      setReportsData(await fetchFormattedInspections());
    } catch (e) {
      console.warn('Inspections live error:', e);
      setReportsData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await fetchFormattedInspections();
        if (active) {
          setReportsData(data);
          data.filter((d) => isCoordinateString(d.rawLocation)).slice(0, 10).forEach(async (item) => {
            const resolved = await resolveCityNameAsync(item.rawLocation);
            if (active && resolved && !isCoordinateString(resolved)) {
              setReportsData((prev) => prev.map((r) => (r.id === item.id ? { ...r, location: resolved } : r)));
            }
          });
        }
      } catch (e) {
        console.warn('Inspections live error:', e);
        if (active) setReportsData([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const filtered = reportsData.filter(r => {
    const q = query.trim().toLowerCase();
    const matchesQuery = !q
      || (r.userName || '').toLowerCase().includes(q)
      || (r.batchName || '').toLowerCase().includes(q)
      || (r.location || '').toLowerCase().includes(q)
      || (r.id || '').toLowerCase().includes(q);
    const isRejected = r.noCoconut || Number(r.score) < 40 || String(r.grade || '').toUpperCase() === 'REJECT';
    const matchesModality =
      modalityFilter === 'all' ? true
      : modalityFilter === 'sound_fail' ? (r.audioScore != null && Number(r.audioScore) < 60)
      : modalityFilter === 'video_fail' ? (r.videoScore != null && Number(r.videoScore) < 60)
      : modalityFilter === 'photo_fail' ? (r.pictureScore != null && Number(r.pictureScore) < 60)
      : isRejected;
    return matchesQuery && matchesModality;
  });

  const handleDownload = async (r) => {
    addToast('success', `Preparing complete PDF report for ${r.id}...`);
    try {
      const firstPhotoKey = r.scans?.[0] || null;
      const resolvedPhoto = firstPhotoKey
        ? await awsService.getFileUrl(firstPhotoKey).catch(() => null)
        : null;
      await generateScanPDF({ ...r, photoUrl: resolvedPhoto || r.imageUrl || null });
    } catch (_e) {
      addToast('error', 'Failed to generate PDF document.');
    }
  };

  const handlePreview = async (r) => {
    setPreviewData(r);
    setMediaUrls({ photos: [], video: null, audio: null, loading: true, videoError: false });
    try {
      const [resolvedPhotos, resolvedVideo, resolvedAudio] = await Promise.all([
        Promise.all((r.scans || []).map((p) => awsService.getFileUrl(p))),
        r.videoUrl ? awsService.getFileUrl(r.videoUrl) : Promise.resolve(null),
        r.audioUrl ? awsService.getFileUrl(r.audioUrl) : Promise.resolve(null),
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

  const modalityBadge = (val) => {
    if (val === null || val === undefined) {
      return { text: 'NOT ANALYSED', cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-white/5 dark:text-zinc-400 dark:border-white/10' };
    }
    if (val >= 70) {
      return { text: `${val}% · PASS`, cls: 'bg-orange-50 text-[#F76B35] border-[#FFB58F] dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30' };
    }
    if (val >= 50) {
      return { text: `${val}% · FAIR`, cls: 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30' };
    }
    return { text: `${val}% · FAIL`, cls: 'bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30' };
  };

  const gradeMeta = previewData ? getGradeMeta(previewData.score, previewData.grade, previewData.noCoconut) : null;
  const picBadge = previewData ? modalityBadge(previewData.pictureScore) : null;
  const vidBadge = previewData ? modalityBadge(previewData.videoScore) : null;
  const audBadge = previewData ? modalityBadge(previewData.audioScore) : null;
  const soundOverallPass = previewData?.audioScore !== null && previewData?.audioScore !== undefined
    ? previewData.audioScore >= 60
    : (previewData?.score >= 60 && previewData?.grade !== 'REJECT');

  return (
    <>
      <div className="bg-white/80 dark:bg-[#1a1a1a] border border-slate-200/80 dark:border-white/5 shadow-sm rounded-3xl overflow-hidden">
        <div className="px-4 md:px-8 py-5 md:py-6 border-b border-slate-100 dark:border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/70 dark:bg-[#1a1a1a]">
          <div>
            <h3 className="text-slate-900 dark:text-white font-black text-lg md:text-xl tracking-tight leading-none">Scan Reports Archive</h3>
            <p className="text-slate-600 dark:text-zinc-400 text-xs md:text-sm mt-2 font-bold">Real AI scores, GPS origin &amp; attached scan media — AWS DynamoDB + S3.</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={loadLiveInspections}
              disabled={loading}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-white/5 transition-all"
              title="Refresh from DynamoDB"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>
            <div className="flex items-center gap-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2 w-full sm:w-72 shadow-sm">
              <Search size={14} className="text-slate-500 dark:text-zinc-500 flex-shrink-0" />
              <input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search Report ID (SCN-...), user, location..."
                className="bg-transparent text-slate-900 dark:text-white text-sm placeholder-slate-400 dark:placeholder-zinc-600 outline-none w-full font-bold"
              />
            </div>
          </div>
        </div>

        <div className="px-4 md:px-6 py-3 border-b border-slate-100 dark:border-white/5 flex flex-wrap items-center gap-2 bg-white/60 dark:bg-[#16171a]">
          {[
            { id: 'all', label: 'All Scans', count: reportsData.length },
            { id: 'sound_fail', label: 'Sound Fail', count: reportsData.filter(r => r.audioScore != null && Number(r.audioScore) < 60).length },
            { id: 'video_fail', label: 'Video Fail', count: reportsData.filter(r => r.videoScore != null && Number(r.videoScore) < 60).length },
            { id: 'photo_fail', label: 'Photo Fail', count: reportsData.filter(r => r.pictureScore != null && Number(r.pictureScore) < 60).length },
            { id: 'rejected', label: 'Rejected / No Coconut', count: reportsData.filter(r => r.noCoconut || Number(r.score) < 40 || String(r.grade || '').toUpperCase() === 'REJECT').length },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => { setModalityFilter(f.id); setExpandedRowId(null); }}
              className={`px-3 py-1.5 rounded-full text-[11px] font-black uppercase tracking-wider transition-all border inline-flex items-center gap-1.5 ${
                modalityFilter === f.id
                  ? 'bg-[#FF7138] text-white border-[#FF7138] shadow-sm'
                  : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-zinc-400 border-slate-200 dark:border-white/10 hover:bg-slate-200 dark:hover:bg-white/10'
              }`}
            >
              <span>{f.label}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${modalityFilter === f.id ? 'bg-white/25 text-white' : 'bg-black/10 dark:bg-white/10'}`}>
                {f.count}
              </span>
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-transparent">
                {['Report ID', 'Timestamp', 'Account', 'Mobile', 'Location', 'Batch / Lot', 'AI Score', 'Actions'].map(col => (
                  <th key={col} className="px-3 md:px-4 py-3.5 text-[10px] font-black text-slate-500 dark:text-zinc-500 uppercase tracking-widest whitespace-nowrap">{col}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {filtered.map((r) => {
                const isExpanded = expandedRowId === r.id;
                const rowGrade = getGradeMeta(r.score, r.grade, r.noCoconut);
                return (
                  <Fragment key={r.id}>
                    <tr
                      onClick={() => setExpandedRowId(isExpanded ? null : r.id)}
                      className="hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors group cursor-pointer"
                    >
                      <td className="px-3 md:px-4 py-3.5 font-mono text-[11px] font-bold text-slate-500 dark:text-zinc-500 uppercase tracking-tight whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          {isExpanded ? <ChevronUp size={13} className="text-[#FF7138]" /> : <ChevronDown size={13} className="text-slate-400" />}
                          <span>{r.id}</span>
                        </div>
                      </td>
                      <td className="px-3 md:px-4 py-3.5 text-slate-700 dark:text-zinc-300 text-xs font-bold whitespace-nowrap">{r.date}</td>
                      <td className="px-3 md:px-4 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <p className="text-slate-900 dark:text-white font-extrabold text-xs md:text-sm tracking-tight">{r.userName}</p>
                          {r.isGuest && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider bg-orange-50 dark:bg-orange-500/15 text-[#F76B35] dark:text-orange-300 border border-orange-200 dark:border-orange-500/30">
                              Guest
                            </span>
                          )}
                        </div>
                        <p className="text-slate-500 dark:text-zinc-500 text-[10px] font-bold mt-0.5 uppercase tracking-widest">{r.userId}</p>
                      </td>
                      <td className="px-3 md:px-4 py-3.5 text-slate-600 dark:text-zinc-400 text-xs font-semibold whitespace-nowrap">{r.phone}</td>
                      <td className="px-3 md:px-4 py-3.5 text-slate-600 dark:text-zinc-400 text-xs font-semibold max-w-[160px] truncate">{r.location}</td>
                      <td className="px-3 md:px-4 py-3.5">
                        <p className="text-slate-900 dark:text-zinc-300 font-extrabold text-xs tracking-tight leading-tight">{r.batchName}</p>
                        {(modalityFilter !== 'all' || r.noCoconut) && (
                          <p className="text-[10px] font-bold text-rose-600 dark:text-rose-400 mt-1 whitespace-nowrap">
                            {r.noCoconut
                              ? 'No Coconut Detected'
                              : `Photo ${r.pictureScore ?? '—'}% · Video ${r.videoScore ?? '—'}% · Sound ${r.audioScore ?? '—'}%`}
                          </p>
                        )}
                      </td>
                      <td className="px-3 md:px-4 py-3.5 whitespace-nowrap"><ScoreBadge score={r.score} noCoconut={r.noCoconut} /></td>
                      <td className="px-3 md:px-4 py-3.5 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handlePreview(r)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-orange-50 dark:bg-orange-500/15 border border-orange-200 dark:border-orange-500/30 text-[#F76B35] dark:text-orange-300 hover:bg-orange-100 dark:hover:bg-orange-500/25 rounded-full text-[10px] font-black uppercase tracking-wider transition-all"
                          >
                            <Eye size={12} />
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownload(r)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-white/10 rounded-full text-[10px] font-black uppercase tracking-wider transition-all"
                          >
                            <Download size={12} className="text-indigo-500" />
                            PDF
                          </button>
                        </div>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-slate-50/90 dark:bg-white/[0.03]">
                        <td colSpan={8} className="px-4 md:px-6 py-3.5 border-t border-slate-100 dark:border-white/5">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-200">
                                {rowGrade.code} — {rowGrade.title}
                              </span>
                              <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 font-bold text-slate-600 dark:text-zinc-300">
                                Photo: {r.noCoconut ? '0%' : (r.pictureScore != null ? `${r.pictureScore}%` : 'N/A')}
                              </span>
                              <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 font-bold text-slate-600 dark:text-zinc-300">
                                Video: {r.noCoconut ? '0%' : (r.videoScore != null ? `${r.videoScore}%` : 'N/A')}
                              </span>
                              <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 font-bold text-slate-600 dark:text-zinc-300">
                                Sound: {r.noCoconut ? '0%' : (r.audioScore != null ? `${r.audioScore}%` : 'N/A')}
                              </span>
                              <span className="text-slate-500 dark:text-zinc-400 font-semibold">
                                Origin: {r.location}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handlePreview(r)}
                              className="text-[11px] font-black text-[#FF7138] hover:underline uppercase tracking-wider"
                            >
                              Open Full Report &amp; Media →
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="py-20 text-center">
              <p className="text-slate-500 dark:text-zinc-500 text-sm font-bold uppercase tracking-widest">
                {loading ? 'Loading scan reports from AWS DynamoDB…' : 'No matching reports in AWS DynamoDB.'}
              </p>
            </div>
          )}
        </div>

        <div className="px-4 md:px-8 py-4 border-t border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-transparent">
          <p className="text-slate-500 dark:text-zinc-500 text-[10px] font-black uppercase tracking-widest">
            Displaying {filtered.length} live reports from AWS DynamoDB
          </p>
        </div>
      </div>

      {/* ── ANALYSIS RESULT MODAL (Aligned with Mobile App Warm Tangerine UI) ── */}
      {previewData && gradeMeta && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4" onClick={() => setPreviewData(null)}>
          <div
            className="bg-[#F7F6F2] dark:bg-[#141518] rounded-3xl shadow-2xl border border-slate-200 dark:border-white/10 w-full max-w-lg overflow-hidden max-h-[92vh] flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 bg-white dark:bg-[#1a1b1f] border-b border-slate-200/80 dark:border-white/10 flex-shrink-0">
              <div className="min-w-0">
                <p className="text-[10px] font-black text-[#F76B35] uppercase tracking-widest">Analysis Result</p>
                <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">{previewData.id}</h2>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={() => handleDownload(previewData)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-white rounded-full text-[10px] font-black uppercase tracking-wider shadow transition-opacity hover:opacity-95"
                  style={{ background: 'linear-gradient(180deg, #FF854A 0%, #FF7138 100%)' }}
                >
                  <Download size={12} /> Print / PDF
                </button>
                <button
                  onClick={() => setPreviewData(null)}
                  className="p-2 rounded-full text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-white/10"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto flex-1 p-4 sm:p-5 space-y-4">

              {previewData.noCoconut && (
                <div className="rounded-2xl bg-rose-50 dark:bg-rose-500/10 border-2 border-rose-300 dark:border-rose-500/40 px-4 py-3 text-left">
                  <p className="text-xs font-black text-rose-800 dark:text-rose-300 uppercase tracking-wide">
                    Final Verdict: Rejected – No Coconut Detected
                  </p>
                  <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-300/90 mt-1">
                    No coconut detected in the submitted image/video (blank surface, camera covered, or non-coconut object). Good: 0% · Bad: 0%.
                  </p>
                </div>
              )}

              {/* Score Gauge Card */}
              <div className="bg-white dark:bg-[#1a1b1f] rounded-2xl border border-[#eeebe0] dark:border-white/10 p-5 text-center shadow-sm">
                <p className="text-[10px] font-extrabold text-slate-400 dark:text-zinc-500 uppercase tracking-[0.2em] mb-1">
                  {previewData.noCoconut ? 'No Coconut Detected' : 'Quality Score'}
                </p>
                <p className="text-5xl sm:text-6xl font-black text-slate-900 dark:text-white tracking-tighter leading-none">{previewData.score}%</p>
                <p className="text-xs font-bold mt-2" style={{ color: gradeMeta.accent }}>
                  ● {previewData.noCoconut ? 'No Coconut Detected' : 'Recent Scan'} · {previewData.date}
                </p>

                <ReportSpeedometer score={previewData.score} />

                <div className="grid grid-cols-2 gap-3 mt-2">
                  <div className="rounded-xl py-3 px-3 bg-[#FFF6F0] dark:bg-orange-500/10 border border-[#FFB58F]/50 dark:border-orange-500/25">
                    <p className="text-[10px] font-black text-[#FF7138] dark:text-orange-300 uppercase tracking-widest">Good</p>
                    <p className="text-2xl font-black text-[#FF7138] dark:text-orange-300 mt-0.5">{previewData.score}%</p>
                  </div>
                  <div className="rounded-xl py-3 px-3 bg-[#FEF2F2] dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25">
                    <p className="text-[10px] font-black text-rose-600 dark:text-rose-400 uppercase tracking-widest">Bad</p>
                    <p className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-0.5">{previewData.noCoconut ? 0 : Math.max(0, 100 - previewData.score)}%</p>
                  </div>
                </div>
              </div>

              {/* Pooja Quality Grade Card */}
              <div
                className="bg-white dark:bg-[#1a1b1f] rounded-2xl border border-[#eeebe0] dark:border-white/10 p-4 flex items-center justify-between gap-3 shadow-sm"
                style={{ borderLeft: `4px solid ${gradeMeta.accent}` }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#FFF6F0] dark:bg-orange-500/15 flex items-center justify-center flex-shrink-0 text-[#FF7138] font-black">
                    ★
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-black text-slate-900 dark:text-white truncate">Pooja Quality</p>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 font-semibold truncate">{gradeMeta.title}</p>
                  </div>
                </div>
                <span
                  className="text-[10px] font-black px-3 py-1.5 rounded-full border flex-shrink-0"
                  style={{ color: gradeMeta.accent, borderColor: `${gradeMeta.accent}66`, background: `${gradeMeta.accent}14` }}
                >
                  {gradeMeta.code}
                </span>
              </div>

              <p className="text-[10px] font-extrabold text-slate-400 dark:text-zinc-500 uppercase tracking-[0.18em] px-1">3-Level Inspection</p>

              {/* Picture Analysis Card */}
              <div className="bg-white dark:bg-[#1a1b1f] rounded-2xl border border-[#eeebe0] dark:border-white/10 shadow-sm overflow-hidden">
                <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-100 dark:border-white/10">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#FFF6F0] dark:bg-orange-500/15 flex items-center justify-center text-[#FF7138] flex-shrink-0">
                      <Camera size={16} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-slate-900 dark:text-white">Picture Analysis</p>
                      <p className="text-[10px] text-slate-400 dark:text-zinc-500 font-semibold truncate">Visual surface photo &amp; model output</p>
                    </div>
                  </div>
                  <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border flex-shrink-0 ${picBadge.cls}`}>
                    {picBadge.text}
                  </span>
                </div>

                {mediaUrls.loading ? (
                  <p className="px-4 py-5 text-xs text-slate-400 dark:text-zinc-500 text-center font-semibold">Loading attached photo...</p>
                ) : mediaUrls.photos.length > 0 ? (
                  <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {mediaUrls.photos.map((src, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setLightboxUrl(src)}
                        className="group relative block w-full text-left rounded-xl overflow-hidden border border-slate-200 dark:border-white/10 bg-black cursor-pointer"
                      >
                        <img src={src} alt={`Scan ${i + 1}`} className="w-full h-44 object-cover group-hover:opacity-90 transition-opacity" />
                        <span className="absolute bottom-2 right-2 px-2 py-1 rounded-lg bg-black/70 text-white text-[10px] font-bold flex items-center gap-1">
                          <ZoomIn size={11} /> Click to preview
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="mx-4 my-3 rounded-xl bg-slate-100 dark:bg-black/30 h-20 flex items-center justify-center border border-dashed border-slate-300 dark:border-white/10">
                    <p className="text-xs text-slate-500 dark:text-zinc-500 font-semibold">No image attached to this report</p>
                  </div>
                )}
              </div>

              {/* Video Analysis Card */}
              <div className="bg-white dark:bg-[#1a1b1f] rounded-2xl border border-[#eeebe0] dark:border-white/10 shadow-sm overflow-hidden">
                <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-100 dark:border-white/10">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#FFF6F0] dark:bg-orange-500/15 flex items-center justify-center text-[#FF7138] flex-shrink-0">
                      <Play size={15} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-slate-900 dark:text-white">Video Analysis</p>
                      <p className="text-[10px] text-slate-400 dark:text-zinc-500 font-semibold truncate">6-second rotation capture</p>
                    </div>
                  </div>
                  <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border flex-shrink-0 ${vidBadge.cls}`}>
                    {vidBadge.text}
                  </span>
                </div>

                {mediaUrls.loading ? (
                  <p className="px-4 py-5 text-xs text-slate-400 dark:text-zinc-500 text-center font-semibold">Loading attached video...</p>
                ) : mediaUrls.video ? (
                  <div className="p-4 space-y-2">
                    {mediaUrls.videoError ? (
                      <div className="rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 p-4 text-center">
                        <p className="text-xs font-bold text-amber-800 dark:text-amber-300">
                          Browser could not decode inline video codec. Use the download link below to view locally.
                        </p>
                      </div>
                    ) : (
                      <video
                        src={mediaUrls.video}
                        controls
                        playsInline
                        preload="auto"
                        onError={() => setMediaUrls((prev) => ({ ...prev, videoError: true }))}
                        onLoadedMetadata={(e) => {
                          const el = e.currentTarget;
                          if (el.duration === Infinity) {
                            el.currentTime = 1e6;
                            const restore = () => { el.currentTime = 0; el.removeEventListener('timeupdate', restore); };
                            el.addEventListener('timeupdate', restore);
                          }
                        }}
                        className="w-full max-h-64 rounded-xl bg-black border border-slate-200 dark:border-white/10"
                      />
                    )}
                    <div className="flex justify-end">
                      <a href={mediaUrls.video} target="_blank" rel="noopener noreferrer" className="text-[11px] font-bold text-[#FF7138] hover:underline flex items-center gap-1">
                        <ExternalLink size={11} /> Open / Download Video
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="mx-4 my-3 rounded-xl bg-slate-100 dark:bg-black/30 h-20 flex items-center justify-center border border-dashed border-slate-300 dark:border-white/10">
                    <p className="text-xs text-slate-500 dark:text-zinc-500 font-semibold">No video attached to this report</p>
                  </div>
                )}
              </div>

              {/* Sound Analysis Card */}
              <div className="bg-white dark:bg-[#1a1b1f] rounded-2xl border border-[#eeebe0] dark:border-white/10 shadow-sm overflow-hidden">
                <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-100 dark:border-white/10">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#FFF6F0] dark:bg-orange-500/15 flex items-center justify-center text-[#FF7138] flex-shrink-0">
                      <Volume2 size={16} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-slate-900 dark:text-white">Sound Analysis</p>
                      <p className="text-[10px] text-slate-400 dark:text-zinc-500 font-semibold truncate">Tap audio Good / Bad detection</p>
                    </div>
                  </div>
                  <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border flex-shrink-0 ${audBadge.cls}`}>
                    {audBadge.text}
                  </span>
                </div>

                <div className="p-4 flex items-center gap-4">
                  <div className="relative w-16 h-16 flex-shrink-0">
                    <div className="w-10 h-10 rounded-full bg-[#C26A38] absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 shadow-md" />
                    {['top-0 left-1/2 -translate-x-1/2', 'bottom-0 left-1/2 -translate-x-1/2', 'top-1/2 left-0 -translate-y-1/2', 'top-1/2 right-0 -translate-y-1/2'].map((pos, idx) => (
                      <span
                        key={idx}
                        className={`absolute ${pos} w-4 h-4 rounded-full border-2 border-white dark:border-[#1a1b1f] flex items-center justify-center text-[8px] font-black text-white ${
                          soundOverallPass ? 'bg-[#FF854A]' : 'bg-rose-500'
                        }`}
                      >
                        {soundOverallPass ? '✓' : '!'}
                      </span>
                    ))}
                  </div>
                  <div className="flex-1 grid grid-cols-2 gap-2">
                    {['TOP', 'BTM', 'LEFT', 'RIGHT'].map((side) => (
                      <div key={side} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5">
                        <span className="text-[9px] font-black text-slate-500 dark:text-zinc-400">{side}</span>
                        <span className={`text-[10px] font-bold ${
                          previewData.audioScore === null
                            ? 'text-slate-400 dark:text-zinc-500'
                            : soundOverallPass
                              ? 'text-[#F76B35] dark:text-orange-300'
                              : 'text-rose-600 dark:text-rose-400'
                        }`}>
                          {previewData.audioScore === null ? 'Not analysed' : soundOverallPass ? 'Good' : 'Bad'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {mediaUrls.loading ? (
                  <p className="px-4 pb-4 text-xs text-slate-400 dark:text-zinc-500 text-center font-semibold">Loading tap audio...</p>
                ) : mediaUrls.audio ? (
                  <div className="px-4 pb-4 space-y-2">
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
                      <a href={mediaUrls.audio} target="_blank" rel="noopener noreferrer" className="text-[11px] font-bold text-[#FF7138] hover:underline flex items-center gap-1">
                        <ExternalLink size={11} /> Open / Download Audio
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="mx-4 mb-4 rounded-xl bg-slate-100 dark:bg-black/30 py-3 flex items-center justify-center border border-dashed border-slate-300 dark:border-white/10">
                    <p className="text-xs text-slate-500 dark:text-zinc-500 font-semibold">No tap audio attached to this report</p>
                  </div>
                )}
              </div>

              {/* Clean 2x2 Info Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { icon: User, label: 'Account', value: previewData.userName },
                  { icon: MapPin, label: 'Location', value: previewData.location },
                  { icon: Phone, label: 'Mobile', value: previewData.phone },
                  { icon: FileText, label: 'Report ID', value: previewData.id },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="bg-white dark:bg-[#1a1b1f] rounded-xl px-3.5 py-2.5 border border-[#eeebe0] dark:border-white/10 flex items-center gap-2.5">
                    <Icon size={14} className="text-[#FF7138] flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[9px] font-black text-slate-400 dark:text-zinc-500 uppercase tracking-widest">{label}</p>
                      <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5 truncate">{value || '—'}</p>
                    </div>
                  </div>
                ))}
              </div>

            </div>
          </div>
        </div>
      )}

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
          onClick={() => setLightboxUrl(null)}
        >
          <div className="relative max-w-3xl w-full flex flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
            <div className="w-full flex items-center justify-between text-white">
              <span className="text-xs font-bold uppercase tracking-widest text-zinc-300">Captured Scan Photo Preview</span>
              <div className="flex items-center gap-2">
                <a
                  href={lightboxUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1"
                >
                  <ExternalLink size={12} /> Open Fullscreen
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxUrl(null)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                  aria-label="Close image preview"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <img src={lightboxUrl} alt="Full captured scan" className="max-h-[82vh] w-auto rounded-2xl border border-white/15 shadow-2xl object-contain bg-black" />
          </div>
        </div>
      )}
    </>
  );
}
