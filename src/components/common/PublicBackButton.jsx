import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

/**
 * Shared Back button for public compliance, pricing, and legal pages.
 * Navigates back in SPA history when available, or returns to /admin/login.
 */
export default function PublicBackButton({ dark = false, label = 'Back' }) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (window.history.state && typeof window.history.state.idx === 'number' && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate('/admin/login');
    }
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      className={
        dark
          ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/15 text-xs font-bold text-zinc-200 hover:bg-white/10 hover:text-white transition'
          : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-200 hover:text-slate-900 transition mb-5'
      }
    >
      <ArrowLeft className="w-3.5 h-3.5" />
      <span>{label}</span>
    </button>
  );
}
