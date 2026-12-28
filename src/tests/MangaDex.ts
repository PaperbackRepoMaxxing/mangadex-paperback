import { type TestLogger } from "@paperback/types";
import { expect } from "chai";

import { MangaDex } from "../MangaDex/main.js";
import sourceInfo from "../MangaDex/pbconfig.js";
import { TestSuite, registerDefaultTests } from "./suite.js";

const ACTION = "391b0423-d847-456f-aff0-8b0cfc03066b";
const ROMANCE = "423e2eae-a7a2-4a8b-ac03-a8351462d71d";

export async function runTests(logger: TestLogger) {
  const suite = new TestSuite("MangaDex tests", logger);
  // Search shows titles without English chapters too, so a title known to have them is used
  registerDefaultTests(suite, MangaDex, sourceInfo, {
    searchResultsProviding: { getSearchResults: [{ title: "berserk" }, undefined, undefined] },
    mangaProviding: { getMangaDetails: ["801513ba-a712-498c-8f57-cae55b38cc92"] },
  });

  suite.test("getAdvancedSearchForm", async () => {
    const form = await MangaDex.getAdvancedSearchForm({
      title: "",
      metadata: { tags: { [ACTION]: "included" }, matchAnyTag: true },
    });

    expect(form.getSections()[0]?.items).to.have.lengthOf(4);
    expect(form.getSearchQueryMetadata()).to.deep.equal({
      tags: { [ACTION]: "included" },
      matchAnyTag: true,
    });
  });

  suite.test("getSearchResults with tags", async () => {
    const { items } = await MangaDex.getSearchResults(
      { title: "", metadata: { tags: { [ACTION]: "included", [ROMANCE]: "excluded" } } },
      undefined,
      undefined,
    );
    expect(items).to.not.have.lengthOf(0);

    const { mangaInfo } = await MangaDex.getMangaDetails(items[0]!.mangaId);
    const tags = mangaInfo.tagGroups?.flatMap((group) => group.tags.map((tag) => tag.id));
    expect(tags).to.include(ACTION);
    expect(tags).to.not.include(ROMANCE);
  });

  await suite.run();
}
