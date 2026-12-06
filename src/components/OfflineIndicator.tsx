import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { AppLanguage } from '../types/flavorWheel';

interface OfflineIndicatorProps {
  lang: AppLanguage;
}

export function OfflineIndicator({ lang }: OfflineIndicatorProps) {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 md:bottom-4 end-4 z-50 inline-flex items-center gap-2 rounded-xl bg-[#2A211C] text-[#FAF9F6] px-3.5 py-2 text-xs font-medium shadow-lg border border-white/10"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
      <span>
        {lang === 'fa'
          ? 'حالت آفلاین — داده‌های ذخیره‌شده در دسترس است'
          : 'Offline Mode — Cached data is available'}
      </span>
    </div>
  );
}
