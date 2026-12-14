// HatBodol — legal document content types and effective dates.
// Split out of LegalDocument.tsx; pure data.

export type Block = string | string[];

export interface LegalSection {
  id: string;
  bnHeading: string;
  enHeading: string;
  bn: Block[];
  en: Block[];
}

export interface LegalDoc {
  bnTitle: string;
  enTitle: string;
  bnIntro: string;
  enIntro: string;
  bnSummary: string[];
  enSummary: string[];
  sections: LegalSection[];
}

export const EFFECTIVE_BN = "কার্যকর: ১৩ ডিসেম্বর ২০২৬";
export const EFFECTIVE_EN = "Effective: 13 December 2026";
