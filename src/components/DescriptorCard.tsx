import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ExternalLink,
  FlaskConical,
  FolderTree,
  GitCompareArrows,
  Info,
  ShoppingBasket,
} from 'lucide-react';
import type {
  CalibrationReference,
  CvaOlfactoryExample,
  MatchStatus,
  WheelDescriptor,
} from '../types/flavorWheel';
import {
  flavorWheelDataset,
  getBreadcrumbPath,
  getChildren,
  getMatchStatusLabelFa,
  getOfficialCvaExamplesUrl,
  getOfficialPdfUrl,
  getReferenceTypeLabelFa,
  getRingLabelFa,
  resolveCvaTraining,
  toPersianDigits,
  type ResolvedCvaTraining,
} from '../utils/wheelData';

interface DescriptorCardProps {
  descriptor: WheelDescriptor | null;
  onSelect: (id: string) => void;
  onOpenReviewQueue: () => void;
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
}: {
  item: CalibrationReference;
  showEnglishPrep: boolean;
}) {
  const intensityPercent =
    item.intensity !== null ? Math.min(100, Math.max(0, (item.intensity / 15) * 100)) : 0;

  return (
    <li className="py-4 first:pt-2 last:pb-1">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
        {/* Reference Sample Identity */}
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#1F1C18] leading-snug">{item.sampleFa}</p>
          <p className="font-en text-xs text-[#5C564E] mt-0.5 break-words">{item.sample}</p>
        </div>

        {/* Type + Per-Reference Calibration Intensity (explicitly tied to THIS reference sample) */}
        <div className="shrink-0 sm:text-left flex flex-wrap sm:flex-col items-baseline sm:items-end gap-x-3 gap-y-1">
          <span className="text-xs font-medium text-[#4A453E]">
            {getReferenceTypeLabelFa(item.type)}
          </span>

          {item.intensity !== null ? (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#1F1C18] tabular-nums whitespace-nowrap">
                شدت این مرجع: {toPersianDigits(item.intensity.toFixed(1))} از ۱۵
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
              بدون نمرهٔ شدت ثبت‌شده
            </span>
          )}
        </div>
      </div>

      {/* Preparation Instructions */}
      <div className="mt-2.5 text-[13px] leading-6 text-[#3E3934]">
        <span className="font-medium text-[#1F1C18]">روش آماده‌سازی: </span>
        <span>{item.preparationFa}</span>
        {showEnglishPrep && (
          <p className="font-en text-xs text-[#6B655D] mt-1 leading-5">{item.preparationEn}</p>
        )}
      </div>

      {item.intensityNoteFa && (
        <p className="mt-1.5 text-xs text-[#7A736A] leading-5">{item.intensityNoteFa}</p>
      )}
    </li>
  );
}

function CvaExampleList({
  title,
  icon,
  items,
  showEnglishPrep,
}: {
  title: string;
  icon: 'supermarket' | 'sensory_kit';
  items: CvaOlfactoryExample[];
  showEnglishPrep: boolean;
}) {
  if (items.length === 0) return null;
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
}: {
  training: ResolvedCvaTraining;
  showEnglishPrep: boolean;
  onSelectOwner: (id: string) => void;
}) {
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

  return (
    <section
      aria-label="نمونه‌های تمرینی CVA"
      data-testid="cva-training-section"
      data-cva-source={training.source}
      className="mt-6 pt-5 border-t border-[#ECEAE2]"
    >
      <div className="rounded-xl bg-[#F4F8F5] border border-[#D8E5DD] p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[#163D2E]">
              نمونه‌های تمرینی CVA — فرم توصیفی SCA
            </h3>
            <p className="mt-1 text-xs leading-5 text-[#3E554B]">
              {isDirect ? (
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
              )}
            </p>
            <p className="font-en text-[11px] text-[#5A7267] mt-0.5 text-right">{cvaPathEn}</p>
          </div>

          {!isDirect && (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((prev) => !prev)}
              className="shrink-0 min-h-[36px] px-2.5 text-xs font-semibold text-[#1B6B4A] hover:bg-[#1B6B4A]/10 rounded-lg inline-flex items-center gap-1 transition-colors"
            >
              <span>
                {expanded
                  ? 'بستن'
                  : `مشاهدهٔ ${toPersianDigits(training.cva.examples.length)} نمونه`}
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
              title="نمونه‌های در دسترس (سوپرمارکتی)"
              icon="supermarket"
              items={supermarketItems}
              showEnglishPrep={showEnglishPrep}
            />
            <CvaExampleList
              title="کیت‌های تخصصی بویایی"
              icon="sensory_kit"
              items={kitItems}
              showEnglishPrep={showEnglishPrep}
            />

            <div className="mt-4 pt-3 border-t border-[#D8E5DD]/80 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#4E645A]">
                منبع رسمی: کتابخانهٔ نمونه‌های بویایی CVA (بدون نمرهٔ شدت)
              </span>
              <a
                href={getOfficialCvaExamplesUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#1B6B4A] hover:underline underline-offset-4 py-0.5"
              >
                <span>کتابخانهٔ رسمی CVA در SCA</span>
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
}: DescriptorCardProps) {
  const [showEnglishSource, setShowEnglishSource] = useState(false);

  if (!descriptor) {
    return (
      <div className="bg-white border border-[#E5E3DC] rounded-2xl p-6 sm:p-7">
        <h2 className="text-xl font-bold text-[#1F1C18]">
          راهنمای تعاملی چرخهٔ طعمی قهوه‌آزمایان
        </h2>
        <p className="mt-3 text-[15px] leading-7 text-[#4A453E]">
          روی هر بخش رنگی از حلقهٔ داخلی تا بیرونی چرخه کلیک یا لمس کنید تا تعریف دقیق فارسی،
          مسیر کامل و نمونه‌های مرجع کالیبراسیون بر پایهٔ{' '}
          <span className="font-en font-medium text-[#1F1C18]">WCR Sensory Lexicon 2.0</span>{' '}
          نمایش داده شود.
        </p>

        <div className="mt-6 pt-5 border-t border-[#ECEAE2]">
          <p className="text-xs font-medium text-[#6B655D] mb-3">نمونه‌های پیشنهادی برای شروع:</p>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'fruity__citrus-fruit__lemon', label: 'میوه‌ای ← مرکبات ← لیمو' },
              { id: 'floral__floral__jasmine', label: 'گلی ← یاس' },
              { id: 'nutty-cocoa__cocoa__dark-chocolate', label: 'کاکائویی ← شکلات تلخ' },
              { id: 'roasted', label: 'برشته (حلقهٔ داخلی)' },
            ].map((sample) => (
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

  return (
    <article
      aria-live="polite"
      data-testid="descriptor-card"
      data-descriptor-id={descriptor.id}
      className="bg-white border border-[#E5E3DC] rounded-2xl p-5 sm:p-7"
    >
      {/* Full Interactive RTL Breadcrumb Path */}
      <nav aria-label="مسیر سلسله‌مراتبی" className="mb-3">
        <ol className="flex flex-wrap items-center gap-1.5 text-xs text-[#5C564E]">
          {breadcrumb.map((node, index) => {
            const isLast = index === breadcrumb.length - 1;
            return (
              <li key={node.id} className="inline-flex items-center gap-1.5">
                {index > 0 && (
                  <ArrowLeft className="w-3.5 h-3.5 text-[#9A9389] shrink-0" aria-hidden="true" />
                )}
                {isLast ? (
                  <span className="font-semibold text-[#1F1C18]">{node.faName}</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelect(node.id)}
                    className="hover:text-[#1F1C18] hover:underline underline-offset-4 transition-colors py-1"
                  >
                    {node.faName}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
        <p className="font-en text-[11px] text-[#7A736A] mt-0.5 text-right">
          {breadcrumb.map((node) => node.enName).join(' → ')}
        </p>
      </nav>

      {/* Primary Title Row: Persian Equivalent + English Wheel Label */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span
              className="w-4 h-4 rounded-sm shrink-0 border border-black/15"
              style={{ backgroundColor: descriptor.color }}
              aria-hidden="true"
            />
            <h2 className="text-2xl font-bold text-[#1F1C18] leading-tight">
              {descriptor.faName}
            </h2>
          </div>
          <p className="font-en text-base font-semibold text-[#5C564E] mt-1 text-right">
            {descriptor.enName}
          </p>
        </div>

        {descriptor.page !== null && (
          <div className="shrink-0 text-left">
            <span className="block text-[11px] text-[#7A736A]">صفحهٔ چاپی واژه‌نامه</span>
            <span className="text-lg font-bold text-[#1F1C18] tabular-nums">
              {toPersianDigits(descriptor.page)}
            </span>
          </div>
        )}
      </div>

      {/* Quiet Unboxed Metadata Line */}
      <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#5C564E]">
        <span>{getRingLabelFa(descriptor.ring)}</span>
        <span aria-hidden="true">·</span>
        <span className="inline-flex items-center gap-1.5 font-medium text-[#2A2622]">
          <StatusIcon status={descriptor.matchStatus} />
          <span>{getMatchStatusLabelFa(descriptor.matchStatus)}</span>
        </span>
        {descriptor.wcrEntryName && descriptor.matchStatus === 'mapped' && (
          <>
            <span aria-hidden="true">·</span>
            <span>
              مدخل واژه‌نامه:{' '}
              <span className="font-en font-semibold text-[#1F1C18]">
                {descriptor.wcrEntryName}
              </span>
            </span>
          </>
        )}
      </div>

      {/* Definition or Honest Category/Review State */}
      <div className="mt-5 pt-5 border-t border-[#ECEAE2]">
        {descriptor.definitionFa ? (
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <h3 className="text-sm font-semibold text-[#1F1C18]">
                توضیح حسی (بر پایهٔ WCR 2.0)
              </h3>
              <button
                type="button"
                onClick={() => setShowEnglishSource((prev) => !prev)}
                className="text-xs font-medium text-[#1B6B4A] hover:underline underline-offset-4 py-1"
              >
                {showEnglishSource ? 'پنهان کردن متن انگلیسی' : 'نمایش متن انگلیسی سند'}
              </button>
            </div>

            <p className="text-[15px] leading-7 text-[#2A2622]">{descriptor.definitionFa}</p>

            {showEnglishSource && descriptor.definitionEn && (
              <p className="font-en mt-2.5 text-[13px] leading-6 text-[#5C564E] bg-[#F7F6F2] rounded-xl px-3.5 py-2.5 border border-[#ECEAE2]">
                {descriptor.definitionEn}
              </p>
            )}

            {descriptor.statusNoteFa && (
              <p className="mt-3 text-xs leading-6 text-[#5C564E]">{descriptor.statusNoteFa}</p>
            )}
            {descriptor.crossRefNoteFa && (
              <p className="mt-2 text-xs leading-6 text-[#6B655D]">{descriptor.crossRefNoteFa}</p>
            )}
          </div>
        ) : descriptor.matchStatus === 'needs_review' ? (
          <div className="rounded-xl bg-[#FDF8EE] border border-[#EBDAB2] p-4">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#B45309] mt-0.5 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-[#78350F]">
                  تطبیق مبهم — بدون حدس تعریف، شدت یا شمارهٔ صفحه
                </h3>
                <p className="mt-1.5 text-[13px] leading-6 text-[#78350F]/90">
                  {descriptor.reviewNoteFa ?? descriptor.statusNoteFa}
                </p>

                {descriptor.candidateWcrEntries && descriptor.candidateWcrEntries.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-[#EBDAB2]/80">
                    <p className="text-xs font-semibold text-[#78350F] mb-1.5">
                      مدخل‌های احتمالی برای بررسی مدرس:
                    </p>
                    <ul className="space-y-1.5 text-xs text-[#78350F]/90">
                      {descriptor.candidateWcrEntries.map((cand) => (
                        <li key={`${cand.name}-${cand.page}`}>
                          <span className="font-en font-semibold">{cand.name}</span> (صفحهٔ{' '}
                          {toPersianDigits(cand.page)}): {cand.reasonFa}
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
                  <span>مشاهدهٔ فهرست کامل بازبینی</span>
                  <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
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
                  عنوان دسته روی چرخه — بدون مدخل مستقل در واژه‌نامه
                </h3>
                <p className="mt-1.5 text-[13px] leading-6 text-[#4A453E]">
                  {descriptor.statusNoteFa}
                </p>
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
              نمونه‌های مرجع کالیبراسیون ({toPersianDigits(descriptor.references.length)})
            </h3>
            <span className="text-[11px] text-[#7A736A]">مقیاس ۰ تا ۱۵</span>
          </div>

          <p className="mt-1.5 text-xs leading-5 text-[#6B655D]">
            شدت ثبت‌شده کنار هر ردیف، نمرهٔ کالیبراسیونِ همان نمونهٔ مرجع است و به‌معنای شدت ثابت
            این توصیفگر در قهوه نیست.
          </p>

          <ul className="mt-3 divide-y divide-[#ECEAE2]">
            {descriptor.references.map((item, idx) => (
              <ReferenceRow
                key={`${descriptor.id}-ref-${idx}`}
                item={item}
                showEnglishPrep={showEnglishSource}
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
        />
      )}

      {/* Sub-Branches (Children) */}
      {children.length > 0 && (
        <div className="mt-6 pt-5 border-t border-[#ECEAE2]">
          <h3 className="text-sm font-semibold text-[#1F1C18] mb-3">
            زیرشاخه‌ها ({toPersianDigits(children.length)})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {children.map((child) => (
              <button
                key={child.id}
                type="button"
                onClick={() => onSelect(child.id)}
                className="min-h-[48px] px-3.5 py-2.5 text-right rounded-xl border border-[#E5E3DC] hover:border-[#BDB8AC] hover:bg-[#FAF9F6] transition-colors flex items-center justify-between gap-2 group focus-visible:outline-2 focus-visible:outline-[#1B6B4A]"
              >
                <div className="min-w-0 flex items-center gap-2.5">
                  <span
                    className="w-3 h-3 rounded-xs shrink-0 border border-black/15"
                    style={{ backgroundColor: child.color }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <span className="block text-sm font-medium text-[#1F1C18] truncate">
                      {child.faName}
                    </span>
                    <span className="block font-en text-[11px] text-[#6B655D] truncate text-right">
                      {child.enName}
                    </span>
                  </div>
                </div>
                <div className="shrink-0 flex items-center gap-1 text-[11px] text-[#7A736A]">
                  {child.page !== null && (
                    <span className="tabular-nums">ص {toPersianDigits(child.page)}</span>
                  )}
                  <ChevronLeft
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
            <span>
              صفحهٔ چاپی{' '}
              <strong className="font-semibold text-[#1F1C18] tabular-nums">
                {toPersianDigits(descriptor.page)}
              </strong>{' '}
              در <span className="font-en">WCR Sensory Lexicon 2.0</span>
            </span>
          ) : (
            <span>صفحهٔ اختصاصی در WCR 2.0 برای این بلوک ثبت نشده است</span>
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
                ? `باز کردن PDF رسمی (صفحهٔ ${toPersianDigits(descriptor.page)})`
                : 'باز کردن PDF رسمی واژه‌نامه'}
            </span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>

          <a
            href={flavorWheelDataset.officialWcrWebUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#6B655D] hover:text-[#1F1C18] hover:underline underline-offset-4 py-1"
          >
            وب‌سایت WCR
          </a>
        </div>
      </div>
    </article>
  );
}
