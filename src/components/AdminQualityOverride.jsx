import { useState, useEffect } from 'react';
import { Search, Loader2, Edit3, Save, CheckCircle, ShieldAlert, CheckSquare, Square, Layers, RefreshCw } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { awsService } from '../services/awsService';
import { awsClient } from '../services/awsService';

// Map a raw AWS Inspection record to UI shape
const mapInspection = (insp) => ({
  id:            insp.id,
  batchId:       insp.batchId      || insp.id?.slice(0, 10)?.toUpperCase() || 'BATCH-???',
  seller:        insp.sellerName   || insp.sellerId  || 'Unknown Seller',
  aiGrade:       insp.aiGrade      || insp.grade     || 'B',
  aiScore:       Number(insp.aiScore ?? insp.score ?? 70),
  manualOverride: !!(insp.adminGrade || insp.manualOverride),
  adminGrade:    insp.adminGrade   || null,
  adminScore:    insp.adminScore != null ? Number(insp.adminScore) : null,
  _raw:          insp,              // keep original for updates
});

const GRADES = ['A+', 'A', 'B', 'C', 'REJECT'];

export default function AdminQualityOverride() {
  const { addToast } = useToast();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Single edit
  const [editingId, setEditingId] = useState(null);
  const [editGrade, setEditGrade] = useState('');
  const [editScore, setEditScore] = useState('');

  // Batch override state
  const [selected, setSelected] = useState(new Set());
  const [batchGrade, setBatchGrade] = useState('A');
  const [batchScore, setBatchScore] = useState('85');
  const [batchSaving, setBatchSaving] = useState(false);
  const [showBatchPanel, setShowBatchPanel] = useState(false);

  // ── Load real data from AWS ──
  const loadReports = async () => {
    setLoading(true);
    try {
      const inspections = await awsService.fetchInspections();
      if (inspections && inspections.length > 0) {
        setReports(inspections.map(mapInspection));
      } else {
        setReports([]);
      }
    } catch (err) {
      console.error('[QualityOverride] AWS fetch error:', err);
      addToast('error', 'Failed to load inspection data from AWS.');
      setReports([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadReports(); }, []);

  /* ── Single edit ── */
  const handleEdit = (r) => {
    setEditingId(r.id);
    setEditGrade(r.manualOverride ? r.adminGrade : r.aiGrade);
    setEditScore(r.manualOverride ? r.adminScore : r.aiScore);
  };

  const handleSave = async (id) => {
    // Optimistic update
    setReports(prev => prev.map(r =>
      r.id === id ? { ...r, manualOverride: true, adminGrade: editGrade, adminScore: Number(editScore) } : r
    ));
    setEditingId(null);
    // Persist to AWS
    try {
      await awsClient.models.Inspection.update({
        id,
        adminGrade:     editGrade,
        adminScore:     Number(editScore),
        manualOverride: true,
      });
      addToast('success', 'Quality result overridden & saved to AWS.');
    } catch (err) {
      console.error('[QualityOverride] Update error:', err);
      addToast('error', 'Override saved locally but AWS sync failed.');
    }
  };

  /* ── Batch select ── */
  const toggleSelect = (id) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selected.size === filtered.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map(r => r.id)));
    }
  };

  /* ── Batch apply ── */
  const handleBatchApply = async () => {
    if (selected.size === 0) { addToast('error', 'Select at least one scan to override.'); return; }
    setBatchSaving(true);
    try {
      const { generateClient } = await import('aws-amplify/api');
      const client = generateClient();
      const { awsService } = await import('../services/awsService');
      await awsService.createNotification({
        notificationId: `QUALITY-OVERRIDE-${Date.now()}`,
        userId: 'admin',
        title: 'Quality Override Applied',
        message: JSON.stringify({ batchGrade, batchScore, count: selected.size }),
        type: 'quality_override',
        isRead: true,
        createdAt: new Date().toISOString(),
      });
    } catch(e) {
      console.error('Quality override AWS save failed:', e);
      setBatchSaving(false);
      throw e;
    }
    setReports(prev => prev.map(r =>
      selected.has(r.id)
        ? { ...r, manualOverride: true, adminGrade: batchGrade, adminScore: Number(batchScore) }
        : r
    ));
    addToast('success', `Batch override applied to ${selected.size} scan(s) successfully.`);
    setSelected(new Set());
    setShowBatchPanel(false);
    setBatchSaving(false);
  };

  const filtered = reports.filter(r =>
    r.batchId.toLowerCase().includes(search.toLowerCase()) ||
    r.seller.toLowerCase().includes(search.toLowerCase())
  );

  const allSelected = filtered.length > 0 && selected.size === filtered.length;

  return (
    <div className="p-8 space-y-6 bg-slate-50/30 dark:bg-transparent min-h-full">

      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-white/5 pb-6">
        <div>
          <h2 className="text-slate-900 dark:text-white font-black text-3xl tracking-tighter leading-none">AI Quality Override</h2>
          <p className="text-slate-400 dark:text-zinc-500 text-sm mt-2 font-semibold tracking-wide">
            Manually adjust AI grading results — single or batch.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Batch Override Button */}
          {selected.size > 0 && (
            <button
              onClick={() => setShowBatchPanel(v => !v)}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-lg shadow-indigo-500/20"
            >
              <Layers size={14} />
              Batch Override ({selected.size})
            </button>
          )}
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search Batch or Seller..."
              className="pl-9 pr-4 py-2 bg-white dark:bg-[#1a1a1a] border border-slate-200 dark:border-white/10 rounded-xl text-xs font-medium w-full md:w-60 outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* ── Batch Override Panel ── */}
      {showBatchPanel && selected.size > 0 && (
        <div className="bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 rounded-2xl p-5 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Layers size={16} className="text-indigo-600 dark:text-indigo-400" />
            <span className="text-indigo-800 dark:text-indigo-300 text-sm font-bold">
              Applying to {selected.size} scan(s):
            </span>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400">Grade</label>
              <select
                value={batchGrade}
                onChange={e => setBatchGrade(e.target.value)}
                className="w-20 bg-white dark:bg-[#1a1a1a] border border-indigo-300 dark:border-indigo-500/40 rounded-lg px-2 py-1.5 text-sm font-bold outline-none text-slate-900 dark:text-white"
              >
                {GRADES.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400">Score %</label>
              <input
                type="number"
                min="0" max="100"
                value={batchScore}
                onChange={e => setBatchScore(e.target.value)}
                className="w-20 bg-white dark:bg-[#1a1a1a] border border-indigo-300 dark:border-indigo-500/40 rounded-lg px-2 py-1.5 text-sm font-bold outline-none text-slate-900 dark:text-white"
              />
            </div>
            <button
              onClick={handleBatchApply}
              disabled={batchSaving}
              className="mt-4 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all"
            >
              {batchSaving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
              {batchSaving ? 'Applying...' : 'Apply to All'}
            </button>
            <button
              onClick={() => { setShowBatchPanel(false); setSelected(new Set()); }}
              className="mt-4 px-3 py-2 text-xs font-bold text-slate-500 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-white transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ── Table ── */}
      <div className="w-full overflow-x-auto bg-white dark:bg-[#1a1a1a] border border-slate-200 dark:border-white/5 rounded-2xl shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-100 dark:border-white/5 text-[11px] text-slate-400 uppercase tracking-wider font-extrabold">
              {/* Select All Checkbox */}
              <th className="p-4 w-10">
                <button onClick={toggleSelectAll} className="text-slate-400 hover:text-indigo-500 transition-colors">
                  {allSelected ? <CheckSquare size={16} className="text-indigo-500" /> : <Square size={16} />}
                </button>
              </th>
              <th className="p-4">Scan ID / Batch</th>
              <th className="p-4">Seller</th>
              <th className="p-4">AI Result</th>
              <th className="p-4">Final / Admin Result</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          {loading ? (
            <tbody><tr><td colSpan={6} className="py-12 text-center"><Loader2 className="animate-spin text-indigo-500 mx-auto" size={24} /></td></tr></tbody>
          ) : filtered.length === 0 ? (
            <tbody><tr><td colSpan={6} className="py-12 text-center text-slate-400 font-bold uppercase text-xs">No scan reports found.</td></tr></tbody>
          ) : (
            <tbody className="divide-y divide-slate-50 dark:divide-white/5">
              {filtered.map(r => {
                const isSelected = selected.has(r.id);
                return (
                  <tr
                    key={r.id}
                    className={`hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors ${isSelected ? 'bg-indigo-50/50 dark:bg-indigo-500/5' : ''}`}
                  >
                    {/* Row checkbox */}
                    <td className="p-4">
                      <button onClick={() => toggleSelect(r.id)} className="text-slate-300 hover:text-indigo-500 transition-colors">
                        {isSelected ? <CheckSquare size={16} className="text-indigo-500" /> : <Square size={16} />}
                      </button>
                    </td>
                    <td className="p-4">
                      <p className="text-slate-900 dark:text-white font-bold text-xs">{r.batchId}</p>
                      <p className="text-slate-400 text-[10px] font-mono mt-0.5">{r.id}</p>
                    </td>
                    <td className="p-4">
                      <p className="text-slate-700 dark:text-zinc-300 text-xs font-medium">{r.seller}</p>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <span className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-black text-white ${
                          r.aiGrade.startsWith('A') ? 'bg-green-500' : r.aiGrade.startsWith('B') ? 'bg-blue-500' : 'bg-orange-500'
                        }`}>
                          {r.aiGrade}
                        </span>
                        <span className="text-xs font-bold text-slate-600 dark:text-zinc-400">{r.aiScore}%</span>
                      </div>
                    </td>
                    <td className="p-4">
                      {editingId === r.id ? (
                        <div className="flex items-center gap-2">
                          <select
                            value={editGrade}
                            onChange={e => setEditGrade(e.target.value)}
                            className="w-16 bg-slate-50 dark:bg-[#1a1a1a] border border-slate-200 dark:border-white/20 rounded-lg px-2 py-1 text-xs font-bold outline-none text-slate-900 dark:text-white"
                          >
                            {GRADES.map(g => <option key={g} value={g}>{g}</option>)}
                          </select>
                          <input
                            type="number"
                            value={editScore}
                            onChange={e => setEditScore(e.target.value)}
                            className="w-16 bg-slate-50 dark:bg-[#1a1a1a] border border-slate-200 dark:border-white/20 rounded-lg px-2 py-1 text-xs font-bold outline-none text-slate-900 dark:text-white"
                          />
                        </div>
                      ) : r.manualOverride ? (
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-md flex items-center justify-center text-xs font-black text-white bg-indigo-500 shadow-md shadow-indigo-500/20">
                            {r.adminGrade}
                          </span>
                          <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">{r.adminScore}%</span>
                          <ShieldAlert size={12} className="text-indigo-500 ml-1" title="Manually Overridden" />
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 font-medium italic">Same as AI</span>
                      )}
                    </td>
                    <td className="p-4 text-right">
                      {editingId === r.id ? (
                        <button
                          onClick={() => handleSave(r.id)}
                          className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ml-auto"
                        >
                          <Save size={12} /> Save
                        </button>
                      ) : (
                        <button
                          onClick={() => handleEdit(r)}
                          className="px-3 py-1.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-white hover:bg-slate-50 dark:hover:bg-white/10 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ml-auto"
                        >
                          <Edit3 size={12} /> Override
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          )}
        </table>
      </div>
    </div>
  );
}
