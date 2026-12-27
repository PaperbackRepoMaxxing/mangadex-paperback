import type { Chapter, ContentRating, SortingOption, Tag } from "@paperback/types";

export const DOMAIN = "https://mangadex.org";
export const API = "https://api.mangadex.org";
export const COVERS = "https://uploads.mangadex.org/covers";

// Number of titles the app asks for per page
export const PAGE_SIZE = 30;

// The most chapters the feed endpoint returns per request
export const FEED_PAGE_SIZE = 500;

// MangaDex refuses list requests where offset + limit is larger than this
export const MAX_RESULTS = 10000;

// The website's own manga, chapter, and list IDs are UUIDs
export const UUID_REGEX = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

export const SAFE_RATINGS = ["safe", "suggestive"];
export const ADULT_RATINGS = ["erotica", "pornographic"];

// The IDs are the query parameters MangaDex expects
export const SORTING_OPTIONS: SortingOption[] = [
  { id: "order[relevance]=desc", label: "Best Match" },
  { id: "order[latestUploadedChapter]=desc", label: "Latest Upload" },
  { id: "order[followedCount]=desc", label: "Most Follows" },
  { id: "order[rating]=desc", label: "Highest Rating" },
  { id: "order[createdAt]=desc", label: "Recently Added" },
  { id: "order[year]=desc", label: "Newest" },
  { id: "order[title]=asc", label: "Title A-Z" },
];

// Languages MangaDex has a meaningful number of chapters in
export const LANGUAGES: Tag[] = [
  { id: "en", title: "English" },
  { id: "es-la", title: "Spanish (Latin America)" },
  { id: "es", title: "Spanish (Spain)" },
  { id: "pt-br", title: "Portuguese (Brazil)" },
  { id: "pt", title: "Portuguese (Portugal)" },
  { id: "fr", title: "French" },
  { id: "de", title: "German" },
  { id: "it", title: "Italian" },
  { id: "ru", title: "Russian" },
  { id: "uk", title: "Ukrainian" },
  { id: "pl", title: "Polish" },
  { id: "tr", title: "Turkish" },
  { id: "ar", title: "Arabic" },
  { id: "id", title: "Indonesian" },
  { id: "vi", title: "Vietnamese" },
  { id: "th", title: "Thai" },
  { id: "tl", title: "Filipino" },
  { id: "ms", title: "Malay" },
  { id: "ja", title: "Japanese" },
  { id: "ko", title: "Korean" },
  { id: "zh", title: "Chinese (Simplified)" },
  { id: "zh-hk", title: "Chinese (Traditional)" },
  { id: "hu", title: "Hungarian" },
  { id: "cs", title: "Czech" },
  { id: "ro", title: "Romanian" },
  { id: "nl", title: "Dutch" },
  { id: "fa", title: "Persian" },
  { id: "he", title: "Hebrew" },
  { id: "bg", title: "Bulgarian" },
  { id: "el", title: "Greek" },
  { id: "sv", title: "Swedish" },
  { id: "mn", title: "Mongolian" },
  { id: "bn", title: "Bengali" },
  { id: "hi", title: "Hindi" },
];

export type PageMetadata = {
  offset: number;
};

// Maps the IDs of the picked tags to whether titles must or must not have them
export type TagSelection = Record<string, "included" | "excluded">;

export type SearchMetadata = {
  tags?: TagSelection;
  matchAnyTag?: boolean;
};

type LocalizedString = Record<string, string | undefined>;

type ApiTag = {
  id: string;
  attributes: { name: LocalizedString; group: string };
};

type ApiRelationship = {
  id: string;
  type: string;
  attributes?: { fileName?: string; name?: string } | null;
};

export type ApiManga = {
  id: string;
  attributes: {
    title: LocalizedString;
    altTitles?: LocalizedString[] | null;
    description?: LocalizedString | null;
    status?: string | null;
    contentRating?: string | null;
    originalLanguage?: string | null;
    tags?: ApiTag[] | null;
  };
  relationships?: ApiRelationship[] | null;
};

export type ApiMangaList = {
  result: string;
  data?: ApiManga[] | null;
  offset?: number;
  limit?: number;
  total?: number;
};

export type ApiMangaDetails = {
  result: string;
  data?: ApiManga | null;
};

export type ApiTagList = {
  result: string;
  data?: ApiTag[] | null;
};

export type ApiChapter = {
  id: string;
  attributes: {
    volume?: string | null;
    chapter?: string | null;
    title?: string | null;
    translatedLanguage?: string | null;
    externalUrl?: string | null;
    isUnavailable?: boolean;
    pages?: number;
    publishAt?: string | null;
  };
  relationships?: ApiRelationship[] | null;
};

export type ApiChapterFeed = {
  result: string;
  data?: ApiChapter[] | null;
  offset?: number;
  limit?: number;
  total?: number;
};

export type ApiAtHome = {
  result: string;
  baseUrl?: string;
  chapter?: { hash: string; data: string[]; dataSaver: string[] };
};

export type ParsedTitleList = {
  items: { mangaId: string; title: string; imageUrl: string; contentRating: ContentRating }[];
  nextOffset: number | undefined;
};

export type ParsedChapter = Omit<Chapter, "sourceManga">;

export type ParsedChapterFeed = {
  chapters: ParsedChapter[];
  nextOffset: number | undefined;
};
