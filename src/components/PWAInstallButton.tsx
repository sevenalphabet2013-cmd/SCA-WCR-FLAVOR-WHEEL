import { useEffect, useState } from 'react';
import { Download, PlusSquare, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowIOSGuide(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showIOSGuide]);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs sm:text-sm font-medium text-white bg-[#1B6B4A] hover:bg-[#15563B] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6B4A]"
      >
        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>نصب برنامه</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs sm:text-sm font-medium text-[#144D35] bg-[#1B6B4A]/10 hover:bg-[#1B6B4A]/15 border border-[#1B6B4A]/25 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6B4A]"
        >
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>نصب برنامه</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1F1C18]/50 backdrop-blur-[2px] p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-[#FAF9F6] border border-[#E4E1D8] p-5 shadow-xl text-right"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/pwa-192x192.png"
                    alt="آیکون چرخهٔ طعمی قهوه‌آزمایان"
                    className="w-11 h-11 rounded-xl shrink-0 border border-[#E4E1D8]"
                  />
                  <div>
                    <h3
                      id="ios-install-title"
                      className="text-base font-bold text-[#1F1C18]"
                    >
                      نصب روی آیفون و آیپد
                    </h3>
                    <p className="text-xs text-[#5C564E] mt-0.5">
                      چرخهٔ طعمی قهوه‌آزمایان · آکادمی کیا
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="بستن راهنمای نصب"
                  className="p-1.5 rounded-lg text-[#5C564E] hover:text-[#1F1C18] hover:bg-[#EAE7DF] transition-colors"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <ol className="mt-4 space-y-3 text-sm text-[#2A2622] leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#1B6B4A]/12 text-[#144D35] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    ۱
                  </span>
                  <span>
                    در مرورگر <span className="font-en font-medium">Safari</span>، دکمهٔ اشتراک‌گذاری{' '}
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#EAE7DF] text-xs font-medium align-middle">
                      <Share className="w-3.5 h-3.5 text-[#1B6B4A]" aria-hidden="true" />
                      <span className="font-en">Share</span>
                    </span>{' '}
                    را در نوار پایین بزنید.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#1B6B4A]/12 text-[#144D35] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    ۲
                  </span>
                  <span>
                    صفحه را کمی به پایین بکشید و گزینهٔ{' '}
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#EAE7DF] text-xs font-medium align-middle">
                      <PlusSquare className="w-3.5 h-3.5 text-[#1B6B4A]" aria-hidden="true" />
                      <span className="font-en">Add to Home Screen</span>
                    </span>{' '}
                    (افزودن به صفحهٔ اصلی) را انتخاب کنید.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#1B6B4A]/12 text-[#144D35] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    ۳
                  </span>
                  <span>
                    دکمهٔ <span className="font-en font-semibold">Add</span> را لمس کنید تا برنامه با آیکون اختصاصی و قابلیت اجرای آفلاین اضافه شود.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-xl bg-[#2A211C] hover:bg-[#3B302A] py-2.5 text-sm font-medium text-white transition-colors"
              >
                متوجه شدم
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
