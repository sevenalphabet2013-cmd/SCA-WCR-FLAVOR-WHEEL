import { useMemo, useState } from 'react';
import { ChevronDown, ChevronLeft, Search, X } from 'lucide-react';
import type { WheelDescriptor } from '../types/flavorWheel';
import {
  flavorWheelDataset,
  getBreadcrumbPath,
  getChildren,
  searchDescriptors,
  toPersianDigits,
} from '../utils/wheelData';

interface HierarchyExplorerProps {
  selectedId: string | null;
  onSelect: (id: string) => void;
  compact?: boolean;
}

export function HierarchyExplorer({
  selectedId,
  onSelect,
  compact = false,
}: HierarchyExplorerProps) {
  const [query, setQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set(['fruity', 'fruity__citrus-fruit'])
  );

  const ring1Items = useMemo(
    () => flavorWheelDataset.descriptors.filter((d) => d.ring === 1),
    []
  );

  const searchResults = useMemo(() => {
    if (!query.trim()) return [];
    return searchDescriptors(query);
  }, [query]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const renderNode = (node: WheelDescriptor, depth: number) => {
    const children = getChildren(node.id);
    const hasChildren = children.length > 0;
    const isExpanded = expandedIds.has(node.id);
    const isSelected = selectedId === node.id;

    return (
      <li key={node.id} className="border-b border-[#F0EEE8] last:border-b-0">
        <div
          className={`flex items-center justify-between gap-2 transition-colors ${
            isSelected ? 'bg-[#1B6B4A]/8' : 'hover:bg-[#FAF9F6]'
          }`}
          style={{ paddingRight: `${depth * 16 + 12}px`, paddingLeft: '12px' }}
        >
          <button
            type="button"
            onClick={() => onSelect(node.id)}
            className="flex-1 min-w-0 min-h-[46px] py-2 text-right flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#1B6B4A] rounded"
          >
            <span
              className="w-3 h-3 rounded-xs shrink-0 border border-black/15"
              style={{ backgroundColor: node.color }}
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1 flex flex-wrap items-baseline gap-x-2">
              <span
                className={`text-sm truncate ${
                  isSelected ? 'font-bold text-[#144D35]' : 'font-medium text-[#1F1C18]'
                }`}
              >
                {node.faName}
              </span>
              <span className="font-en text-xs text-[#6B655D] truncate">{node.enName}</span>
            </span>
            {node.page !== null && (
              <span className="text-[11px] text-[#7A736A] tabular-nums shrink-0">
                ص {toPersianDigits(node.page)}
              </span>
            )}
          </button>

          {hasChildren && (
            <button
              type="button"
              onClick={() => toggleExpand(node.id)}
              aria-expanded={isExpanded}
              aria-label={
                isExpanded
                  ? `بستن زیرشاخه‌های ${node.faName}`
                  : `باز کردن زیرشاخه‌های ${node.faName}`
              }
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[#6B655D] hover:text-[#1F1C18] rounded-lg focus-visible:outline-2 focus-visible:outline-[#1B6B4A]"
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          )}
        </div>

        {hasChildren && isExpanded && (
          <ul role="group" aria-label={`زیرشاخه‌های ${node.faName}`}>
            {children.map((child) => renderNode(child, depth + 1))}
          </ul>
        )}
      </li>
    );
  };

  return (
    <section
      aria-label="جست‌وجو و فهرست سلسله‌مراتبی توصیفگرها"
      className="bg-white border border-[#E5E3DC] rounded-2xl overflow-hidden flex flex-col"
    >
      <div className="p-4 border-b border-[#ECEAE2]">
        <div className="flex items-baseline justify-between gap-2 mb-2.5">
          <h2 className="text-base font-bold text-[#1F1C18]">جست‌وجو و فهرست سلسله‌مراتبی</h2>
          <span className="text-xs text-[#6B655D] tabular-nums">
            {toPersianDigits(flavorWheelDataset.descriptors.length)} بلوک
          </span>
        </div>

        <label htmlFor="descriptor-search-input" className="sr-only">
          جست‌وجوی توصیفگر به فارسی یا انگلیسی
        </label>
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#7A736A] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="descriptor-search-input"
            type="text"
            inputMode="search"
            role="searchbox"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جست‌وجو به فارسی یا انگلیسی (مثلاً لیمو، میخک، Lemon)..."
            className="w-full min-h-[44px] pr-10 pl-10 py-2 text-sm bg-[#F6F5F1] border border-[#E2DFD7] rounded-xl text-[#1F1C18] placeholder:text-[#7A736A] focus:bg-white focus:border-[#1B6B4A] focus:outline-none transition-colors"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="پاک کردن جست‌وجو"
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center absolute left-1 top-1/2 -translate-y-1/2 text-[#6B655D] hover:text-[#1F1C18] rounded-lg"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Results or Hierarchical 3-Level Tree */}
      <div
        className={`overflow-y-auto ${compact ? 'max-h-[380px]' : 'max-h-[calc(100vh-15rem)]'}`}
      >
        {query.trim() ? (
          searchResults.length > 0 ? (
            <div>
              <p className="px-4 py-2 text-xs text-[#6B655D] bg-[#FAF9F6] border-b border-[#ECEAE2]">
                {toPersianDigits(searchResults.length)} نتیجه پیدا شد
              </p>
              <ul className="divide-y divide-[#F0EEE8]">
                {searchResults.map((item) => {
                  const pathFa = getBreadcrumbPath(item.id)
                    .map((n) => n.faName)
                    .join(' ← ');
                  const isSelected = selectedId === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onSelect(item.id)}
                        className={`w-full min-h-[54px] px-4 py-2.5 text-right flex items-center justify-between gap-3 transition-colors ${
                          isSelected ? 'bg-[#1B6B4A]/8' : 'hover:bg-[#FAF9F6]'
                        }`}
                      >
                        <div className="min-w-0 flex items-start gap-2.5">
                          <span
                            className="w-3 h-3 rounded-xs shrink-0 mt-1 border border-black/15"
                            style={{ backgroundColor: item.color }}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-baseline gap-x-2">
                              <span className="text-sm font-semibold text-[#1F1C18]">
                                {item.faName}
                              </span>
                              <span className="font-en text-xs text-[#5C564E]">{item.enName}</span>
                            </div>
                            <span className="block text-[11px] text-[#7A736A] mt-0.5 truncate">
                              {pathFa}
                            </span>
                          </div>
                        </div>
                        {item.page !== null && (
                          <span className="text-xs text-[#6B655D] tabular-nums shrink-0">
                            ص {toPersianDigits(item.page)}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <div className="p-6 text-center text-sm text-[#6B655D]">
              توصیفگری با عبارت «{query}» پیدا نشد. نام فارسی یا انگلیسی دیگری امتحان کنید.
            </div>
          )
        ) : (
          <ul aria-label="فهرست سلسله‌مراتبی سه سطحی چرخهٔ طعمی قهوه‌آزمایان">
            {ring1Items.map((root) => renderNode(root, 0))}
          </ul>
        )}
      </div>
    </section>
  );
}
