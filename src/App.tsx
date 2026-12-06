import { useRef, useState } from 'react';
import { AlertTriangle, Disc3, ListTree } from 'lucide-react';
import { DescriptorCard } from './components/DescriptorCard';
import { HierarchyExplorer } from './components/HierarchyExplorer';
import { InteractiveWheel } from './components/InteractiveWheel';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ReviewQueuePanel } from './components/ReviewQueuePanel';
import { TopHeader, type WorkspaceTab } from './components/TopHeader';
import {
  descriptorById,
  getDescriptorsByStatus,
  toPersianDigits,
} from './utils/wheelData';

export default function App() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('wheel');
  const detailPanelRef = useRef<HTMLDivElement | null>(null);

  const selectedDescriptor = selectedId ? descriptorById.get(selectedId) ?? null : null;
  const reviewCount = getDescriptorsByStatus('needs_review').length;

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
    <div className="min-h-screen flex flex-col bg-[#F6F5F1] text-[#1F1C18] pb-16 md:pb-0">
      <TopHeader
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        reviewCount={reviewCount}
      />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-7">
        {/* Clean Editorial Intro Header */}
        <div className="mb-4 sm:mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <h1 className="text-lg sm:text-2xl font-bold text-[#1F1C18] tracking-tight text-balance">
              چرخهٔ طعمی قهوه‌آزمایان
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-[#5C564E] leading-relaxed">
              پیش‌نمایش آموزشی آکادمی کیا بر پایهٔ{' '}
              <span className="font-en font-medium text-[#2A2622]">SCA Flavor Wheel</span> و{' '}
              <span className="font-en font-medium text-[#2A2622]">WCR Sensory Lexicon 2.0</span>
            </p>
          </div>

          <p className="text-xs text-[#6B655D] tabular-nums hidden sm:block">
            ۱۱۰ بلوک تعاملی در ۳ حلقه · دادهٔ JSON قابل‌ویرایش
          </p>
        </div>

        {/* Review Queue View */}
        {activeTab === 'review' ? (
          <ReviewQueuePanel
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
                selectedId={selectedId}
                onSelect={(id) => handleSelectDescriptor(id, false)}
                onJumpToCard={scrollToDetailCard}
              />
            </div>

            {/* Right/Side Inspector Column: Detail Card or Explorer */}
            <div
              ref={detailPanelRef}
              className="lg:col-span-6 xl:col-span-6 space-y-5 scroll-mt-20"
            >
              {/* Desktop quick switcher between Card & Search/Hierarchy */}
              <div className="hidden lg:flex items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="نمای پنل اطلاعات"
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
                    کارت توصیفگر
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
                    جست‌وجو و فهرست سلسله‌مراتبی
                  </button>
                </div>

                {selectedDescriptor && activeTab === 'explorer' && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('wheel')}
                    className="text-xs font-medium text-[#1B6B4A] hover:underline underline-offset-4"
                  >
                    بازگشت به کارت «{selectedDescriptor.faName}»
                  </button>
                )}
              </div>

              {activeTab === 'explorer' ? (
                <HierarchyExplorer
                  selectedId={selectedId}
                  onSelect={(id) => handleSelectDescriptor(id, true)}
                />
              ) : (
                <>
                  <DescriptorCard
                    descriptor={selectedDescriptor}
                    onSelect={(id) => handleSelectDescriptor(id, false)}
                    onOpenReviewQueue={() => setActiveTab('review')}
                  />

                  {/* Compact quick-access search & hierarchy right below card on desktop & mobile */}
                  <div className="hidden sm:block">
                    <HierarchyExplorer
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

      {/* Mobile Compact Bottom Navigation Bar (52px -> combined sticky height ~12.8% of 844px mobile viewport) */}
      <nav
        aria-label="ناوبری موبایل"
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
            <span>چرخهٔ طعمی</span>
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
            <span>جست‌وجو و فهرست</span>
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
            <span>بازبینی ({toPersianDigits(reviewCount)})</span>
          </button>
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
}
