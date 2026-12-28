import { useState, useEffect } from 'react';
import { X, Phone, Mail, MapPin, Calendar, Shield, FileText, Plus, Copy, Trash2, AlertTriangle, Loader2, ExternalLink, Building2 } from 'lucide-react';
import { useToast } from '../context/toastContextValue';
import { awsService } from '../services/awsService';

const AVATAR_COLORS = ['#6366f1', '#8B5CF6', '#16A34A', '#F59E0B', '#EF4444', '#ec4899'];

const ROLE_BADGE = {
  BOTH:   'bg-purple-50 text-purple-700 border-purple-100 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20',
  SELLER: 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20',
  BUYER:  'bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20',
  GUEST:  'bg-orange-50 text-orange-700 border-orange-100 dark:bg-orange-500/10 dark:text-orange-400 dark:border-orange-500/20',
  'Buyer & Seller': 'bg-purple-50 text-purple-700 border-purple-100 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20',
  Seller: 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20',
  Buyer:  'bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20',
  Guest:  'bg-orange-50 text-orange-700 border-orange-100 dark:bg-orange-500/10 dark:text-orange-400 dark:border-orange-500/20',
};

/* ── Danger Confirm Modal ─────────────────────────────────────── */
function DeleteConfirmModal({ user, onConfirm, onCancel, loading }) {
  const [typed, setTyped] = useState('');
  const confirmPhrase = 'DELETE';
  const ready = typed === confirmPhrase;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-white dark:bg-[#1a1a1a] border border-red-200 dark:border-red-500/30 rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 bg-red-50 dark:bg-red-500/10 border-b border-red-100 dark:border-red-500/20 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-500/20 flex items-center justify-center flex-shrink-0">
            <AlertTriangle size={18} className="text-red-600 dark:text-red-400" />
          </div>
          <div>
            <p className="text-red-700 dark:text-red-300 font-black text-sm">Permanent Account Deletion</p>
            <p className="text-red-500 dark:text-red-400 text-xs font-medium mt-0.5">This action cannot be undone</p>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4">
          <p className="text-slate-700 dark:text-zinc-300 text-sm leading-relaxed">
            You are about to <strong>permanently delete</strong> the account of{' '}
            <span className="text-red-600 dark:text-red-400 font-black">{user.name}</span> ({user.id}).
          </p>

          <div className="bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 rounded-xl p-4 space-y-1.5 text-xs text-red-700 dark:text-red-300 font-medium">
            <p>⚠ UserProfile record deleted from DynamoDB</p>
            <p>⚠ All Trades by this user deleted</p>
            <p>⚠ All EscrowPayments deleted</p>
            <p>⚠ All SupportTickets deleted</p>
            <p>⚠ Cognito account deactivated</p>
          </div>

          <div>
            <p className="text-slate-500 dark:text-zinc-500 text-xs font-bold mb-2">
              Type <span className="font-black text-red-600 dark:text-red-400">DELETE</span> to confirm:
            </p>
            <input
              value={typed}
              onChange={e => setTyped(e.target.value.toUpperCase())}
              placeholder="DELETE"
              className={`w-full px-4 py-3 rounded-xl border text-sm font-black tracking-widest outline-none transition-all bg-white dark:bg-black/20 text-slate-900 dark:text-white placeholder:font-normal placeholder:tracking-normal ${
                ready
                  ? 'border-red-400 dark:border-red-500 focus:ring-2 focus:ring-red-500/20'
                  : 'border-slate-200 dark:border-white/10 focus:ring-2 focus:ring-red-400/20'
              }`}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 px-6 pb-6">
          <button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 py-2.5 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-zinc-300 rounded-xl text-sm font-bold transition-all"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={!ready || loading}
            className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl text-sm font-black flex items-center justify-center gap-2 transition-all shadow-lg shadow-red-600/20"
          >
            {loading ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
            {loading ? 'Deleting...' : 'Delete Forever'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Main Modal ───────────────────────────────────────────────── */
export default function UserDetailModal({ user, onClose, colorIndex, isBlocked, onToggleBlock, onUserDeleted }) {
  const [newNote, setNewNote] = useState('');
  const [notes, setNotes] = useState(user.notes || []);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [geocoded, setGeocoded] = useState(null);

  const { addToast } = useToast();

  const locText = String(user.location || '').trim();
  const hasExplicitCoords = Boolean(user.coords?.[0] && user.coords?.[1]);
  const resolvedCoords = hasExplicitCoords
    ? user.coords
    : (geocoded && geocoded.locKey === locText ? geocoded.coords : null);

  useEffect(() => {
    if (hasExplicitCoords || !locText || /^(location pending|n\/a|—|unknown)$/i.test(locText)) {
      return;
    }
    let cancelled = false;
    fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(locText)}`, {
      headers: { Accept: 'application/json' },
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((rows) => {
        if (cancelled) return;
        const first = Array.isArray(rows) ? rows[0] : null;
        const lat = first ? parseFloat(first.lat) : NaN;
        const lon = first ? parseFloat(first.lon) : NaN;
        if (Number.isFinite(lat) && Number.isFinite(lon)) {
          setGeocoded({ locKey: locText, coords: [lat, lon] });
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [hasExplicitCoords, locText]);

  const addNote = async () => {
    if (!newNote.trim()) return;
    const now = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const noteObj = { date: now, text: newNote.trim() };
    setNotes(prev => [noteObj, ...prev]);
    setNewNote('');
    try {
      await awsService.createNotification({
        notificationId: `NOTE-${Date.now()}`,
        userId: user.id || user.userId || 'unknown',
        title: 'Admin Note Added',
        message: newNote.trim(),
        type: 'admin_note',
        isRead: true,
        createdAt: new Date().toISOString(),
      });
    } catch (e) { console.error('Note AWS save failed:', e); }
  };

  const handlePermanentDelete = async () => {
    setDeleteLoading(true);
    try {
      await awsService.deleteUserPermanently(user.id);
      addToast('success', `${user.name}'s account permanently deleted from AWS.`);
      setShowDeleteModal(false);
      onClose();
      if (onUserDeleted) onUserDeleted(user.id); // remove from parent list
    } catch (err) {
      console.error('Delete failed:', err);
      addToast('error', 'Deletion failed. Check AWS permissions and try again.');
      setDeleteLoading(false);
    }
  };

  return (
    <>
      {showDeleteModal && (
        <DeleteConfirmModal
          user={user}
          onConfirm={handlePermanentDelete}
          onCancel={() => setShowDeleteModal(false)}
          loading={deleteLoading}
        />
      )}

      <div className="fixed inset-0 z-50 flex" style={{ background: 'rgba(0,0,0,0.7)' }} onClick={onClose}>
        <div
          className="ml-auto h-full w-full max-w-[580px] bg-white dark:bg-[#161616] border-l border-slate-200 dark:border-white/5 overflow-y-auto flex flex-col shadow-2xl"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-start justify-between p-6 border-b border-slate-100 dark:border-white/5 bg-slate-50/30 dark:bg-transparent">
            <div className="flex items-center gap-4">
              <div
                className={`w-16 h-16 rounded-2xl flex items-center justify-center text-white text-xl font-black flex-shrink-0 shadow-lg ${isBlocked ? 'grayscale' : ''}`}
                style={{ background: AVATAR_COLORS[colorIndex % AVATAR_COLORS.length] }}
              >
                {user.avatar}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-slate-900 dark:text-white font-black text-xl tracking-tight leading-tight">{user.name}</h2>
                  {isBlocked && <span className="bg-red-500 text-white text-[9px] px-1.5 py-0.5 rounded font-black uppercase tracking-widest">Blocked</span>}
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`text-[10px] px-2.5 py-0.5 rounded-lg font-black uppercase tracking-widest border ${ROLE_BADGE[user.role || user.title] || ROLE_BADGE.Guest}`}>{user.role || user.title || 'USER'}</span>
                  <span className="text-slate-400 dark:text-zinc-600 text-[10px] font-bold uppercase tracking-widest leading-none bg-slate-100 dark:bg-white/5 px-2 py-1 rounded">ID: {user.userId || user.id}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onToggleBlock}
                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${
                  isBlocked
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                    : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20 dark:hover:bg-red-500/20'
                }`}
              >
                {isBlocked ? 'Unblock Access' : 'Block Participant'}
              </button>
              <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 transition-colors">
                <X size={16} className="text-slate-400 dark:text-zinc-500" />
              </button>
            </div>
          </div>

          {/* Scan & Trade Activity */}
          {(user.title === 'Seller' || user.role === 'SELLER' || user.role === 'BOTH' || (user.totalScans ?? 0) > 0) && (
            <div className="p-6 border-b border-slate-100 dark:border-white/5 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: 'Total Scans', value: user.totalScans ?? 0 },
                  { label: 'Total Batches', value: user.totalBatches ?? 0 },
                  { label: 'Avg Score', value: user.avgScore != null ? `${user.avgScore}%` : (user.averageScore ? `${user.averageScore}%` : 'N/A') },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-2xl p-4 text-center">
                    <p className="text-slate-900 dark:text-white text-2xl font-black tracking-tight">{value}</p>
                    <p className="text-slate-400 dark:text-zinc-500 text-[10px] font-bold uppercase tracking-widest mt-1">{label}</p>
                  </div>
                ))}
              </div>
              {Array.isArray(user.scans) && user.scans.length > 0 && (
                <div>
                  <p className="text-slate-400 dark:text-zinc-500 text-[10px] font-black uppercase tracking-widest mb-2">Recent Scans</p>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                    {user.scans.slice(0, 5).map((s, idx) => (
                      <div key={s.inspectionId || s.id || idx} className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-100 dark:border-white/5">
                        <span className="font-mono text-[11px] font-bold text-slate-700 dark:text-zinc-300 truncate">{s.inspectionId || s.id}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[10px] text-slate-400 dark:text-zinc-500">{s.location || '—'}</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-orange-500/15 text-orange-500">{s.aiGradeScore ?? s.qualityScore ?? 0}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Personal profile */}
          <div className="p-6 border-b border-slate-100 dark:border-white/5">
            <p className="text-slate-400 dark:text-zinc-600 text-[10px] font-black uppercase tracking-[0.2em] mb-4">Personal Profile</p>
            <div className="space-y-1">
              {[
                { icon: Phone, label: 'Phone Number', value: user.phone || '—' },
                { icon: Mail, label: 'Email Address', value: user.email || '—' },
                ...(user.businessName ? [{ icon: Building2, label: 'Business / Farm', value: user.businessName }] : []),
                ...(user.gstNumber ? [{ icon: FileText, label: 'GST Number', value: user.gstNumber }] : []),
                { icon: MapPin, label: 'Registration Area', value: user.location || 'Location Pending' },
                { icon: Calendar, label: 'Signup Timestamp', value: user.signupDate || user.joined || '—' },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center justify-between py-3 px-1 hover:bg-slate-50 dark:hover:bg-white/[0.02] rounded-xl transition-colors">
                  <div className="flex items-center gap-3 text-slate-500 dark:text-zinc-500">
                    <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-white/5 flex items-center justify-center"><Icon size={14} /></div>
                    <span className="text-xs font-bold">{label}</span>
                  </div>
                  <span className="text-slate-900 dark:text-zinc-200 text-xs font-black tracking-tight text-right max-w-[58%] break-words">{value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Map */}
          <div className="border-b border-slate-100 dark:border-white/5">
            <div className="px-6 pt-5 pb-2 flex items-start justify-between gap-3">
              <div>
                <p className="text-slate-400 dark:text-zinc-600 text-[10px] font-black uppercase tracking-[0.2em] mb-2">Geographic Location</p>
                <p className="text-slate-900 dark:text-white text-sm font-bold mb-2">{user.location || 'Location Pending'}</p>
                {resolvedCoords && (
                  <p className="text-[11px] font-mono text-slate-400 dark:text-zinc-500">
                    {resolvedCoords[0].toFixed(4)}°N, {resolvedCoords[1].toFixed(4)}°E
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                {user.location && user.location !== 'Location Pending' && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(resolvedCoords ? `${resolvedCoords[0]},${resolvedCoords[1]}` : user.location)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-2 rounded-xl bg-orange-500/10 text-orange-500 hover:bg-orange-500/20 text-[11px] font-bold flex items-center gap-1 transition-colors"
                  >
                    <ExternalLink size={12} /> Maps
                  </a>
                )}
                <button
                  onClick={() => {
                    const txt = resolvedCoords ? `${resolvedCoords[0].toFixed(5)}, ${resolvedCoords[1].toFixed(5)} (${user.location})` : (user.location || 'Location Pending');
                    navigator.clipboard.writeText(txt);
                    addToast('success', 'Location copied to clipboard');
                  }}
                  className="p-2 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-white/10 transition-colors"
                  title="Copy Location"
                >
                  <Copy size={14} />
                </button>
              </div>
            </div>
            <div className="overflow-hidden mt-2" style={{ height: 190 }}>
              {resolvedCoords ? (
                <iframe
                  key={`${user.id}-${resolvedCoords[0]}`}
                  title={`Map for ${user.name}`}
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${resolvedCoords[1] - 0.04},${resolvedCoords[0] - 0.04},${resolvedCoords[1] + 0.04},${resolvedCoords[0] + 0.04}&layer=mapnik&marker=${resolvedCoords[0]},${resolvedCoords[1]}`}
                  style={{ width: '100%', height: 220, border: 'none', marginTop: 0, filter: 'brightness(0.92) contrast(1.05)' }}
                />
              ) : (
                <div style={{ height: 190, background: 'rgba(100,116,139,0.08)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <span style={{ fontSize: 28 }}>📍</span>
                  <span style={{ color: '#94a3b8', fontSize: 13, fontWeight: 600 }}>{user.location && user.location !== 'Location Pending' ? user.location : 'Location Pending'}</span>
                  <span style={{ color: '#cbd5e1', fontSize: 11 }}>Exact GPS coordinates will appear once user scans or grants GPS</span>
                </div>
              )}
            </div>
          </div>

          {/* Security metadata */}
          <div className="p-6 border-b border-slate-100 dark:border-white/5">
            <p className="text-slate-400 dark:text-zinc-600 text-[10px] font-black uppercase tracking-[0.2em] mb-4">Security & Metadata</p>
            <div className="space-y-1">
              {[
                { icon: Shield, label: 'Unique Entity ID', value: user.id },
                { icon: Calendar, label: 'Platform Onboarding', value: user.joined },
                { icon: FileText, label: 'Current Status', value: isBlocked ? 'Restricted Access' : 'Verified Participant' },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center justify-between py-3 px-1">
                  <div className="flex items-center gap-3 text-slate-500 dark:text-zinc-500">
                    <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-white/5 flex items-center justify-center"><Icon size={14} /></div>
                    <span className="text-xs font-bold">{label}</span>
                  </div>
                  <span className={`text-xs font-black tracking-tight font-mono ${label === 'Current Status' && isBlocked ? 'text-red-500' : 'text-slate-900 dark:text-zinc-200'}`}>{value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Admin notes */}
          <div className="p-6 flex-1 bg-slate-50/30 dark:bg-transparent">
            <div className="flex items-center justify-between mb-4">
              <p className="text-slate-400 dark:text-zinc-600 text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-2">
                <FileText size={12} className="text-indigo-500" /> Admin Intelligence
              </p>
              <span className="text-slate-400 dark:text-zinc-600 text-[9px] font-black uppercase tracking-widest">Internal Use Only</span>
            </div>
            <div className="flex gap-2 mb-6">
              <input
                value={newNote}
                onChange={e => setNewNote(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addNote()}
                placeholder="Record audit trail note..."
                className="flex-1 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-xs font-bold py-3 px-4 rounded-xl placeholder-slate-400 dark:placeholder-zinc-600 outline-none focus:border-indigo-500 shadow-sm transition-all"
              />
              <button onClick={addNote} className="px-4 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-600/20"><Plus size={16} /></button>
            </div>
            <div className="space-y-3">
              {notes.length === 0 && (
                <div className="text-center py-8">
                  <FileText size={24} className="mx-auto text-slate-200 dark:text-white/5 mb-2" />
                  <p className="text-slate-400 dark:text-zinc-600 text-[11px] font-bold uppercase tracking-widest">No audit notes found</p>
                </div>
              )}
              {notes.map((note, i) => (
                <div key={i} className="bg-white dark:bg-white/[0.03] border border-slate-100 dark:border-white/5 rounded-2xl p-4 shadow-sm">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-indigo-500 dark:text-indigo-400 text-[9px] font-black uppercase tracking-widest">{note.date}</p>
                    <p className="text-[9px] font-black text-slate-300 dark:text-zinc-700">AUDIT-LOG</p>
                  </div>
                  <p className="text-slate-700 dark:text-zinc-300 text-xs font-semibold leading-relaxed">{note.text}</p>
                </div>
              ))}
            </div>
          </div>

          {/* ── Danger Zone ── */}
          <div className="p-6 border-t border-red-100 dark:border-red-500/20 bg-red-50/30 dark:bg-red-500/5">
            <p className="text-red-600 dark:text-red-400 text-[10px] font-black uppercase tracking-[0.2em] mb-3 flex items-center gap-1.5">
              <AlertTriangle size={12} /> Danger Zone
            </p>
            <p className="text-slate-500 dark:text-zinc-500 text-xs mb-4 leading-relaxed">
              Permanently delete this user and all associated trades, payments, and tickets from AWS. This cannot be reversed.
            </p>
            <button
              onClick={() => setShowDeleteModal(true)}
              className="w-full py-3 bg-white dark:bg-[#1a1a1a] border-2 border-red-200 dark:border-red-500/30 hover:border-red-500 hover:bg-red-600 dark:hover:bg-red-600 hover:text-white text-red-600 dark:text-red-400 dark:hover:text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 group"
            >
              <Trash2 size={14} className="group-hover:scale-110 transition-transform" />
              Permanently Delete Account
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
