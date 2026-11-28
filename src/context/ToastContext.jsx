import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);

    const dismiss = useCallback((id) => {
        setToasts(prev => prev.map(t => t.id === id ? { ...t, exiting: true } : t));
        setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 350);
    }, []);

    const addToast = useCallback((typeOrPayload, title, body) => {
        const id = Date.now() + Math.random();
        let payload = {};

        if (typeof typeOrPayload === 'string') {
            // Case 1: addToast("Type", "Title", "Body")
            // Case 2: addToast("Type", "Message")
            // Case 3: addToast("Message Only")
            if (title) {
                payload.type = typeOrPayload;
                payload.title = title;
                payload.body = body || '';
            } else {
                payload.type = 'system';
                payload.title = typeOrPayload;
                payload.body = '';
            }
        } else {
            payload = typeOrPayload;
        }

        setToasts(prev => [{ ...payload, id, exiting: false }, ...prev].slice(0, 5));
        setTimeout(() => dismiss(id), 4500);
    }, [dismiss]);

    // Listen for custom DOM events fired from notificationUtils (no React import needed there)
    useEffect(() => {
        const handler = (e) => {
            const hash = window.location.hash;
            const currentRole = hash.startsWith('#/seller') ? 'seller' : 
                                hash.startsWith('#/admin') ? 'admin' : 
                                (hash === '' || hash === '#/' || hash.startsWith('#/role-select')) ? null : 'buyer';
            
            // If the notification has a specific intended role, only show it to that role
            if (e.detail.intendedRole && currentRole !== e.detail.intendedRole) {
                return;
            }
            addToast(e.detail);
        };
        window.addEventListener('ps:toast', handler);
        return () => window.removeEventListener('ps:toast', handler);
    }, [addToast]);

    return (
        <ToastContext.Provider value={{ addToast, dismiss, toasts }}>
            {children}
        </ToastContext.Provider>
    );
}

export const useToast = () => useContext(ToastContext);
