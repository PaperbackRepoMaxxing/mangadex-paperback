import {
  DiscoverSectionType,
  type AdvancedSearchForm,
  type Chapter,
  type ChapterDetails,
  type DiscoverSection,
  type DiscoverSectionItem,
  type ExtensionImpl,
  type Form,
  type PagedResults,
  type SearchQuery,
  type SearchResultItem,
  type SortingOption,
  type SourceManga,
} from "@paperback/types";

import { getLanguages, getOnlyWithChapters, getShowAdult, SearchForm, SettingsForm } from "./forms";
import {
  ADULT_RATINGS,
  API,
  FEED_PAGE_SIZE,
  PAGE_SIZE,
  SAFE_RATINGS,
  SORTING_OPTIONS,
  UUID_REGEX,
  type PageMetadata,
  type ParsedChapter,
  type SearchMetadata,
} from "./models";
import { mainRateLimiter, makeRequest } from "./network";
import {
  parseChapterFeed,
  parseChapterPages,
  parseMangaDetails,
  parseTags,
  parseTitleList,
} from "./parsers";
import type pbconfig from "./pbconfig";

const ALL_RATINGS = [...SAFE_RATINGS, ...ADULT_RATINGS];

export class MangaDexExtension implements ExtensionImpl<typeof pbconfig> {
  async initialise(): Promise<void> {
    mainRateLimiter.registerInterceptor();
  }

  async getSettingsForm(): Promise<Form> {
    return new SettingsForm();
  }

  async getDiscoverSections(): Promise<DiscoverSection[]> {
    // The IDs of the title lists match the sort parameters of the API
    return [
      {
        id: "order[followedCount]=desc",
        title: "Popular",
        type: DiscoverSectionType.prominentCarousel,
      },
      {
        id: "order[latestUploadedChapter]=desc",
        title: "Latest Updates",
        type: DiscoverSectionType.simpleCarousel,
      },
      {
        id: "order[createdAt]=desc",
        title: "Recently Added",
        type: DiscoverSectionType.simpleCarousel,
      },
      {
        id: "order[rating]=desc",
        title: "Top Rated",
        type: DiscoverSectionType.simpleCarousel,
      },
    ];
  }

  async getDiscoverSectionItems(
    section: DiscoverSection,
    metadata: PageMetadata | undefined,
  ): Promise<PagedResults<DiscoverSectionItem>> {
    const offset = metadata?.offset ?? 0;
    // Latest updates are only useful for titles with chapters the user can read
    const onlyWithChapters =
      getOnlyWithChapters() || section.id === "order[latestUploadedChapter]=desc";
    const body = await makeRequest({
      url: this.mangaListUrl(`${section.id}&offset=${offset}`, onlyWithChapters),
      method: "GET",
    });
    const { items, nextOffset } = parseTitleList(body);

    return {
      items: items.map((item) =>
        section.type === DiscoverSectionType.prominentCarousel
          ? { ...item, type: "prominentCarouselItem" }
          : { ...item, type: "simpleCarouselItem" },
      ),
      metadata: nextOffset !== undefined ? { offset: nextOffset } : undefined,
    };
  }

  async getSortingOptions(): Promise<SortingOption[]> {
    return SORTING_OPTIONS;
  }

  async getAdvancedSearchForm(query: SearchQuery<SearchMetadata>): Promise<AdvancedSearchForm> {
    const body = await makeRequest({ url: `${API}/manga/tag`, method: "GET" });

    return new SearchForm(query.metadata, parseTags(body));
  }

  async getSearchResults(
    query: SearchQuery<SearchMetadata>,
    metadata: PageMetadata | undefined,
    sortingOption: SortingOption | undefined,
  ): Promise<PagedResults<SearchResultItem>> {
    const offset = metadata?.offset ?? 0;
    const title = query.title.trim();
    // A pasted MangaDex link or ID opens that exact title, whatever the filters are
    const uuid = title.match(UUID_REGEX)?.[0];

    let url: string;
    if (uuid) {
      url =
        `${API}/manga?ids[]=${uuid.toLowerCase()}&includes[]=cover_art` +
        ALL_RATINGS.map((rating) => `&contentRating[]=${rating}`).join("");
    } else {
      const sort =
        sortingOption?.id ??
        (title ? "order[relevance]=desc" : "order[latestUploadedChapter]=desc");
      const search = title ? `&title=${encodeURIComponent(title)}` : "";
      const tags = Object.entries(query.metadata?.tags ?? {})
        .map(([id, state]) => `&${state}Tags[]=${id}`)
        .join("");
      const tagsMode = `&includedTagsMode=${query.metadata?.matchAnyTag ? "OR" : "AND"}`;
      url = this.mangaListUrl(
        `${sort}&offset=${offset}${search}${tags}${tagsMode}`,
        getOnlyWithChapters(),
      );
    }

    const body = await makeRequest({ url, method: "GET" });
    const { items, nextOffset } = parseTitleList(body);

    return { items, metadata: nextOffset !== undefined ? { offset: nextOffset } : undefined };
  }

  async getMangaDetails(mangaId: string): Promise<SourceManga> {
    const body = await makeRequest({
      url: `${API}/manga/${mangaId}?includes[]=cover_art&includes[]=author&includes[]=artist`,
      method: "GET",
    });

    return { mangaId, mangaInfo: parseMangaDetails(body) };
  }

  async getChapters(sourceManga: SourceManga): Promise<Chapter[]> {
    const languages = getLanguages()
      .map((language) => `&translatedLanguage[]=${language}`)
      .join("");
    // Chapters inherit the rating of their title, so all of them are requested
    const ratings = ALL_RATINGS.map((rating) => `&contentRating[]=${rating}`).join("");

    const chapters: ParsedChapter[] = [];
    let offset: number | undefined = 0;
    while (offset !== undefined) {
      const body = await makeRequest({
        url:
          `${API}/manga/${sourceManga.mangaId}/feed?limit=${FEED_PAGE_SIZE}&offset=${offset}` +
          `&includes[]=scanlation_group&order[volume]=desc&order[chapter]=desc` +
          `&includeFuturePublishAt=0&includeEmptyPages=0${languages}${ratings}`,
        method: "GET",
      });
      const feed = parseChapterFeed(body);
      chapters.push(...feed.chapters);
      offset = feed.nextOffset;
    }

    return chapters.map((chapter) => ({ ...chapter, sourceManga }));
  }

  async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    const body = await makeRequest({
      url: `${API}/at-home/server/${chapter.chapterId}`,
      method: "GET",
    });

    return {
      id: chapter.chapterId,
      mangaId: chapter.sourceManga.mangaId,
      pages: parseChapterPages(body),
    };
  }

  // Title lists in discover and search share the same filters
  private mangaListUrl(params: string, onlyWithChapters: boolean): string {
    const ratings = getShowAdult() ? ALL_RATINGS : SAFE_RATINGS;
    const languages = onlyWithChapters
      ? "&hasAvailableChapters=true" +
        getLanguages()
          .map((language) => `&availableTranslatedLanguage[]=${language}`)
          .join("")
      : "";

    return (
      `${API}/manga?limit=${PAGE_SIZE}&includes[]=cover_art&${params}` +
      ratings.map((rating) => `&contentRating[]=${rating}`).join("") +
      languages
    );
  }
}

export const MangaDex = new MangaDexExtension();
