import { type TestLogger } from "@paperback/types";

import { MangaDex } from "../MangaDex/main.js";
import sourceInfo from "../MangaDex/pbconfig.js";
import { TestSuite, registerDefaultTests } from "./suite.js";

export async function runTests(logger: TestLogger) {
  const suite = new TestSuite("MangaDex tests", logger);
  // Search shows titles without English chapters too, so a title known to have them is used
  registerDefaultTests(suite, MangaDex, sourceInfo, {
    searchResultsProviding: { getSearchResults: [{ title: "berserk" }, undefined, undefined] },
    mangaProviding: { getMangaDetails: ["801513ba-a712-498c-8f57-cae55b38cc92"] },
  });

  await suite.run();
}
