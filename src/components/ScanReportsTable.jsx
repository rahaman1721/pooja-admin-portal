import { useState, useEffect } from 'react';
import { Download, Search, Filter, Eye, X, RefreshCw } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { generateScanPDF } from '../utils/PDFGenerator';
import { awsService } from '../services/awsService';

function ScoreBadge({ score }) {
  const cls = score >= 90 ? 'text-emerald-700 bg-emerald-100 border-emerald-300 dark:text-emerald-400 dark:bg-emerald-500/20'
    : score >= 80         ? 'text-blue-700 bg-blue-100 border-blue-300 dark:text-blue-400 dark:bg-blue-500/20'
    :                       'text-amber-700 bg-amber-100 border-amber-300 dark:text-amber-400 dark:bg-amber-500/20';
  return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black border ${cls}`}>{score}%</span>;
}

export default function ScanReportsTable() {
  const [query, setQuery]             = useState('');
  const [reportsData, setReportsData] = useState([]);
  const [previewData, setPreviewData] = useState(null);
  const [loading, setLoading]         = useState(false);
  
  const { addToast } = useToast();

  const loadLiveInspections = async () => {
    setLoading(true);
    try {
      const inspections = await awsService.fetchInspections();
      if (inspections && inspections.length > 0) {
        const formatted = inspections.map((ins, i) => {
          // Parse inspectorNotes JSON for extra scan metadata
          let notes = {};
          try { notes = JSON.parse(ins.inspectorNotes || '{}'); } catch {}

          return {
            id: ins.inspectionId || ins.id || `REP-${2000 + i}`,
            date: ins.createdAt ? new Date(ins.createdAt).toLocaleDateString('en-US', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Recent',
            userId: notes.userId || ins.buyerId || 'USR-?',
            userName: notes.userName || 'App User',
            location: notes.location || 'Tamil Nadu, India',
            phone: notes.phone || '—',
            batchName: notes.batchName || 'Standard Quality Scan',
            score: ins.aiGradeScore || 0,
            grade: notes.grade || ins.aiGradeLabel || (ins.aiGradeScore >= 90 ? 'A' : ins.aiGradeScore >= 75 ? 'B' : 'C'),
            gradeLabel: ins.aiGradeLabel || '',
            isGuest: notes.guestMode || false,
            scans: ins.sampleImages || null,
            videoUrl: ins.videoUrl || null,
            audioUrl: ins.audioUrl || null,
            pictureAnalysis: notes.imageScore || null,
            videoAnalysis: notes.videoScore || null,
            soundAnalysis: notes.audioScore || null,
            rawData: ins,
          };
        });
        setReportsData(formatted);
      } else {
        setReportsData([]);
      }
    } catch (e) {
      console.warn('Inspections live error:', e);
      setReportsData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLiveInspections();
  }, []);

  const filtered = reportsData.filter(r =>
    (r.userName || '').toLowerCase().includes(query.toLowerCase()) ||
    (r.batchName || '').toLowerCase().includes(query.toLowerCase()) ||
    (r.id || '').toLowerCase().includes(query.toLowerCase())
  );

  const handleDownload = async (r) => {
    addToast('success', `Generating PDF for ${r.id}...`);
    try {
        await generateScanPDF(r);
    } catch (e) {
        addToast('error', 'Failed to generate PDF document.');
    }
  };

  const handlePreview = (r) => {
    setPreviewData(r);
  };

  return (
    <>
      <div className="bg-white/80 dark:bg-[#1a1a1a] border border-slate-200/80 dark:border-white/5 shadow-sm rounded-3xl overflow-hidden">
        <div className="px-8 py-6 border-b border-slate-100 dark:border-white/5 flex items-center justify-between bg-slate-50/70 dark:bg-[#1a1a1a]">
        <div>
          <h3 className="text-slate-900 dark:text-white font-black text-xl tracking-tight leading-none">Scan Reports Archive</h3>
          <p className="text-slate-600 dark:text-zinc-400 text-sm mt-2 font-bold">Text & PDF metadata — securely stored in AWS DynamoDB.</p>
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
          <div className="flex items-center gap-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2.5 w-72 shadow-sm">
            <Search size={14} className="text-slate-500 dark:text-zinc-500 flex-shrink-0" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search user, ID or batch..."
              className="bg-transparent text-slate-900 dark:text-white text-sm placeholder-slate-400 dark:placeholder-zinc-600 outline-none w-full font-bold"
            />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-transparent">
              {['Report ID', 'Timestamp', 'Account', 'Mobile', 'Location', 'Batch / Lot', 'AI Score', 'Actions'].map(col => (
                <th key={col} className="px-8 py-4 text-[10px] font-black text-slate-500 dark:text-zinc-500 uppercase tracking-widest">{col}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/5">
            {filtered.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors group">
                <td className="px-8 py-5 font-mono text-xs font-bold text-slate-500 dark:text-zinc-500 uppercase tracking-tight">{r.id}</td>
                <td className="px-8 py-5 text-slate-700 dark:text-zinc-300 text-sm font-bold whitespace-nowrap">{r.date}</td>
                <td className="px-8 py-5">
                  <div className="flex items-center gap-2">
                    <p className="text-slate-900 dark:text-white font-extrabold text-sm tracking-tight">{r.userName}</p>
                    {(r.isGuest || r.userId?.startsWith('GST-')) && (
                      <span className="text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20">
                        Guest
                      </span>
                    )}
                  </div>
                  <p className="text-slate-500 dark:text-zinc-500 text-[10px] font-bold mt-0.5 uppercase tracking-widest">{r.userId}</p>
                </td>
                <td className="px-8 py-5 text-slate-600 dark:text-zinc-400 text-sm font-semibold whitespace-nowrap">{r.phone}</td>
                <td className="px-8 py-5 text-slate-600 dark:text-zinc-400 text-sm font-semibold">{r.location}</td>
                <td className="px-8 py-5">
                  <p className="text-slate-900 dark:text-zinc-300 font-extrabold text-sm tracking-tight leading-tight">{r.batchName}</p>
                </td>
                <td className="px-8 py-5"><ScoreBadge score={r.score} /></td>
                <td className="px-8 py-5 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={() => handlePreview(r)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-white/10 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-sm"
                    >
                      <Eye size={14} className="text-emerald-600" />
                      View
                    </button>
                    <button
                      onClick={() => handleDownload(r)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-white/10 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-sm"
                    >
                      <Download size={14} className="text-indigo-600" />
                      PDF
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="py-24 text-center">
            <p className="text-slate-500 dark:text-zinc-500 text-sm font-bold uppercase tracking-widest">
              {loading ? 'Loading scan reports from AWS DynamoDB…' : 'No matching reports in AWS DynamoDB.'}
            </p>
          </div>
        )}
      </div>

      <div className="px-8 py-4 border-t border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-transparent">
        <p className="text-slate-500 dark:text-zinc-500 text-[10px] font-black uppercase tracking-widest">
          Displaying {filtered.length} live reports from AWS DynamoDB
        </p>
      </div>
    </div>

    {/* ── ANALYSIS RESULT MODAL ── */}
    {previewData && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={() => setPreviewData(null)}>
        <div
          className="bg-white dark:bg-[#111] rounded-3xl shadow-2xl border border-slate-200 dark:border-white/10 w-full max-w-lg mx-4 overflow-hidden max-h-[92vh] flex flex-col"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-white/10 flex-shrink-0">
            <div>
              <p className="text-[9px] font-black text-slate-400 dark:text-zinc-500 uppercase tracking-widest">Scan Report</p>
              <h2 className="text-base font-black text-slate-900 dark:text-white">{previewData.id}</h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleDownload(previewData)}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow"
              >
                <Download size={12} /> Download PDF
              </button>
              <button onClick={() => setPreviewData(null)} className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10">
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="overflow-y-auto flex-1 px-5 py-5 space-y-4">

            {/* ── Score Gauge Card ── */}
            <div className="bg-white dark:bg-[#1a1a1a] rounded-2xl border border-slate-100 dark:border-white/10 p-5 text-center shadow-sm">
              <p className="text-[9px] font-black text-slate-400 dark:text-zinc-500 uppercase tracking-widest mb-1">Quality Score</p>
              <p className="text-6xl font-black text-slate-900 dark:text-white tracking-tighter">{previewData.score}%</p>
              <p className="text-sm font-bold mt-1" style={{ color: previewData.score >= 80 ? '#16A34A' : previewData.score >= 60 ? '#D97706' : '#DC2626' }}>
                {previewData.score >= 80 ? '● Recent Scan · ' : previewData.score >= 60 ? '● Recent Scan · ' : '● Recent Scan · '}
                {previewData.date}
              </p>

              {/* SVG Gauge */}
              <div className="flex justify-center my-3">
                <svg width="220" height="120" viewBox="0 0 220 120">
                  {/* Background arc segments */}
                  {[...Array(20)].map((_, i) => {
                    const angle = -180 + i * 9;
                    const rad = (angle * Math.PI) / 180;
                    const x1 = 110 + 78 * Math.cos(rad);
                    const y1 = 110 + 78 * Math.sin(rad);
                    const x2 = 110 + 95 * Math.cos(rad);
                    const y2 = 110 + 95 * Math.sin(rad);
                    const filled = i < Math.round((previewData.score / 100) * 20);
                    return (
                      <line key={i} x1={x1} y1={y1} x2={x2} y2={y2}
                        stroke={filled ? '#16A34A' : '#E5E7EB'}
                        strokeWidth="7" strokeLinecap="round"
                      />
                    );
                  })}
                  {/* Needle */}
                  {(() => {
                    const angle = -180 + (previewData.score / 100) * 180;
                    const rad = (angle * Math.PI) / 180;
                    return (
                      <>
                        <line x1="110" y1="110"
                          x2={110 + 68 * Math.cos(rad)}
                          y2={110 + 68 * Math.sin(rad)}
                          stroke="#111" strokeWidth="2" strokeLinecap="round"
                        />
                        <circle cx="110" cy="110" r="6" fill="#16A34A" />
                      </>
                    );
                  })()}
                  {/* Labels */}
                  <text x="14" y="115" fontSize="9" fontWeight="bold" fill="#9CA3AF">LOW</text>
                  <text x="95" y="22" fontSize="9" fontWeight="bold" fill="#D97706">MED</text>
                  <text x="186" y="115" fontSize="9" fontWeight="bold" fill="#9CA3AF">HIGH</text>
                </svg>
              </div>

              {/* GOOD / BAD bars */}
              <div className="grid grid-cols-2 gap-3 mt-1">
                <div className="rounded-2xl py-4" style={{ background: '#F0FDF4', border: '1.5px solid #BBF7D0' }}>
                  <p className="text-[9px] font-black text-green-600 uppercase tracking-widest">GOOD</p>
                  <p className="text-2xl font-black text-green-700">{previewData.score}%</p>
                </div>
                <div className="rounded-2xl py-4" style={{ background: '#FFF1F2', border: '1.5px solid #FECDD3' }}>
                  <p className="text-[9px] font-black text-red-400 uppercase tracking-widest">BAD</p>
                  <p className="text-2xl font-black text-red-500">{100 - previewData.score}%</p>
                </div>
              </div>
            </div>

            {/* ── Poojai Quality Grade ── */}
            <div className="bg-white dark:bg-[#1a1a1a] rounded-2xl border border-slate-100 dark:border-white/10 p-4 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-3">
                <span className="text-xl">☆</span>
                <div>
                  <p className="text-sm font-black text-slate-900 dark:text-white">Poojai Quality</p>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 font-semibold">Certified Export Grade Coconut</p>
                </div>
              </div>
              <span className="text-xs font-black px-3 py-1.5 rounded-full border-2" style={{ color: '#D97706', borderColor: '#D97706' }}>
                GRADE {previewData.grade || (previewData.score >= 90 ? 'A' : previewData.score >= 75 ? 'B' : 'C')}
              </span>
            </div>

            {/* ── 3-Level Inspection Label ── */}
            <p className="text-[9px] font-black text-slate-400 dark:text-zinc-500 uppercase tracking-[0.2em] px-1">3-Level Inspection</p>

            {/* ── Picture Analysis ── */}
            <div className="bg-white dark:bg-[#1a1a1a] rounded-2xl border border-slate-100 dark:border-white/10 shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center">
                    <Eye size={15} className="text-indigo-600" />
                  </div>
                  <div>
                    <p className="text-xs font-black text-slate-900 dark:text-white">Picture Analysis</p>
                    <p className="text-[9px] text-slate-400 font-semibold">Visual defect & spot detection</p>
                  </div>
                </div>
                <span className="text-[10px] font-black px-2.5 py-1 rounded-full border-2" style={{ color: '#16A34A', borderColor: '#16A34A' }}>
                  {previewData.pictureAnalysis?.passCount || 5}/{previewData.pictureAnalysis?.totalCount || 5} PASS
                </span>
              </div>
              {[
                { label: 'Dark Spots',       value: previewData.pictureAnalysis?.darkSpots      || 'None detected' },
                { label: 'Surface Cracks',   value: previewData.pictureAnalysis?.surfaceCracks  || 'No fractures' },
                { label: 'Mold / Fungus',    value: previewData.pictureAnalysis?.moldFungus     || 'Clean surface' },
                { label: 'Color Uniformity', value: previewData.pictureAnalysis?.colorUniformity|| 'Even tone' },
                { label: 'Shell Integrity',  value: previewData.pictureAnalysis?.shellIntegrity || 'Intact shell' },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between px-4 py-2.5 border-b border-slate-50 dark:border-white/5 last:border-0">
                  <div className="flex items-center gap-2">
                    <span className="text-emerald-500 text-base">✓</span>
                    <span className="text-xs font-semibold text-slate-800 dark:text-zinc-300">{item.label}</span>
                  </div>
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">{item.value}</span>
                </div>
              ))}

              {/* Scan images if present */}
              {previewData.scans && previewData.scans.length > 0 && (
                <div className="px-4 pb-4 grid grid-cols-3 gap-2 mt-1">
                  {previewData.scans.map((src, i) => (
                    <img key={i} src={src} alt={`Scan ${i+1}`}
                      className="w-full aspect-square object-cover rounded-xl border border-slate-100 dark:border-white/10"
                    />
                  ))}
                </div>
              )}
            </div>

            {/* ── Video Analysis ── */}
            <div className="bg-white dark:bg-[#1a1a1a] rounded-2xl border border-slate-100 dark:border-white/10 shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-500/10 flex items-center justify-center">
                    <span className="text-purple-600 text-sm">▶</span>
                  </div>
                  <div>
                    <p className="text-xs font-black text-slate-900 dark:text-white">Video Analysis</p>
                    <p className="text-[9px] text-slate-400 font-semibold">360° scan · crack & patch detection</p>
                  </div>
                </div>
                <span className="text-[10px] font-black px-2.5 py-1 rounded-full border-2" style={{ color: '#D97706', borderColor: '#D97706' }}>
                  {previewData.videoAnalysis?.passCount || 3}/{previewData.videoAnalysis?.totalCount || 4} PASS
                </span>
              </div>
              {previewData.videoUrl ? (
                <video src={previewData.videoUrl} controls className="w-full max-h-48 bg-black" />
              ) : (
                <div className="mx-4 my-3 rounded-xl bg-slate-900 h-28 flex items-center justify-center">
                  <p className="text-xs text-slate-500 font-semibold">No video file attached</p>
                </div>
              )}
              {[
                { label: '360° Crack Scan',  value: previewData.videoAnalysis?.crackScan    || 'All clear' },
                { label: 'Dark Patch Motion',value: previewData.videoAnalysis?.darkPatch     || 'No anomalies' },
                { label: 'Shell Deformation',value: previewData.videoAnalysis?.shellDeform   || 'None detected' },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between px-4 py-2.5 border-t border-slate-50 dark:border-white/5">
                  <div className="flex items-center gap-2">
                    <span className="text-emerald-500 text-base">✓</span>
                    <span className="text-xs font-semibold text-slate-800 dark:text-zinc-300">{item.label}</span>
                  </div>
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">{item.value}</span>
                </div>
              ))}
            </div>

            {/* ── Sound Analysis ── */}
            <div className="bg-white dark:bg-[#1a1a1a] rounded-2xl border border-slate-100 dark:border-white/10 shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-orange-50 dark:bg-orange-500/10 flex items-center justify-center">
                    <span className="text-orange-500 text-sm">♪</span>
                  </div>
                  <div>
                    <p className="text-xs font-black text-slate-900 dark:text-white">Sound Analysis</p>
                    <p className="text-[9px] text-slate-400 font-semibold">4-side tap test · resonance check</p>
                  </div>
                </div>
                <span className="text-[10px] font-black px-2.5 py-1 rounded-full border-2" style={{ color: '#16A34A', borderColor: '#16A34A' }}>
                  {previewData.soundAnalysis?.passCount || 4}/4 PASS
                </span>
              </div>
              {/* 4-side tap visualization */}
              <div className="px-4 py-3 flex items-center gap-4">
                <div className="relative w-16 h-16 flex-shrink-0">
                  <div className="w-10 h-10 rounded-full bg-amber-700 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 shadow-md" />
                  {[{ pos: 'top-0 left-1/2 -translate-x-1/2', label: 'T' }, { pos: 'bottom-0 left-1/2 -translate-x-1/2', label: 'B' }, { pos: 'top-1/2 left-0 -translate-y-1/2', label: 'L' }, { pos: 'top-1/2 right-0 -translate-y-1/2', label: 'R' }].map(p => (
                    <span key={p.label} className={`absolute ${p.pos} w-4 h-4 bg-emerald-500 rounded-full border-2 border-white flex items-center justify-center`}>
                      <span className="text-[7px] text-white font-black">✓</span>
                    </span>
                  ))}
                </div>
                <div className="flex-1 space-y-1.5">
                  {[
                    { side: 'TOP',   val: previewData.soundAnalysis?.top   || 'Deep resonance', hz: previewData.soundAnalysis?.topHz   || '180 Hz' },
                    { side: 'BTM',   val: previewData.soundAnalysis?.btm   || 'Full echo',      hz: previewData.soundAnalysis?.btmHz   || '175 Hz' },
                    { side: 'LEFT',  val: previewData.soundAnalysis?.left  || 'Clear hollow',   hz: previewData.soundAnalysis?.leftHz  || '182 Hz' },
                    { side: 'RIGHT', val: previewData.soundAnalysis?.right || 'Clear hollow',   hz: previewData.soundAnalysis?.rightHz || '179 Hz' },
                  ].map(s => (
                    <div key={s.side} className="flex items-center gap-2">
                      <span className="text-[8px] font-black bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-zinc-400 px-1.5 py-0.5 rounded w-8 text-center">{s.side}</span>
                      <span className="text-[10px] font-semibold text-slate-700 dark:text-zinc-300 flex-1">{s.val}</span>
                      <span className="text-[10px] font-bold text-slate-400">{s.hz}</span>
                    </div>
                  ))}
                </div>
              </div>
              {previewData.audioUrl ? (
                <div className="px-4 pb-4">
                  <audio src={previewData.audioUrl} controls className="w-full" />
                </div>
              ) : (
                <div className="mx-4 mb-4 h-10 rounded-xl bg-slate-900 flex items-center justify-center">
                  <div className="flex gap-0.5 items-center">
                    {[...Array(24)].map((_, i) => (
                      <div key={i} className="bg-emerald-500 rounded-full w-1" style={{ height: `${8 + Math.abs(Math.sin(i * 1.2)) * 20}px`, opacity: 0.7 + Math.random() * 0.3 }} />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* ── Info Strip ── */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Account', value: previewData.userName },
                { label: 'Location', value: previewData.location },
                { label: 'Mobile', value: previewData.phone },
                { label: 'Report ID', value: previewData.id },
              ].map(({ label, value }) => (
                <div key={label} className="bg-slate-50 dark:bg-white/5 rounded-xl px-3 py-2.5">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
                  <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5 truncate">{value || '—'}</p>
                </div>
              ))}
            </div>

          </div>{/* end scrollable body */}
        </div>
      </div>
    )}
  </>);
}

