import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FlaskConical,
  FolderTree,
  GitCompareArrows,
  Info,
  ShoppingBasket,
} from 'lucide-react';
import type {
  AppLanguage,
  CalibrationReference,
  CvaOlfactoryExample,
  MatchStatus,
  WheelDescriptor,
} from '../types/flavorWheel';
import {
  flavorWheelDataset,
  formatLocaleDigits,
  getBreadcrumbPath,
  getChildren,
  getMatchStatusLabel,
  getOfficialCvaExamplesUrl,
  getOfficialPdfUrl,
  getReferenceTypeLabel,
  getRingLabel,
  resolveCvaTraining,
  type ResolvedCvaTraining,
} from '../utils/wheelData';

interface DescriptorCardProps {
  descriptor: WheelDescriptor | null;
  onSelect: (id: string) => void;
  onOpenReviewQueue: () => void;
  lang: AppLanguage;
}

function StatusIcon({ status }: { status: MatchStatus }) {
  switch (status) {
    case 'exact':
      return <CheckCircle2 className="w-4 h-4 text-[#1B6B4A] shrink-0" aria-hidden="true" />;
    case 'mapped':
      return <GitCompareArrows className="w-4 h-4 text-[#0E6A88] shrink-0" aria-hidden="true" />;
    case 'category_only':
      return <FolderTree className="w-4 h-4 text-[#6B655D] shrink-0" aria-hidden="true" />;
    case 'needs_review':
      return <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0" aria-hidden="true" />;
  }
}

function ReferenceRow({
  item,
  showEnglishPrep,
  lang,
}: {
  item: CalibrationReference;
  showEnglishPrep: boolean;
  lang: AppLanguage;
}) {
  const isFa = lang === 'fa';
  const intensityPercent =
    item.intensity !== null ? Math.min(100, Math.max(0, (item.intensity / 15) * 100)) : 0;
  const intensityNote = isFa ? item.intensityNoteFa : item.intensityNoteEn;

  return (
    <li className="py-4 first:pt-2 last:pb-1">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
        {/* Reference Sample Identity */}
        <div className="min-w-0">
          {isFa ? (
            <>
              <p className="text-sm font-semibold text-[#1F1C18] leading-snug">{item.sampleFa}</p>
              <p className="font-en text-xs text-[#5C564E] mt-0.5 break-words">{item.sample}</p>
            </>
          ) : (
            <p className="text-sm font-semibold text-[#1F1C18] leading-snug break-words">
              {item.sample}
            </p>
          )}
        </div>

        {/* Type + Per-Reference Calibration Intensity (explicitly tied to THIS reference sample) */}
        <div className="shrink-0 sm:text-end flex flex-wrap sm:flex-col items-baseline sm:items-end gap-x-3 gap-y-1">
          <span className="text-xs font-medium text-[#4A453E]">
            {getReferenceTypeLabel(item.type, lang)}
          </span>

          {item.intensity !== null ? (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#1F1C18] tabular-nums whitespace-nowrap">
                {isFa
                  ? `شدت این مرجع: ${formatLocaleDigits(item.intensity.toFixed(1), lang)} از ۱۵`
                  : `Reference intensity: ${item.intensity.toFixed(1)} / 15`}
              </span>
              <div
                className="w-16 h-1.5 bg-[#EAE7DF] rounded-full overflow-hidden shrink-0"
                aria-hidden="true"
              >
                <div
                  className="h-full bg-[#1B6B4A] rounded-full"
                  style={{ width: `${intensityPercent}%` }}
                />
              </div>
            </div>
          ) : (
            <span className="text-xs text-[#7A736A] whitespace-nowrap">
              {isFa ? 'بدون نمرهٔ شدت ثبت‌شده' : 'No intensity score listed'}
            </span>
          )}
        </div>
      </div>

      {/* Preparation Instructions */}
      <div className="mt-2.5 text-[13px] leading-6 text-[#3E3934]">
        {isFa ? (
          <>
            <span className="font-medium text-[#1F1C18]">روش آماده‌سازی: </span>
            <span>{item.preparationFa}</span>
            {showEnglishPrep && (
              <p className="font-en text-xs text-[#6B655D] mt-1 leading-5">{item.preparationEn}</p>
            )}
          </>
        ) : (
          <>
            <span className="font-medium text-[#1F1C18]">Preparation: </span>
            <span>{item.preparationEn}</span>
          </>
        )}
      </div>

      {intensityNote && <p className="mt-1.5 text-xs text-[#7A736A] leading-5">{intensityNote}</p>}
    </li>
  );
}

function CvaExampleList({
  title,
  icon,
  items,
  showEnglishPrep,
  lang,
}: {
  title: string;
  icon: 'supermarket' | 'sensory_kit';
  items: CvaOlfactoryExample[];
  showEnglishPrep: boolean;
  lang: AppLanguage;
}) {
  if (items.length === 0) return null;
  const isFa = lang === 'fa';
  const Icon = icon === 'supermarket' ? ShoppingBasket : FlaskConical;

  return (
    <div className="mt-3.5 first:mt-0">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1E4D3B] mb-2">
        <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{title}</span>
      </div>
      <ul className="space-y-2.5">
        {items.map((ex, idx) => (
          <li
            key={`${ex.nameEn}-${idx}`}
            className="bg-white/85 rounded-xl px-3.5 py-2.5 border border-[#E1EAE4]"
          >
            {isFa ? (
              <>
                <p className="text-[13px] font-semibold text-[#1F1C18] leading-snug">{ex.nameFa}</p>
                <p className="font-en text-[11px] text-[#5C564E] mt-0.5 text-right break-words">
                  {ex.nameEn}
                </p>
                <p className="mt-1.5 text-xs leading-5 text-[#3E3934]">
                  <span className="font-medium text-[#1F1C18]">آماده‌سازی: </span>
                  {ex.preparationFa}
                </p>
                {showEnglishPrep && ex.preparationEn && (
                  <p className="font-en text-[11px] text-[#6B655D] mt-1 leading-4 text-right">
                    {ex.preparationEn}
                  </p>
                )}
              </>
            ) : (
              <>
                <p className="text-[13px] font-semibold text-[#1F1C18] leading-snug break-words">
                  {ex.nameEn}
                </p>
                {ex.preparationEn && (
                  <p className="mt-1.5 text-xs leading-5 text-[#3E3934]">
                    <span className="font-medium text-[#1F1C18]">Preparation: </span>
                    {ex.preparationEn}
                  </p>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function CvaTrainingBlock({
  training,
  showEnglishPrep,
  onSelectOwner,
  lang,
}: {
  training: ResolvedCvaTraining;
  showEnglishPrep: boolean;
  onSelectOwner: (id: string) => void;
  lang: AppLanguage;
}) {
  const isFa = lang === 'fa';
  const isDirect = training.source === 'direct';
  const [expanded, setExpanded] = useState(isDirect);

  useEffect(() => {
    setExpanded(isDirect);
  }, [training.owner.id, isDirect]);

  const supermarketItems = training.cva.examples.filter((e) => e.kind === 'supermarket');
  const kitItems = training.cva.examples.filter((e) => e.kind === 'sensory_kit');
  const cvaPathEn = training.cva.subCategoryEn
    ? `${training.cva.mainCategoryEn} → ${training.cva.subCategoryEn}`
    : training.cva.mainCategoryEn;
  const cataLabelFaClean = training.cva.cataLabelFa.replace(/\s*\([^)]*\)\s*$/, '');
  const cataLabelEn = training.cva.subCategoryEn ?? training.cva.mainCategoryEn;

  return (
    <section
      aria-label={isFa ? 'نمونه‌های تمرینی CVA' : 'SCA CVA Training Examples'}
      data-testid="cva-training-section"
      data-cva-source={training.source}
      className="mt-6 pt-5 border-t border-[#ECEAE2]"
    >
      <div className="rounded-xl bg-[#F4F8F5] border border-[#D8E5DD] p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[#163D2E]">
              {isFa
                ? 'نمونه‌های تمرینی CVA — فرم توصیفی SCA'
                : 'CVA Training Examples — SCA Descriptive Form'}
            </h3>
            <p className="mt-1 text-xs leading-5 text-[#3E554B]">
              {isFa ? (
                isDirect ? (
                  <>
                    چک‌باکس CATA:{' '}
                    <strong className="font-semibold text-[#163D2E]">{cataLabelFaClean}</strong> —
                    مکمل تمرینی جدا از مرجع‌های کالیبراسیون ۱۵‌نقطه‌ای WCR 2.0.
                  </>
                ) : (
                  <>
                    در فرم توصیفی CVA زیر چک‌باکس{' '}
                    <button
                      type="button"
                      onClick={() => onSelectOwner(training.owner.id)}
                      className="font-semibold text-[#163D2E] hover:underline underline-offset-4"
                    >
                      {cataLabelFaClean}
                    </button>{' '}
                    قرار می‌گیرد.
                  </>
                )
              ) : isDirect ? (
                <>
                  CATA checkbox:{' '}
                  <strong className="font-semibold text-[#163D2E]">{cataLabelEn}</strong> —
                  Supplementary training examples separate from 15-point WCR 2.0 calibration
                  references.
                </>
              ) : (
                <>
                  Grouped under the CVA Descriptive Form CATA checkbox{' '}
                  <button
                    type="button"
                    onClick={() => onSelectOwner(training.owner.id)}
                    className="font-semibold text-[#163D2E] hover:underline underline-offset-4"
                  >
                    {cataLabelEn}
                  </button>
                  .
                </>
              )}
            </p>
            <p
              className={`font-en text-[11px] text-[#5A7267] mt-0.5 ${isFa ? 'text-right' : 'text-start'}`}
            >
              {cvaPathEn}
            </p>
          </div>

          {!isDirect && (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((prev) => !prev)}
              className="shrink-0 min-h-[36px] px-2.5 text-xs font-semibold text-[#1B6B4A] hover:bg-[#1B6B4A]/10 rounded-lg inline-flex items-center gap-1 transition-colors"
            >
              <span>
                {isFa
                  ? expanded
                    ? 'بستن'
                    : `مشاهدهٔ ${formatLocaleDigits(training.cva.examples.length, lang)} نمونه`
                  : expanded
                  ? 'Hide'
                  : `View ${training.cva.examples.length} examples`}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${expanded ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
          )}
        </div>

        {expanded && (
          <div className="mt-4 pt-3.5 border-t border-[#D8E5DD]">
            <CvaExampleList
              title={isFa ? 'نمونه‌های در دسترس (سوپرمارکتی)' : 'Grocery / Everyday Examples'}
              icon="supermarket"
              items={supermarketItems}
              showEnglishPrep={showEnglishPrep}
              lang={lang}
            />
            <CvaExampleList
              title={isFa ? 'کیت‌های تخصصی بویایی' : 'Sensory Reference Kits'}
              icon="sensory_kit"
              items={kitItems}
              showEnglishPrep={showEnglishPrep}
              lang={lang}
            />

            <div className="mt-4 pt-3 border-t border-[#D8E5DD]/80 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#4E645A]">
                {isFa
                  ? 'منبع رسمی: کتابخانهٔ نمونه‌های بویایی CVA (بدون نمرهٔ شدت)'
                  : 'Official source: SCA CVA Olfactory Examples (unscored training references)'}
              </span>
              <a
                href={getOfficialCvaExamplesUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#1B6B4A] hover:underline underline-offset-4 py-0.5"
              >
                <span>
                  {isFa ? 'کتابخانهٔ رسمی CVA در SCA' : 'Official SCA CVA Olfactory Library'}
                </span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function DescriptorCard({
  descriptor,
  onSelect,
  onOpenReviewQueue,
  lang,
}: DescriptorCardProps) {
  const isFa = lang === 'fa';
  const [showEnglishSource, setShowEnglishSource] = useState(false);
  const BreadcrumbArrow = isFa ? ArrowLeft : ArrowRight;
  const SubChevron = isFa ? ChevronLeft : ChevronRight;

  if (!descriptor) {
    const starterItems = isFa
      ? [
          { id: 'fruity__citrus-fruit__lemon', label: 'میوه‌ای ← مرکبات ← لیمو' },
          { id: 'floral__floral__jasmine', label: 'گلی ← یاس' },
          { id: 'nutty-cocoa__cocoa__dark-chocolate', label: 'کاکائویی ← شکلات تلخ' },
          { id: 'roasted', label: 'برشته (حلقهٔ داخلی)' },
        ]
      : [
          { id: 'fruity__citrus-fruit__lemon', label: 'Fruity → Citrus Fruit → Lemon' },
          { id: 'floral__floral__jasmine', label: 'Floral → Jasmine' },
          { id: 'nutty-cocoa__cocoa__dark-chocolate', label: 'Nutty/Cocoa → Dark Chocolate' },
          { id: 'roasted', label: 'Roasted (Inner ring)' },
        ];

    return (
      <div className="bg-white border border-[#E5E3DC] rounded-2xl p-6 sm:p-7">
        <h2 className="text-xl font-bold text-[#1F1C18]">
          {isFa
            ? 'راهنمای تعاملی چرخهٔ طعمی قهوه‌آزمایان'
            : "Interactive Coffee Taster's Flavor Wheel Guide"}
        </h2>
        <p className="mt-3 text-[15px] leading-7 text-[#4A453E]">
          {isFa ? (
            <>
              روی هر بخش رنگی از حلقهٔ داخلی تا بیرونی چرخه کلیک یا لمس کنید تا تعریف دقیق فارسی،
              مسیر کامل و نمونه‌های مرجع کالیبراسیون بر پایهٔ{' '}
              <span className="font-en font-medium text-[#1F1C18]">WCR Sensory Lexicon 2.0</span>{' '}
              نمایش داده شود.
            </>
          ) : (
            <>
              Click or tap any colored sector from the inner to outer ring to view the sensory
              definition, full hierarchy path, and calibration references grounded in{' '}
              <span className="font-medium text-[#1F1C18]">WCR Sensory Lexicon 2.0</span>.
            </>
          )}
        </p>

        <div className="mt-6 pt-5 border-t border-[#ECEAE2]">
          <p className="text-xs font-medium text-[#6B655D] mb-3">
            {isFa ? 'نمونه‌های پیشنهادی برای شروع:' : 'Suggested starting points:'}
          </p>
          <div className="flex flex-wrap gap-2">
            {starterItems.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => onSelect(sample.id)}
                className="min-h-[40px] px-3.5 py-2 text-xs font-medium text-[#2A211C] bg-[#F6F5F1] hover:bg-[#EAE7DF] rounded-lg transition-colors"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const breadcrumb = getBreadcrumbPath(descriptor.id);
  const children = getChildren(descriptor.id);
  const officialPdfUrl = getOfficialPdfUrl(descriptor.page);
  const cvaTraining = resolveCvaTraining(descriptor.id);
  const primaryDefinition = isFa ? descriptor.definitionFa : descriptor.definitionEn;
  const statusNote = isFa ? descriptor.statusNoteFa : descriptor.statusNoteEn;
  const crossRefNote = isFa ? descriptor.crossRefNoteFa : descriptor.crossRefNoteEn;
  const reviewNote = isFa
    ? descriptor.reviewNoteFa ?? descriptor.statusNoteFa
    : descriptor.reviewNoteEn ?? descriptor.statusNoteEn;

  return (
    <article
      aria-live="polite"
      data-testid="descriptor-card"
      data-descriptor-id={descriptor.id}
      className="bg-white border border-[#E5E3DC] rounded-2xl p-5 sm:p-7"
    >
      {/* Full Interactive Breadcrumb Path */}
      <nav aria-label={isFa ? 'مسیر سلسله‌مراتبی' : 'Hierarchy path'} className="mb-3">
        <ol className="flex flex-wrap items-center gap-1.5 text-xs text-[#5C564E]">
          {breadcrumb.map((node, index) => {
            const isLast = index === breadcrumb.length - 1;
            const nodeLabel = isFa ? node.faName : node.enName;
            return (
              <li key={node.id} className="inline-flex items-center gap-1.5">
                {index > 0 && (
                  <BreadcrumbArrow
                    className="w-3.5 h-3.5 text-[#9A9389] shrink-0"
                    aria-hidden="true"
                  />
                )}
                {isLast ? (
                  <span className="font-semibold text-[#1F1C18]">{nodeLabel}</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelect(node.id)}
                    className="hover:text-[#1F1C18] hover:underline underline-offset-4 transition-colors py-1"
                  >
                    {nodeLabel}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
        {isFa && (
          <p className="font-en text-[11px] text-[#7A736A] mt-0.5 text-right">
            {breadcrumb.map((node) => node.enName).join(' → ')}
          </p>
        )}
      </nav>

      {/* Primary Title Row */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span
              className="w-4 h-4 rounded-sm shrink-0 border border-black/15"
              style={{ backgroundColor: descriptor.color }}
              aria-hidden="true"
            />
            <h2 className="text-2xl font-bold text-[#1F1C18] leading-tight">
              {isFa ? descriptor.faName : descriptor.enName}
            </h2>
          </div>
          {isFa && (
            <p className="font-en text-base font-semibold text-[#5C564E] mt-1 text-right">
              {descriptor.enName}
            </p>
          )}
        </div>

        {descriptor.page !== null && (
          <div className="shrink-0 text-end">
            <span className="block text-[11px] text-[#7A736A]">
              {isFa ? 'صفحهٔ چاپی واژه‌نامه' : 'WCR Printed Page'}
            </span>
            <span className="text-lg font-bold text-[#1F1C18] tabular-nums">
              {formatLocaleDigits(descriptor.page, lang)}
            </span>
          </div>
        )}
      </div>

      {/* Quiet Unboxed Metadata Line */}
      <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#5C564E]">
        <span>{getRingLabel(descriptor.ring, lang)}</span>
        <span aria-hidden="true">·</span>
        <span className="inline-flex items-center gap-1.5 font-medium text-[#2A2622]">
          <StatusIcon status={descriptor.matchStatus} />
          <span>{getMatchStatusLabel(descriptor.matchStatus, lang)}</span>
        </span>
        {descriptor.wcrEntryName && descriptor.matchStatus === 'mapped' && (
          <>
            <span aria-hidden="true">·</span>
            <span>
              {isFa ? 'مدخل واژه‌نامه: ' : 'WCR lexicon entry: '}
              <span className="font-en font-semibold text-[#1F1C18]">
                {descriptor.wcrEntryName}
              </span>
            </span>
          </>
        )}
      </div>

      {/* Definition or Honest Category/Review State */}
      <div className="mt-5 pt-5 border-t border-[#ECEAE2]">
        {primaryDefinition ? (
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <h3 className="text-sm font-semibold text-[#1F1C18]">
                {isFa ? 'توضیح حسی (بر پایهٔ WCR 2.0)' : 'Sensory Definition (WCR 2.0)'}
              </h3>
              {isFa && (
                <button
                  type="button"
                  onClick={() => setShowEnglishSource((prev) => !prev)}
                  className="text-xs font-medium text-[#1B6B4A] hover:underline underline-offset-4 py-1"
                >
                  {showEnglishSource ? 'پنهان کردن متن انگلیسی' : 'نمایش متن انگلیسی سند'}
                </button>
              )}
            </div>

            <p className="text-[15px] leading-7 text-[#2A2622]">{primaryDefinition}</p>

            {isFa && showEnglishSource && descriptor.definitionEn && (
              <p className="font-en mt-2.5 text-[13px] leading-6 text-[#5C564E] bg-[#F7F6F2] rounded-xl px-3.5 py-2.5 border border-[#ECEAE2]">
                {descriptor.definitionEn}
              </p>
            )}

            {statusNote && <p className="mt-3 text-xs leading-6 text-[#5C564E]">{statusNote}</p>}
            {crossRefNote && (
              <p className="mt-2 text-xs leading-6 text-[#6B655D]">{crossRefNote}</p>
            )}
          </div>
        ) : descriptor.matchStatus === 'needs_review' ? (
          <div className="rounded-xl bg-[#FDF8EE] border border-[#EBDAB2] p-4">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#B45309] mt-0.5 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-[#78350F]">
                  {isFa
                    ? 'تطبیق مبهم — بدون حدس تعریف، شدت یا شمارهٔ صفحه'
                    : 'Ambiguous Match — No Guessed Definition, Intensity, or Page'}
                </h3>
                <p className="mt-1.5 text-[13px] leading-6 text-[#78350F]/90">{reviewNote}</p>

                {descriptor.candidateWcrEntries && descriptor.candidateWcrEntries.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-[#EBDAB2]/80">
                    <p className="text-xs font-semibold text-[#78350F] mb-1.5">
                      {isFa
                        ? 'مدخل‌های احتمالی برای بررسی مدرس:'
                        : 'Candidate WCR entries for instructor review:'}
                    </p>
                    <ul className="space-y-1.5 text-xs text-[#78350F]/90">
                      {descriptor.candidateWcrEntries.map((cand) => (
                        <li key={`${cand.name}-${cand.page}`}>
                          <span className="font-en font-semibold">{cand.name}</span>{' '}
                          {isFa
                            ? `(صفحهٔ ${formatLocaleDigits(cand.page, lang)}): ${cand.reasonFa}`
                            : `(p. ${cand.page}): ${cand.reasonEn ?? ''}`}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <button
                  type="button"
                  onClick={onOpenReviewQueue}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#92400E] hover:underline underline-offset-4 py-1"
                >
                  <span>{isFa ? 'مشاهدهٔ فهرست کامل بازبینی' : 'View full review queue'}</span>
                  <SubChevron className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl bg-[#F7F6F2] border border-[#E5E3DC] p-4">
            <div className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-[#5C564E] mt-0.5 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-[#1F1C18]">
                  {isFa
                    ? 'عنوان دسته روی چرخه — بدون مدخل مستقل در واژه‌نامه'
                    : 'Wheel Category Header — No Standalone Lexicon Entry'}
                </h3>
                <p className="mt-1.5 text-[13px] leading-6 text-[#4A453E]">{statusNote}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Calibration References Section */}
      {descriptor.references.length > 0 && (
        <div className="mt-6 pt-5 border-t border-[#ECEAE2]">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#1F1C18]">
              {isFa
                ? `نمونه‌های مرجع کالیبراسیون (${formatLocaleDigits(descriptor.references.length, lang)})`
                : `Calibration References (${descriptor.references.length})`}
            </h3>
            <span className="text-[11px] text-[#7A736A]">
              {isFa ? 'مقیاس ۰ تا ۱۵' : '0–15 Scale'}
            </span>
          </div>

          <p className="mt-1.5 text-xs leading-5 text-[#6B655D]">
            {isFa
              ? 'شدت ثبت‌شده کنار هر ردیف، نمرهٔ کالیبراسیونِ همان نمونهٔ مرجع است و به‌معنای شدت ثابت این توصیفگر در قهوه نیست.'
              : 'The intensity score shown next to each item applies only to that specific calibration reference sample, not as a fixed intensity for this descriptor in coffee.'}
          </p>

          <ul className="mt-3 divide-y divide-[#ECEAE2]">
            {descriptor.references.map((item, idx) => (
              <ReferenceRow
                key={`${descriptor.id}-ref-${idx}`}
                item={item}
                showEnglishPrep={showEnglishSource}
                lang={lang}
              />
            ))}
          </ul>
        </div>
      )}

      {/* Supplementary SCA CVA Descriptive Form Olfactory Examples */}
      {cvaTraining && (
        <CvaTrainingBlock
          training={cvaTraining}
          showEnglishPrep={showEnglishSource}
          onSelectOwner={onSelect}
          lang={lang}
        />
      )}

      {/* Sub-Branches (Children) */}
      {children.length > 0 && (
        <div className="mt-6 pt-5 border-t border-[#ECEAE2]">
          <h3 className="text-sm font-semibold text-[#1F1C18] mb-3">
            {isFa
              ? `زیرشاخه‌ها (${formatLocaleDigits(children.length, lang)})`
              : `Sub-branches (${children.length})`}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {children.map((child) => (
              <button
                key={child.id}
                type="button"
                onClick={() => onSelect(child.id)}
                className="min-h-[48px] px-3.5 py-2.5 text-start rounded-xl border border-[#E5E3DC] hover:border-[#BDB8AC] hover:bg-[#FAF9F6] transition-colors flex items-center justify-between gap-2 group focus-visible:outline-2 focus-visible:outline-[#1B6B4A]"
              >
                <div className="min-w-0 flex items-center gap-2.5">
                  <span
                    className="w-3 h-3 rounded-xs shrink-0 border border-black/15"
                    style={{ backgroundColor: child.color }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    {isFa ? (
                      <>
                        <span className="block text-sm font-medium text-[#1F1C18] truncate">
                          {child.faName}
                        </span>
                        <span className="block font-en text-[11px] text-[#6B655D] truncate text-right">
                          {child.enName}
                        </span>
                      </>
                    ) : (
                      <span className="block text-sm font-medium text-[#1F1C18] truncate">
                        {child.enName}
                      </span>
                    )}
                  </div>
                </div>
                <div className="shrink-0 flex items-center gap-1 text-[11px] text-[#7A736A]">
                  {child.page !== null && (
                    <span className="tabular-nums">
                      {isFa
                        ? `ص ${formatLocaleDigits(child.page, lang)}`
                        : `p. ${child.page}`}
                    </span>
                  )}
                  <SubChevron
                    className="w-4 h-4 text-[#9A9389] group-hover:text-[#1F1C18] transition-colors"
                    aria-hidden="true"
                  />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Official PDF Link & Printed Page Reference */}
      <div className="mt-6 pt-4 border-t border-[#ECEAE2] flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-[#5C564E]">
          <BookOpen className="w-4 h-4 text-[#7A736A] shrink-0" aria-hidden="true" />
          {descriptor.page !== null ? (
            isFa ? (
              <span>
                صفحهٔ چاپی{' '}
                <strong className="font-semibold text-[#1F1C18] tabular-nums">
                  {formatLocaleDigits(descriptor.page, lang)}
                </strong>{' '}
                در <span className="font-en">WCR Sensory Lexicon 2.0</span>
              </span>
            ) : (
              <span>
                Printed page{' '}
                <strong className="font-semibold text-[#1F1C18] tabular-nums">
                  {descriptor.page}
                </strong>{' '}
                in WCR Sensory Lexicon 2.0
              </span>
            )
          ) : (
            <span>
              {isFa
                ? 'صفحهٔ اختصاصی در WCR 2.0 برای این بلوک ثبت نشده است'
                : 'No standalone page recorded in WCR 2.0 for this block'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-4">
          <a
            href={officialPdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-semibold text-[#1B6B4A] hover:underline underline-offset-4 py-1"
          >
            <span>
              {descriptor.page !== null
                ? isFa
                  ? `باز کردن PDF رسمی (صفحهٔ ${formatLocaleDigits(descriptor.page, lang)})`
                  : `Open official PDF (p. ${descriptor.page})`
                : isFa
                ? 'باز کردن PDF رسمی واژه‌نامه'
                : 'Open official WCR PDF'}
            </span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>

          <a
            href={flavorWheelDataset.officialWcrWebUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#6B655D] hover:text-[#1F1C18] hover:underline underline-offset-4 py-1"
          >
            {isFa ? 'وب‌سایت WCR' : 'WCR Website'}
          </a>
        </div>
      </div>
    </article>
  );
}
