import { ContentRating, type MangaInfo, type TagSection } from "@paperback/types";

import { getDataSaver } from "./forms";
import type {
  ApiAtHome,
  ApiChapterFeed,
  ApiManga,
  ApiMangaDetails,
  ApiMangaList,
  ApiTagList,
  ParsedChapterFeed,
  ParsedTitleList,
} from "./models";
import { COVERS, DOMAIN, MAX_RESULTS } from "./models";

// Discover sections and search results use the same list format
export function parseTitleList(body: string): ParsedTitleList {
  const json = JSON.parse(body) as ApiMangaList;
  if (json.result !== "ok" || !Array.isArray(json.data)) {
    throw new Error("No title list found in the response");
  }

  const items = json.data.map((manga) => {
    const title = Object.values(manga.attributes?.title ?? {})[0];
    if (!manga.id || !title) throw new Error("Title without an ID or name in the list");

    const cover = manga.relationships?.find((rel) => rel.type === "cover_art");
    const coverFile = cover?.attributes?.fileName;

    return {
      mangaId: manga.id,
      title: manga.attributes.title.en ?? title,
      imageUrl: coverFile ? `${COVERS}/${manga.id}/${coverFile}.512.jpg` : "",
      contentRating: parseContentRating(manga.attributes.contentRating),
    };
  });

  // MangaDex stops paging at MAX_RESULTS, however many titles match
  const limit = json.limit ?? items.length;
  const nextOffset = (json.offset ?? 0) + limit;
  const hasNextPage =
    items.length > 0 && nextOffset < (json.total ?? 0) && nextOffset + limit <= MAX_RESULTS;

  return { items, nextOffset: hasNextPage ? nextOffset : undefined };
}

export function parseMangaDetails(body: string): MangaInfo {
  const json = JSON.parse(body) as ApiMangaDetails;
  const manga = json.data;
  const titles = Object.values(manga?.attributes?.title ?? {});
  if (json.result !== "ok" || !manga || !titles[0]) {
    throw new Error("No title found on the details page");
  }

  const attributes = manga.attributes;
  const primaryTitle = attributes.title.en ?? titles[0];
  const altTitles = (attributes.altTitles ?? []).flatMap((alt) => Object.values(alt));
  const secondaryTitles = [...new Set([...titles, ...altTitles])].filter(
    (title): title is string => !!title && title !== primaryTitle,
  );

  const description = attributes.description ?? {};
  const cover = manga.relationships?.find((rel) => rel.type === "cover_art");
  const coverFile = cover?.attributes?.fileName;
  const names = (type: string) =>
    [
      ...new Set(
        (manga.relationships ?? [])
          .filter((rel) => rel.type === type)
          .map((rel) => rel.attributes?.name),
      ),
    ]
      .filter((name) => name)
      .join(", ");

  const tags = (attributes.tags ?? []).map((tag) => ({
    id: tag.id,
    title: tag.attributes.name.en ?? Object.values(tag.attributes.name)[0] ?? tag.id,
    group: tag.attributes.group,
  }));
  const status = attributes.status ?? "";

  return {
    primaryTitle,
    secondaryTitles,
    thumbnailUrl: coverFile ? `${COVERS}/${manga.id}/${coverFile}` : "",
    synopsis: (description.en ?? Object.values(description)[0] ?? "").trim(),
    contentRating: parseContentRating(attributes.contentRating),
    isWebtoon: tags.some((tag) => tag.title === "Long Strip"),
    author: names("author") || undefined,
    artist: names("artist") || undefined,
    status: status ? status.charAt(0).toUpperCase() + status.slice(1) : undefined,
    shareUrl: `${DOMAIN}/title/${manga.id}`,
    tagGroups: [
      {
        id: "genres",
        title: "Genres",
        tags: tags.filter((tag) => tag.group === "genre" || tag.group === "theme"),
      },
      { id: "format", title: "Format", tags: tags.filter((tag) => tag.group === "format") },
      { id: "content", title: "Content", tags: tags.filter((tag) => tag.group === "content") },
    ]
      .map((group) => ({ ...group, tags: group.tags.map(({ id, title }) => ({ id, title })) }))
      .filter((group) => group.tags.length > 0),
  };
}

export function parseTags(body: string): TagSection[] {
  const json = JSON.parse(body) as ApiTagList;
  if (json.result !== "ok" || !Array.isArray(json.data)) {
    throw new Error("No tag list found in the response");
  }

  const tags = json.data
    .map((tag) => {
      const title = tag.attributes?.name?.en ?? Object.values(tag.attributes?.name ?? {})[0];
      if (!tag.id || !title) throw new Error("Tag without an ID or name in the list");

      return { id: tag.id, title, group: tag.attributes.group };
    })
    .sort((a, b) => a.title.localeCompare(b.title));

  return [
    { id: "genre", title: "Genres" },
    { id: "theme", title: "Themes" },
    { id: "format", title: "Formats" },
    { id: "content", title: "Content Warnings" },
  ].map((section) => ({
    ...section,
    tags: tags.filter((tag) => tag.group === section.id).map(({ id, title }) => ({ id, title })),
  }));
}

export function parseChapterFeed(body: string): ParsedChapterFeed {
  const json = JSON.parse(body) as ApiChapterFeed;
  if (json.result !== "ok" || !Array.isArray(json.data)) {
    throw new Error("No chapter list found in the response");
  }

  const chapters = json.data
    // External chapters (such as official ones on MangaPlus) and chapters MangaDex removed
    // have no pages that can be read here
    .filter(
      (chapter) =>
        !chapter.attributes.externalUrl &&
        !chapter.attributes.isUnavailable &&
        chapter.attributes.pages !== 0,
    )
    .map((chapter) => {
      if (!chapter.id || !chapter.attributes.translatedLanguage) {
        throw new Error("Chapter without an ID or language in the list");
      }

      const groups = (chapter.relationships ?? [])
        .filter((rel) => rel.type === "scanlation_group")
        .map((rel) => rel.attributes?.name)
        .filter((name) => name)
        .join(", ");

      return {
        chapterId: chapter.id,
        // Oneshots have no chapter number
        chapNum: Number(chapter.attributes.chapter) || 0,
        // Without a volume, the app shows "Volume TBA"
        volume: Number(chapter.attributes.volume) || 0,
        title: chapter.attributes.title?.trim() || undefined,
        langCode: chapter.attributes.translatedLanguage,
        version: groups || undefined,
        publishDate: chapter.attributes.publishAt
          ? new Date(chapter.attributes.publishAt)
          : undefined,
      };
    });

  const limit = json.limit ?? json.data.length;
  const nextOffset = (json.offset ?? 0) + limit;
  const hasNextPage =
    json.data.length > 0 && nextOffset < (json.total ?? 0) && nextOffset + limit <= MAX_RESULTS;

  return { chapters, nextOffset: hasNextPage ? nextOffset : undefined };
}

export function parseChapterPages(body: string): string[] {
  const json = JSON.parse(body) as ApiAtHome;
  if (json.result !== "ok" || !json.baseUrl || !json.chapter?.hash) {
    throw new Error("No image server found for the chapter");
  }

  const dataSaver = getDataSaver();
  const files = dataSaver ? json.chapter.dataSaver : json.chapter.data;
  if (!files || files.length === 0) throw new Error("No pages found in the chapter");

  const folder = dataSaver ? "data-saver" : "data";
  return files.map((file) => `${json.baseUrl}/${folder}/${json.chapter!.hash}/${file}`);
}

function parseContentRating(rating: ApiManga["attributes"]["contentRating"]): ContentRating {
  switch (rating) {
    case "suggestive":
      return ContentRating.MATURE;
    case "erotica":
    case "pornographic":
      return ContentRating.ADULT;
    default:
      return ContentRating.EVERYONE;
  }
}
