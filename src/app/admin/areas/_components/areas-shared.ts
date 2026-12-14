// HatBodol — admin Areas shared types/constants.

export interface AreaRow {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
  level: string;
  isEnabled: boolean;
  childrenCount: number;
  descendantsCount: number;
}

export interface Crumb {
  id: string;
  nameBn: string;
  nameEn: string;
  level: string;
}

export const LEVEL_LABEL: Record<string, [string, string]> = {
  DIVISION: ["বিভাগ", "Division"],
  DISTRICT: ["জেলা", "District"],
  UPAZILA: ["উপজেলা", "Upazila"],
  AREA: ["এলাকা", "Area"],
  SUB_AREA: ["সাব-এলাকা", "Sub-area"],
};

export const PER_PAGE = 20;
