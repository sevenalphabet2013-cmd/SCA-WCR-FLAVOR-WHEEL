import { AlertTriangle, ChevronLeft, Download, FolderTree } from 'lucide-react';
import {
  flavorWheelDataset,
  getBreadcrumbPath,
  getChildren,
  getDescriptorsByStatus,
  getOfficialPdfUrl,
  toPersianDigits,
} from '../utils/wheelData';

interface ReviewQueuePanelProps {
  onSelectDescriptor: (id: string) => void;
}

export function ReviewQueuePanel({ onSelectDescriptor }: ReviewQueuePanelProps) {
  const reviewItems = getDescriptorsByStatus('needs_review');
  const categoryItems = getDescriptorsByStatus('category_only');
  const exactCount = getDescriptorsByStatus('exact').length;
  const mappedCount = getDescriptorsByStatus('mapped').length;

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(flavorWheelDataset, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'kia-academy-flavor-wheel-wcr2.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      aria-label="صف بازبینی تطبیق‌های مبهم و داده‌های قابل‌ویرایش"
      className="space-y-6"
    >
      {/* Editorial Summary & JSON Export */}
      <div className="bg-white border border-[#E5E3DC] rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-[#1F1C18]">
              صف بازبینی تطبیق‌های مبهم با WCR 2.0
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#4A453E]">
              برای حفظ دقت علمی، هیچ تعریف، نمرهٔ شدت یا شمارهٔ صفحه‌ای برای بلوک‌های مبهم یا
              عنوان‌های دسته حدس زده نشده است. تمام محتوای این پیش‌نمایش از فایل JSON قابل‌ویرایش
              بارگذاری می‌شود.
            </p>
          </div>

          <button
            type="button"
            onClick={handleDownloadJson}
            className="min-h-[44px] px-4 py-2 text-xs sm:text-sm font-medium text-[#1F1C18] bg-[#F6F5F1] hover:bg-[#EAE7DF] border border-[#DDD9CE] rounded-xl inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#1B6B4A]"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>دانلود JSON قابل‌ویرایش</span>
          </button>
        </div>

        {/* Clean Unboxed Audit Stats */}
        <div className="mt-5 pt-4 border-t border-[#ECEAE2] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#5C564E] tabular-nums">
          <span>
            تطبیق مستقیم: <strong className="text-[#1F1C18]">{toPersianDigits(exactCount)}</strong>
          </span>
          <span>
            تطبیق معنایی (نام متفاوت):{' '}
            <strong className="text-[#1F1C18]">{toPersianDigits(mappedCount)}</strong>
          </span>
          <span>
            عنوان دسته بدون مدخل مستقل:{' '}
            <strong className="text-[#1F1C18]">{toPersianDigits(categoryItems.length)}</strong>
          </span>
          <span>
            نیازمند بازبینی:{' '}
            <strong className="text-[#B45309]">{toPersianDigits(reviewItems.length)}</strong>
          </span>
        </div>
      </div>

      {/* Ambiguous Items Requiring Editorial Review */}
      <div className="bg-white border border-[#E5E3DC] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#ECEAE2] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0" aria-hidden="true" />
          <h3 className="text-base font-bold text-[#1F1C18]">
            بلوک‌های نیازمند بازبینی ({toPersianDigits(reviewItems.length)})
          </h3>
        </div>

        <ul className="divide-y divide-[#ECEAE2]">
          {reviewItems.map((item) => {
            const pathFa = getBreadcrumbPath(item.id)
              .map((n) => n.faName)
              .join(' ← ');
            const children = getChildren(item.id);
            return (
              <li key={item.id} className="p-5">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span
                        className="w-3.5 h-3.5 rounded-xs border border-black/15 shrink-0"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span className="text-base font-bold text-[#1F1C18]">{item.faName}</span>
                      <span className="font-en text-sm text-[#5C564E]">{item.enName}</span>
                      <span className="text-xs text-[#7A736A]">
                        (حلقهٔ {toPersianDigits(item.ring)})
                      </span>
                    </div>
                    <p className="text-xs text-[#6B655D] mt-1">مسیر: {pathFa}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectDescriptor(item.id)}
                    className="min-h-[40px] px-3 py-1.5 text-xs font-semibold text-[#1B6B4A] hover:bg-[#1B6B4A]/8 rounded-lg inline-flex items-center gap-1 whitespace-nowrap shrink-0 self-start"
                  >
                    <span>نمایش روی چرخه</span>
                    <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <p className="mt-3 text-[13px] leading-6 text-[#3E3934]">{item.reviewNoteFa}</p>

                {item.candidateWcrEntries && item.candidateWcrEntries.length > 0 && (
                  <div className="mt-3 text-xs text-[#5C564E] space-y-1">
                    {item.candidateWcrEntries.map((cand) => (
                      <div key={`${item.id}-${cand.name}`}>
                        <span>مدخل پیشنهادی برای بررسی: </span>
                        <a
                          href={getOfficialPdfUrl(cand.page)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-en font-semibold text-[#1B6B4A] hover:underline"
                        >
                          {cand.name} (p. {cand.page})
                        </a>
                        <span> — {cand.reasonFa}</span>
                      </div>
                    ))}
                  </div>
                )}

                {children.length > 0 && (
                  <p className="mt-2.5 text-xs text-[#7A736A]">
                    زیرشاخه‌های موجود: {children.map((c) => c.faName).join('، ')}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {/* Category-Only Blocks Summary */}
      <div className="bg-white border border-[#E5E3DC] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#ECEAE2] flex items-center gap-2">
          <FolderTree className="w-4 h-4 text-[#5C564E] shrink-0" aria-hidden="true" />
          <h3 className="text-base font-bold text-[#1F1C18]">
            عنوان‌های دسته بدون مدخل مستقل در واژه‌نامه ({toPersianDigits(categoryItems.length)})
          </h3>
        </div>

        <ul className="divide-y divide-[#ECEAE2]">
          {categoryItems.map((item) => {
            const children = getChildren(item.id);
            return (
              <li
                key={item.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-xs border border-black/15 shrink-0"
                      style={{ backgroundColor: item.color }}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-semibold text-[#1F1C18]">{item.faName}</span>
                    <span className="font-en text-xs text-[#6B655D]">{item.enName}</span>
                  </div>
                  <p className="text-xs text-[#6B655D] mt-1">
                    زیرشاخه‌ها: {children.map((c) => c.faName).join('، ')}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectDescriptor(item.id)}
                  className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-[#4A453E] hover:text-[#1F1C18] hover:bg-[#F6F5F1] rounded-lg inline-flex items-center gap-1 whitespace-nowrap shrink-0 self-start sm:self-center"
                >
                  <span>مشاهده</span>
                  <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
