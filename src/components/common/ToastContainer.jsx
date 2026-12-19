import { useToast } from '../../context/toastContextValue';

export default function ToastContainer() {
  const { toasts, dismiss } = useToast();

  if (!toasts || toasts.length === 0) return null;

  return (
    <div style={{
      position: 'fixed', bottom: '24px', right: '24px',
      zIndex: 9999, display: 'flex', flexDirection: 'column', gap: '10px',
    }}>
      {toasts.map((t) => (
        <div
          key={t.id}
          onClick={() => dismiss?.(t.id)}
          style={{
            padding: '12px 20px',
            borderRadius: '14px',
            fontSize: '13px',
            fontWeight: '700',
            color: '#fff',
            cursor: 'pointer',
            boxShadow: '0 4px 24px rgba(0,0,0,0.18)',
            background:
              t.type === 'success' || t.type === 'order' ? '#16a34a'
              : t.type === 'error'   ? '#dc2626'
              : t.type === 'warning' ? '#d97706'
              : '#374151',
            minWidth: '220px',
            maxWidth: '360px',
          }}
        >
          {t.title || t.message}
          {t.body ? `: ${t.body}` : ''}
        </div>
      ))}
    </div>
  );
}
