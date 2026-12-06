import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Disc3, ListTree } from 'lucide-react';
import { DescriptorCard } from './components/DescriptorCard';
import { HierarchyExplorer } from './components/HierarchyExplorer';
import { InteractiveWheel } from './components/InteractiveWheel';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ReviewQueuePanel } from './components/ReviewQueuePanel';
import { TopHeader, type WorkspaceTab } from './components/TopHeader';
import type { AppLanguage } from './types/flavorWheel';
import {
  descriptorById,
  formatLocaleDigits,
  getDescriptorsByStatus,
} from './utils/wheelData';

const LANG_STORAGE_KEY = 'kia-wheel-lang';

function resolveInitialLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'fa';
  const param = new URLSearchParams(window.location.search).get('lang');
  if (param === 'en' || param === 'fa') return param;
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'fa') return saved;
  } catch {
    // Ignore storage access errors in restricted webviews
  }
  return 'fa';
}

export default function App() {
  const [lang, setLang] = useState<AppLanguage>(resolveInitialLanguage);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('wheel');
  const detailPanelRef = useRef<HTMLDivElement | null>(null);

  const isFa = lang === 'fa';
  const selectedDescriptor = selectedId ? descriptorById.get(selectedId) ?? null : null;
  const reviewCount = getDescriptorsByStatus('needs_review').length;

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isFa ? 'rtl' : 'ltr';
    document.title = isFa
      ? 'چرخهٔ طعمی قهوه‌آزمایان | آکادمی کیا'
      : "Coffee Taster's Flavor Wheel | Kia Academy";
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang, isFa]);

  const scrollToDetailCard = () => {
    requestAnimationFrame(() => {
      detailPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleSelectDescriptor = (id: string, switchToWheel = false) => {
    setSelectedId(id);
    if (switchToWheel) {
      setActiveTab('wheel');
    }
    if (typeof window !== 'undefined' && window.innerWidth < 1024 && switchToWheel) {
      scrollToDetailCard();
    }
  };

  return (
    <div
      dir={isFa ? 'rtl' : 'ltr'}
      className="min-h-screen flex flex-col bg-[#F6F5F1] text-[#1F1C18] pb-16 md:pb-0"
    >
      <TopHeader
        lang={lang}
        onChangeLang={setLang}
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        reviewCount={reviewCount}
      />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-7">
        {/* Clean Editorial Intro Header */}
        <div className="mb-4 sm:mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <h1 className="text-lg sm:text-2xl font-bold text-[#1F1C18] tracking-tight text-balance">
              {isFa ? 'چرخهٔ طعمی قهوه‌آزمایان' : "Coffee Taster's Flavor Wheel"}
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-[#5C564E] leading-relaxed">
              {isFa ? (
                <>
                  پیش‌نمایش آموزشی آکادمی کیا بر پایهٔ{' '}
                  <span className="font-en font-medium text-[#2A2622]">SCA Flavor Wheel</span> و{' '}
                  <span className="font-en font-medium text-[#2A2622]">
                    WCR Sensory Lexicon 2.0
                  </span>
                </>
              ) : (
                <>
                  Kia Academy interactive reference based on the{' '}
                  <span className="font-medium text-[#2A2622]">SCA Flavor Wheel</span> &amp;{' '}
                  <span className="font-medium text-[#2A2622]">WCR Sensory Lexicon 2.0</span>
                </>
              )}
            </p>
          </div>

          <p className="text-xs text-[#6B655D] tabular-nums hidden sm:block">
            {isFa
              ? '۱۱۰ بلوک تعاملی در ۳ حلقه · دادهٔ JSON قابل‌ویرایش'
              : '110 interactive blocks across 3 rings · Editable JSON dataset'}
          </p>
        </div>

        {/* Review Queue View */}
        {activeTab === 'review' ? (
          <ReviewQueuePanel
            lang={lang}
            onSelectDescriptor={(id) => handleSelectDescriptor(id, true)}
          />
        ) : (
          /* Balanced Two-Zone Sandbox Layout */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-start">
            {/* Interactive Wheel Stage (Primary Focal Anchor) */}
            <div
              className={`lg:col-span-6 xl:col-span-6 lg:sticky lg:top-20 ${
                activeTab === 'explorer' ? 'hidden lg:block' : 'block'
              }`}
            >
              <InteractiveWheel
                lang={lang}
                selectedId={selectedId}
                onSelect={(id) => handleSelectDescriptor(id, false)}
                onJumpToCard={scrollToDetailCard}
              />
            </div>

            {/* Side Inspector Column: Detail Card or Explorer */}
            <div
              ref={detailPanelRef}
              className="lg:col-span-6 xl:col-span-6 space-y-5 scroll-mt-20"
            >
              {/* Desktop quick switcher between Card & Search/Hierarchy */}
              <div className="hidden lg:flex items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label={isFa ? 'نمای پنل اطلاعات' : 'Inspector panel view'}
                  className="inline-flex items-center p-1 bg-[#EAE7DF] rounded-xl"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'wheel'}
                    onClick={() => setActiveTab('wheel')}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                      activeTab === 'wheel'
                        ? 'bg-white text-[#1F1C18] shadow-xs'
                        : 'text-[#5C564E] hover:text-[#1F1C18]'
                    }`}
                  >
                    {isFa ? 'کارت توصیفگر' : 'Descriptor Card'}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'explorer'}
                    onClick={() => setActiveTab('explorer')}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                      activeTab === 'explorer'
                        ? 'bg-white text-[#1F1C18] shadow-xs'
                        : 'text-[#5C564E] hover:text-[#1F1C18]'
                    }`}
                  >
                    {isFa ? 'جست‌وجو و فهرست سلسله‌مراتبی' : 'Search & Hierarchy'}
                  </button>
                </div>

                {selectedDescriptor && activeTab === 'explorer' && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('wheel')}
                    className="text-xs font-medium text-[#1B6B4A] hover:underline underline-offset-4"
                  >
                    {isFa
                      ? `بازگشت به کارت «${selectedDescriptor.faName}»`
                      : `Back to “${selectedDescriptor.enName}”`}
                  </button>
                )}
              </div>

              {activeTab === 'explorer' ? (
                <HierarchyExplorer
                  lang={lang}
                  selectedId={selectedId}
                  onSelect={(id) => handleSelectDescriptor(id, true)}
                />
              ) : (
                <>
                  <DescriptorCard
                    lang={lang}
                    descriptor={selectedDescriptor}
                    onSelect={(id) => handleSelectDescriptor(id, false)}
                    onOpenReviewQueue={() => setActiveTab('review')}
                  />

                  {/* Compact quick-access search & hierarchy right below card */}
                  <div className="hidden sm:block">
                    <HierarchyExplorer
                      lang={lang}
                      selectedId={selectedId}
                      onSelect={(id) => handleSelectDescriptor(id, false)}
                      compact
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Editorial Credits Footer */}
      <footer
        data-testid="app-footer"
        className="mt-auto border-t border-[#E4E1D8] bg-[#F1EFE9]/80"
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-xs text-[#5C564E]">
          <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-5">
            <div className="inline-flex items-center gap-2">
              <img
                src="/assets/kia-academy-logo.png"
                alt=""
                width={20}
                height={20}
                className="w-5 h-5 rounded-full shrink-0 object-contain"
              />
              <span>
                {isFa ? (
                  <>
                    ایجاد و توسعه توسط:{' '}
                    <strong className="font-semibold text-[#1F1C18]">رسول ظریفی</strong> در کیا
                    آکادمی
                  </>
                ) : (
                  <>
                    Created &amp; Developed by:{' '}
                    <strong className="font-semibold text-[#1F1C18]">Rasoul Zarifi</strong> at Kia
                    Academy
                  </>
                )}
              </span>
            </div>

            <span className="hidden sm:inline text-[#C6C1B6]" aria-hidden="true">
              |
            </span>

            <span>
              {isFa ? (
                <>
                  بازبینی و ویرایش نهایی:{' '}
                  <strong className="font-semibold text-[#1F1C18]">رضا کوثر</strong>
                </>
              ) : (
                <>
                  Final Review &amp; Editing:{' '}
                  <strong className="font-semibold text-[#1F1C18]">Reza Kosar</strong>
                </>
              )}
            </span>
          </div>

          <a
            href="https://kiaacademy.ir"
            target="_blank"
            rel="noopener noreferrer"
            className="font-en text-[11px] font-medium text-[#6B655D] hover:text-[#1F1C18] transition-colors self-start sm:self-auto"
          >
            kiaacademy.ir
          </a>
        </div>
      </footer>

      {/* Mobile Compact Bottom Navigation Bar */}
      <nav
        aria-label={isFa ? 'ناوبری موبایل' : 'Mobile navigation'}
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E4E1D8]"
      >
        <div className="grid grid-cols-3 h-[54px]">
          <button
            type="button"
            onClick={() => setActiveTab('wheel')}
            aria-current={activeTab === 'wheel' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              activeTab === 'wheel' ? 'text-[#1B6B4A] font-semibold' : 'text-[#5C564E]'
            }`}
          >
            <Disc3 className="w-5 h-5" aria-hidden="true" />
            <span>{isFa ? 'چرخهٔ طعمی' : 'Flavor Wheel'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('explorer')}
            aria-current={activeTab === 'explorer' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              activeTab === 'explorer' ? 'text-[#1B6B4A] font-semibold' : 'text-[#5C564E]'
            }`}
          >
            <ListTree className="w-5 h-5" aria-hidden="true" />
            <span>{isFa ? 'جست‌وجو و فهرست' : 'Search & List'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('review')}
            aria-current={activeTab === 'review' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              activeTab === 'review' ? 'text-[#1B6B4A] font-semibold' : 'text-[#5C564E]'
            }`}
          >
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            <span>
              {isFa
                ? `بازبینی (${formatLocaleDigits(reviewCount, 'fa')})`
                : `Review (${reviewCount})`}
            </span>
          </button>
        </div>
      </nav>

      <OfflineIndicator lang={lang} />
    </div>
  );
}
