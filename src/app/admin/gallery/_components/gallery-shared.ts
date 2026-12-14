// HatBodol — admin Gallery shared form state/helpers.

import type {
  AdminGalleryItem,
  GalleryType,
} from "@/lib/gallery";

export const PER_PAGE = 10;
export const EMPTY_DOC = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

export const inputCls =
  "w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent";
export const labelCls = "text-[13px] font-semibold text-muted";

export interface FormState {
  id: string | null;
  type: GalleryType;
  titleBn: string;
  titleEn: string;
  descriptionBn: unknown;
  descriptionEn: unknown;
  youtubeUrl: string;
  photoUrl: string;
  photoStorageKey: string | null;
  photoProviderId: string | null;
  photoSizeBytes: number | null;
  isPublished: boolean;
}

export function blankForm(): FormState {
  return {
    id: null,
    type: "VIDEO",
    titleBn: "",
    titleEn: "",
    descriptionBn: EMPTY_DOC,
    descriptionEn: EMPTY_DOC,
    youtubeUrl: "",
    photoUrl: "",
    photoStorageKey: null,
    photoProviderId: null,
    photoSizeBytes: null,
    isPublished: true,
  };
}

export function formFrom(item: AdminGalleryItem): FormState {
  return {
    id: item.id,
    type: item.type,
    titleBn: item.titleBn,
    titleEn: item.titleEn ?? "",
    descriptionBn: item.descriptionBn ?? EMPTY_DOC,
    descriptionEn: item.descriptionEn ?? EMPTY_DOC,
    youtubeUrl: item.youtubeUrl ?? "",
    photoUrl: item.photoUrl ?? "",
    photoStorageKey: item.photoStorageKey,
    photoProviderId: item.photoProviderId,
    photoSizeBytes: item.photoSizeBytes,
    isPublished: item.isPublished,
  };
}
