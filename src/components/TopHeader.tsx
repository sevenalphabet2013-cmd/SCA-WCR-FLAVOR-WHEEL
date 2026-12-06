import { ExternalLink } from 'lucide-react';
import { flavorWheelDataset, toPersianDigits } from '../utils/wheelData';
import { PWAInstallButton } from './PWAInstallButton';

export type WorkspaceTab = 'wheel' | 'explorer' | 'review';

interface TopHeaderProps {
  activeTab: WorkspaceTab;
  onChangeTab: (tab: WorkspaceTab) => void;
  reviewCount: number;
}

export function TopHeader({ activeTab, onChangeTab, reviewCount }: TopHeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#F6F5F1]/95 backdrop-blur-md border-b border-[#E4E1D8]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onChangeTab('wheel')}
          className="text-base sm:text-lg font-bold tracking-tight text-[#1F1C18] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B6B4A] rounded"
        >
          آکادمی کیا
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="ناوبری اصلی"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5C564E]"
        >
          <button
            type="button"
            onClick={() => onChangeTab('wheel')}
            className={`py-1.5 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
              activeTab === 'wheel'
                ? 'text-[#1F1C18] border-[#1B6B4A] font-semibold'
                : 'border-transparent hover:text-[#1F1C18]'
            }`}
          >
            چرخهٔ طعمی
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('explorer')}
            className={`py-1.5 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
              activeTab === 'explorer'
                ? 'text-[#1F1C18] border-[#1B6B4A] font-semibold'
                : 'border-transparent hover:text-[#1F1C18]'
            }`}
          >
            جست‌وجو و فهرست
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('review')}
            className={`py-1.5 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
              activeTab === 'review'
                ? 'text-[#1F1C18] border-[#1B6B4A] font-semibold'
                : 'border-transparent hover:text-[#1F1C18]'
            }`}
          >
            صف بازبینی ({toPersianDigits(reviewCount)})
          </button>
        </nav>

        {/* Zone 3: Install PWA action & official WCR lexicon */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <PWAInstallButton />
          <a
            href={flavorWheelDataset.officialPdfPath}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-xs sm:text-sm font-medium text-white bg-[#2A211C] hover:bg-[#3B302A] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6B4A]"
          >
            <span>واژه‌نامهٔ WCR</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </header>
  );
}
