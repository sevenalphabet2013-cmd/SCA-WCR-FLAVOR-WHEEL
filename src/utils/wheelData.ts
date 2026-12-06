import rawDataset from '../data/flavorWheelData.json';
import type {
  AppLanguage,
  CvaTrainingSection,
  FlavorWheelDataset,
  MatchStatus,
  WheelDescriptor,
} from '../types/flavorWheel';

export const OFFICIAL_CVA_EXAMPLES_URL =
  'https://sca.coffee/value-assessment/olfactory-examples';

export const flavorWheelDataset: FlavorWheelDataset = rawDataset as FlavorWheelDataset;

export function createDescriptorMap(
  descriptors: WheelDescriptor[] = flavorWheelDataset.descriptors
): Map<string, WheelDescriptor> {
  return new Map(descriptors.map((item) => [item.id, item]));
}

export const descriptorById = createDescriptorMap();

/**
 * Normalizes Persian, Arabic, and Latin text for forgiving bilingual search.
 */
export function normalizeSearchText(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ه')
    .replace(/أ|إ|آ/g, 'ا')
    .replace(/\u200c/g, ' ')
    .replace(/[-/,،]/g, ' ')
    .replace(/\s+/g, ' ');
}

/**
 * Formats ASCII digits into Persian numerals for Persian UI labels while preserving decimal dot/slash clarity.
 */
export function toPersianDigits(value: number | string): string {
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(value).replace(/\d/g, (d) => persianDigits[Number(d)] ?? d);
}

/**
 * Formats numbers using Persian numerals in 'fa' mode and standard ASCII digits in 'en' mode.
 */
export function formatLocaleDigits(value: number | string, lang: AppLanguage): string {
  return lang === 'fa' ? toPersianDigits(value) : String(value);
}

/**
 * Returns the full ancestry chain from Ring 1 to the given descriptor.
 */
export function getBreadcrumbPath(
  descriptorId: string,
  byId: Map<string, WheelDescriptor> = descriptorById
): WheelDescriptor[] {
  const chain: WheelDescriptor[] = [];
  let current = byId.get(descriptorId);
  const visited = new Set<string>();

  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    chain.unshift(current);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }

  return chain;
}

/**
 * Returns direct child descriptors in wheel order.
 */
export function getChildren(
  descriptorId: string,
  byId: Map<string, WheelDescriptor> = descriptorById
): WheelDescriptor[] {
  const node = byId.get(descriptorId);
  if (!node) return [];
  return node.childrenIds
    .map((id) => byId.get(id))
    .filter((item): item is WheelDescriptor => Boolean(item));
}

/**
 * Returns the full set of ancestor IDs (including self) for highlighting lineage on the wheel.
 */
export function getLineageIds(
  descriptorId: string | null,
  byId: Map<string, WheelDescriptor> = descriptorById
): Set<string> {
  if (!descriptorId) return new Set();
  return new Set(getBreadcrumbPath(descriptorId, byId).map((d) => d.id));
}

/**
 * Searches descriptors across Persian name, English name, WCR entry name, path, and Persian definition.
 */
export function searchDescriptors(
  query: string,
  descriptors: WheelDescriptor[] = flavorWheelDataset.descriptors,
  byId: Map<string, WheelDescriptor> = descriptorById
): WheelDescriptor[] {
  const normalized = normalizeSearchText(query);
  if (!normalized) return [];

  const tokens = normalized.split(' ').filter(Boolean);

  const scored = descriptors
    .map((item) => {
      const pathNodes = getBreadcrumbPath(item.id, byId);
      const pathFa = normalizeSearchText(pathNodes.map((n) => n.faName).join(' '));
      const pathEn = normalizeSearchText(pathNodes.map((n) => n.enName).join(' '));
      const fa = normalizeSearchText(item.faName);
      const en = normalizeSearchText(item.enName);
      const wcr = normalizeSearchText(item.wcrEntryName ?? '');
      const defFa = normalizeSearchText(item.definitionFa ?? '');
      const defEn = normalizeSearchText(item.definitionEn ?? '');

      const haystack = `${fa} ${en} ${wcr} ${pathFa} ${pathEn} ${defFa} ${defEn}`;
      if (!tokens.every((t) => haystack.includes(t))) {
        return null;
      }

      let score = 0;
      if (fa === normalized || en === normalized) score += 100;
      else if (fa.startsWith(normalized) || en.startsWith(normalized)) score += 60;
      else if (fa.includes(normalized) || en.includes(normalized)) score += 40;
      else if (wcr.includes(normalized)) score += 30;
      else if (pathFa.includes(normalized) || pathEn.includes(normalized)) score += 20;
      else score += 10;

      // Prefer specific outer descriptors slightly on ties
      score += item.ring;

      return { item, score };
    })
    .filter((entry): entry is { item: WheelDescriptor; score: number } => entry !== null)
    .sort((a, b) => b.score - a.score);

  return scored.map((entry) => entry.item);
}

/**
 * Returns descriptors by match status.
 */
export function getDescriptorsByStatus(
  status: MatchStatus,
  descriptors: WheelDescriptor[] = flavorWheelDataset.descriptors
): WheelDescriptor[] {
  return descriptors.filter((d) => d.matchStatus === status);
}

/**
 * Builds the direct URL to the official bundled WCR Sensory Lexicon 2.0 PDF at a specific printed page.
 * (In WCR Sensory Lexicon 2.0, printed page numbers match PDF page indices 1:1.)
 */
export function getOfficialPdfUrl(page: number | null): string {
  const base = flavorWheelDataset.officialPdfPath;
  if (page === null) return base;
  return `${base}#page=${page}`;
}

export function getMatchStatusLabel(status: MatchStatus, lang: AppLanguage): string {
  if (lang === 'en') {
    switch (status) {
      case 'exact':
        return 'Exact match in WCR 2.0';
      case 'mapped':
        return 'Semantic match (alternate WCR title)';
      case 'category_only':
        return 'Category header (no standalone lexicon entry)';
      case 'needs_review':
        return 'Needs review (ambiguous match)';
    }
  }
  switch (status) {
    case 'exact':
      return 'تطبیق مستقیم با WCR 2.0';
    case 'mapped':
      return 'تطبیق معنایی با عنوان متفاوت در WCR 2.0';
    case 'category_only':
      return 'عنوان دسته (بدون مدخل مستقل در واژه‌نامه)';
    case 'needs_review':
      return 'نیازمند بازبینی (تطبیق مبهم)';
  }
}

export function getMatchStatusLabelFa(status: MatchStatus): string {
  return getMatchStatusLabel(status, 'fa');
}

export function getRingLabel(ring: 1 | 2 | 3, lang: AppLanguage): string {
  if (lang === 'en') {
    switch (ring) {
      case 1:
        return 'Inner ring (Primary category)';
      case 2:
        return 'Middle ring';
      case 3:
        return 'Outer ring (Specific descriptor)';
    }
  }
  switch (ring) {
    case 1:
      return 'حلقهٔ داخلی (دستهٔ اصلی)';
    case 2:
      return 'حلقهٔ میانی';
    case 3:
      return 'حلقهٔ بیرونی (توصیفگر دقیق)';
  }
}

export function getRingLabelFa(ring: 1 | 2 | 3): string {
  return getRingLabel(ring, 'fa');
}

export interface ResolvedCvaTraining {
  source: 'direct' | 'inherited';
  owner: WheelDescriptor;
  cva: CvaTrainingSection;
}

/**
 * Resolves SCA CVA Descriptive Form (CATA) olfactory examples for a wheel block:
 * returns 'direct' when the block corresponds directly to a CVA category/subcategory,
 * or 'inherited' pointing to the closest ancestor CVA CATA box (e.g. Lemon -> Citrus Fruit).
 */
export function resolveCvaTraining(
  descriptorId: string,
  byId: Map<string, WheelDescriptor> = descriptorById
): ResolvedCvaTraining | null {
  const self = byId.get(descriptorId);
  if (!self) return null;

  if (self.cvaExamples && self.cvaExamples.examples.length > 0) {
    return { source: 'direct', owner: self, cva: self.cvaExamples };
  }

  let cursor = self.parentId ? byId.get(self.parentId) : undefined;
  const visited = new Set<string>([self.id]);
  while (cursor && !visited.has(cursor.id)) {
    visited.add(cursor.id);
    if (cursor.cvaExamples && cursor.cvaExamples.examples.length > 0) {
      return { source: 'inherited', owner: cursor, cva: cursor.cvaExamples };
    }
    cursor = cursor.parentId ? byId.get(cursor.parentId) : undefined;
  }

  return null;
}

export function getOfficialCvaExamplesUrl(): string {
  return flavorWheelDataset.officialCvaExamplesUrl ?? OFFICIAL_CVA_EXAMPLES_URL;
}

export function getReferenceTypeLabel(type: string, lang: AppLanguage): string {
  if (lang === 'en') {
    switch (type) {
      case 'Aroma':
        return 'Aroma';
      case 'Flavor':
        return 'Flavor';
      default:
        return 'Validated Quality Reference (no intensity score)';
    }
  }
  switch (type) {
    case 'Aroma':
      return 'عطر (Aroma)';
    case 'Flavor':
      return 'طعم (Flavor)';
    default:
      return 'مرجع کیفی تأییدشده (بدون نمرهٔ شدت)';
  }
}

export function getReferenceTypeLabelFa(type: string): string {
  return getReferenceTypeLabel(type, 'fa');
}

/**
 * Integrity validator used by unit tests and editorial JSON verification.
 */
export function validateWheelDataset(dataset: FlavorWheelDataset): string[] {
  const errors: string[] = [];
  const map = new Map<string, WheelDescriptor>();

  for (const d of dataset.descriptors) {
    if (map.has(d.id)) {
      errors.push(`Duplicate descriptor id: ${d.id}`);
    }
    map.set(d.id, d);
  }

  for (const d of dataset.descriptors) {
    if (d.parentId !== null) {
      const parent = map.get(d.parentId);
      if (!parent) {
        errors.push(`Missing parent ${d.parentId} for ${d.id}`);
      } else if (!parent.childrenIds.includes(d.id)) {
        errors.push(`Parent ${parent.id} missing child ${d.id}`);
      }
    }

    for (const childId of d.childrenIds) {
      const child = map.get(childId);
      if (!child) {
        errors.push(`Missing child ${childId} for ${d.id}`);
      } else if (child.parentId !== d.id) {
        errors.push(`Child ${child.id} parentId mismatch for ${d.id}`);
      }
    }

    if (d.matchStatus === 'category_only' || d.matchStatus === 'needs_review') {
      if (d.page !== null) {
        errors.push(`Hallucinated page on ${d.matchStatus} node: ${d.id}`);
      }
      if (d.definitionFa !== null || d.definitionEn !== null) {
        errors.push(`Hallucinated definition on ${d.matchStatus} node: ${d.id}`);
      }
      if (d.references.length > 0) {
        errors.push(`Hallucinated references on ${d.matchStatus} node: ${d.id}`);
      }
    } else {
      if (d.page === null || d.page < 14 || d.page > 53) {
        errors.push(`Invalid WCR page ${String(d.page)} for ${d.id}`);
      }
      if (!d.definitionFa || !d.definitionEn) {
        errors.push(`Missing definition for matched node ${d.id}`);
      }
      if (d.references.length === 0) {
        errors.push(`Missing references for matched node ${d.id}`);
      }
    }

    if (d.cvaExamples) {
      if (!d.cvaExamples.mainCategoryEn || !d.cvaExamples.cataLabelFa) {
        errors.push(`Incomplete CVA category metadata on ${d.id}`);
      }
      if (d.cvaExamples.examples.length === 0) {
        errors.push(`Empty cvaExamples array on ${d.id}`);
      }
      for (const ex of d.cvaExamples.examples) {
        if (!ex.nameEn || !ex.nameFa || !ex.preparationFa || !ex.preparationEn) {
          errors.push(`Incomplete CVA example entry on ${d.id}`);
        }
      }
    }

    if (d.statusNoteFa && !d.statusNoteEn) {
      errors.push(`Missing statusNoteEn on ${d.id}`);
    }
    if (d.reviewNoteFa && !d.reviewNoteEn) {
      errors.push(`Missing reviewNoteEn on ${d.id}`);
    }
    if (d.crossRefNoteFa && !d.crossRefNoteEn) {
      errors.push(`Missing crossRefNoteEn on ${d.id}`);
    }
    for (const ref of d.references) {
      if (ref.intensityNoteFa && !ref.intensityNoteEn) {
        errors.push(`Missing intensityNoteEn on ${d.id}`);
      }
    }
    for (const cand of d.candidateWcrEntries ?? []) {
      if (cand.reasonFa && !cand.reasonEn) {
        errors.push(`Missing candidate reasonEn on ${d.id}`);
      }
    }
  }

  return errors;
}
