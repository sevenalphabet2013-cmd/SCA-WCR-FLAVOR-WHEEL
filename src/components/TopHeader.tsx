import { ExternalLink } from 'lucide-react';
import type { AppLanguage } from '../types/flavorWheel';
import { flavorWheelDataset, formatLocaleDigits } from '../utils/wheelData';
import { PWAInstallButton } from './PWAInstallButton';

export type WorkspaceTab = 'wheel' | 'explorer' | 'review';

interface TopHeaderProps {
  lang: AppLanguage;
  onChangeLang: (lang: AppLanguage) => void;
  activeTab: WorkspaceTab;
  onChangeTab: (tab: WorkspaceTab) => void;
  reviewCount: number;
}

export function TopHeader({
  lang,
  onChangeLang,
  activeTab,
  onChangeTab,
  reviewCount,
}: TopHeaderProps) {
  const isFa = lang === 'fa';

  return (
    <header className="sticky top-0 z-30 bg-[#F6F5F1]/95 backdrop-blur-md border-b border-[#E4E1D8]">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-6">
        {/* Zone 1: Brand Logo & Wordmark */}
        <button
          type="button"
          onClick={() => onChangeTab('wheel')}
          className="inline-flex items-center gap-2 sm:gap-2.5 text-sm sm:text-lg font-bold tracking-tight text-[#1F1C18] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B6B4A] rounded"
        >
          <img
            src="/assets/kia-academy-logo.png"
            alt=""
            width={32}
            height={32}
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-full shrink-0 object-contain"
          />
          <span>{isFa ? 'کیا آکادمی' : 'Kia Academy'}</span>
        </button>

        {/* Zone 2: Desktop Navigation Links */}
        <nav
          aria-label={isFa ? 'ناوبری اصلی' : 'Primary navigation'}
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
            {isFa ? 'چرخهٔ طعمی' : 'Flavor Wheel'}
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
            {isFa ? 'جست‌وجو و فهرست' : 'Search & List'}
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
            {isFa
              ? `صف بازبینی (${formatLocaleDigits(reviewCount, 'fa')})`
              : `Review Queue (${reviewCount})`}
          </button>
        </nav>

        {/* Zone 3: Two-Tab Language Switcher (فارسی | English) + Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <div
            role="tablist"
            aria-label={isFa ? 'انتخاب زبان برنامه' : 'Application language'}
            data-testid="language-switcher"
            className="inline-flex items-center p-0.5 bg-[#EAE7DF] border border-[#DDD9CE] rounded-lg shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={isFa}
              onClick={() => onChangeLang('fa')}
              className={`font-fa px-2 sm:px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#1B6B4A] ${
                isFa
                  ? 'bg-white text-[#1F1C18] shadow-xs'
                  : 'text-[#5C564E] hover:text-[#1F1C18]'
              }`}
            >
              فارسی
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isFa}
              onClick={() => onChangeLang('en')}
              className={`font-en px-2 sm:px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#1B6B4A] ${
                !isFa
                  ? 'bg-white text-[#1F1C18] shadow-xs'
                  : 'text-[#5C564E] hover:text-[#1F1C18]'
              }`}
            >
              English
            </button>
          </div>

          <PWAInstallButton lang={lang} />

          <a
            href={flavorWheelDataset.officialPdfPath}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={isFa ? 'واژه‌نامهٔ WCR' : 'WCR Sensory Lexicon PDF'}
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2 py-1.5 sm:px-3.5 sm:py-2 text-xs sm:text-sm font-medium text-white bg-[#2A211C] hover:bg-[#3B302A] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6B4A]"
          >
            <span className="sm:hidden font-en">WCR</span>
            <span className="hidden sm:inline">{isFa ? 'واژه‌نامهٔ WCR' : 'WCR Lexicon'}</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    </header>
  );
}
