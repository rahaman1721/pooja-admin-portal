import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock, AlertCircle, ExternalLink } from 'lucide-react';

export default function PublicPaymentReturn() {
  const [params] = useSearchParams();
  const txnId = params.get('txnId') || params.get('merchantOrderId') || '';
  const [status, setStatus] = useState(txnId ? 'CHECKING' : 'RETURNED');
  const [amountRupees, setAmountRupees] = useState(null);

  useEffect(() => {
    if (!txnId) return;
    let active = true;
    fetch(`/api/phonepe/status/${encodeURIComponent(txnId)}`)
      .then((r) => {
        if (!r.ok) return { state: r.status === 401 ? 'RETURNED' : 'FAILED' };
        return r.json();
      })
      .then((data) => {
        if (!active) return;
        const st = String(data?.state || '').toUpperCase();
        setStatus(st || 'RETURNED');
        if (data?.amountPaise) {
          setAmountRupees(Math.round(Number(data.amountPaise) / 100));
        }
      })
      .catch(() => {
        if (active) setStatus('PENDING');
      });
    return () => {
      active = false;
    };
  }, [txnId]);

  const deepLink = `com.poojascans.app://payment-callback${txnId ? `?txnId=${encodeURIComponent(txnId)}` : ''}`;
  const isPaid = status === 'COMPLETED';
  const isFailed = status === 'FAILED';

  return (
    <div className="min-h-screen bg-[#F7F6F1] flex items-center justify-center p-5 font-sans">
      <div className="max-w-md w-full bg-white rounded-3xl border border-[#EDEAE0] shadow-xl p-8 text-center space-y-5">
        <div
          className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center ${
            isPaid ? 'bg-emerald-50 text-emerald-600' : isFailed ? 'bg-red-50 text-red-600' : 'bg-orange-50 text-[#FF7138]'
          }`}
        >
          {isPaid ? <CheckCircle2 size={32} /> : isFailed ? <AlertCircle size={32} /> : <Clock size={32} />}
        </div>

        <div className="space-y-1.5">
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#FF7138]">
            Pooja Coconut Scan AI
          </p>
          <h1 className="text-2xl font-black text-slate-900">
            {isPaid
              ? 'Payment Verified'
              : isFailed
              ? 'Payment Not Completed'
              : status === 'CHECKING'
              ? 'Verifying Payment...'
              : 'Payment Processing'}
          </h1>
          <p className="text-sm text-slate-500">
            {isPaid
              ? `Your PhonePe payment${amountRupees ? ` of ₹${amountRupees}` : ''} succeeded.`
              : isFailed
              ? 'No amount was captured for this order. You can return to the app and retry.'
              : 'Return to the Pooja Coconut Scan AI mobile app — your order status updates automatically.'}
          </p>
        </div>

        {txnId && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-600 font-mono break-all">
            Order Ref: {txnId}
          </div>
        )}

        <a
          href={deepLink}
          className="inline-flex items-center justify-center gap-2 w-full py-3.5 px-6 rounded-full bg-gradient-to-b from-[#FF854A] to-[#FF7138] text-white font-extrabold text-sm shadow-lg shadow-orange-500/20"
        >
          Return to Pooja App <ExternalLink size={16} />
        </a>
      </div>
    </div>
  );
}
