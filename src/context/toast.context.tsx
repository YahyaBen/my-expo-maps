import { Toast, type ToastOptions } from '@components/ui';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo } from 'react-native';

const toastDuration = 5000;
const ToastContext = createContext<((options: ToastOptions) => void) | null>(null);

export function ToastProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [toast, setToast] = useState<ToastOptions | null>(null);
  const showToast = useCallback((options: ToastOptions) => setToast({ ...options }), []);

  useEffect(() => {
    if (!toast) return;
    AccessibilityInfo.announceForAccessibility(
      [toast.title, toast.message].filter(Boolean).join('. '),
    );

    let active = true;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    function scheduleDismiss(duration: number) {
      if (!active) return;
      timeout = setTimeout(
        () => setToast((current) => (current === toast ? null : current)),
        duration,
      );
    }
    void AccessibilityInfo.getRecommendedTimeoutMillis(toastDuration).then(scheduleDismiss, () =>
      scheduleDismiss(toastDuration),
    );
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [toast]);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      {toast ? <Toast {...toast} onDismiss={() => setToast(null)} /> : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const showToast = useContext(ToastContext);
  if (!showToast) throw new Error('useToast must be used within ToastProvider');
  return showToast;
}
