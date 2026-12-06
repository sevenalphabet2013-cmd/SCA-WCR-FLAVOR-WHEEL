export type AppLanguage = 'fa' | 'en';

export type MatchStatus = 'exact' | 'mapped' | 'category_only' | 'needs_review';

export type ReferenceType = 'Aroma' | 'Flavor' | 'Validated Quality Reference';

export interface CalibrationReference {
  sample: string;
  sampleFa: string;
  type: ReferenceType;
  intensity: number | null;
  intensityNoteFa?: string;
  intensityNoteEn?: string;
  preparationFa: string;
  preparationEn: string;
  url?: string;
}

export type CvaExampleKind = 'supermarket' | 'sensory_kit';

export interface CvaOlfactoryExample {
  nameEn: string;
  nameFa: string;
  kind: CvaExampleKind;
  preparationFa: string;
  preparationEn?: string;
}

export interface CvaTrainingSection {
  mainCategoryEn: string;
  subCategoryEn: string | null;
  cataLabelFa: string;
  examples: CvaOlfactoryExample[];
}

export interface WheelDescriptor {
  id: string;
  enName: string;
  faName: string;
  ring: 1 | 2 | 3;
  parentId: string | null;
  childrenIds: string[];
  color: string;
  startAngle: number;
  endAngle: number;
  matchStatus: MatchStatus;
  wcrEntryName: string | null;
  wcrSection: string | null;
  page: number | null;
  crossRefNoteFa?: string;
  crossRefNoteEn?: string;
  definitionEn: string | null;
  definitionFa: string | null;
  statusNoteFa?: string;
  statusNoteEn?: string;
  reviewNoteFa?: string;
  reviewNoteEn?: string;
  candidateWcrEntries?: Array<{
    name: string;
    page: number;
    reasonFa: string;
    reasonEn?: string;
  }>;
  references: CalibrationReference[];
  cvaExamples?: CvaTrainingSection;
}

export interface FlavorWheelDataset {
  schemaVersion: string;
  sourceWheel: string;
  sourceLexicon: string;
  officialPdfPath: string;
  officialWcrWebUrl: string;
  officialCvaExamplesUrl?: string;
  wheelImage: {
    path: string;
    pathFa?: string;
    pathEn?: string;
    viewBoxSize: number;
    center: { x: number; y: number };
    rings: {
      1: { inner: number; outer: number };
      2: { inner: number; outer: number };
      3: { inner: number; outer: number; hitOuter: number };
    };
  };
  descriptors: WheelDescriptor[];
}
