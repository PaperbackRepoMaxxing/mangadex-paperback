import {
  AdvancedSearchForm,
  closureSelector,
  Form,
  Section,
  SelectRow,
  ToggleRow,
  TriStateSelectRow,
  type FormSectionElement,
  type TagSection,
} from "@paperback/types";

import { LANGUAGES, type SearchMetadata, type TagSelection } from "./models";

export function getLanguages(): string[] {
  return (Application.getState("languages") as string[] | undefined) ?? ["en"];
}

export function setLanguages(value: string[]): void {
  Application.setState(value, "languages");
}

export function getShowAdult(): boolean {
  return (Application.getState("showAdult") as boolean | undefined) ?? true;
}

export function setShowAdult(value: boolean): void {
  Application.setState(value, "showAdult");
}

export function getOnlyWithChapters(): boolean {
  return (Application.getState("onlyWithChapters") as boolean | undefined) ?? false;
}

export function setOnlyWithChapters(value: boolean): void {
  Application.setState(value, "onlyWithChapters");
}

export function getDataSaver(): boolean {
  return (Application.getState("dataSaver") as boolean | undefined) ?? false;
}

export function setDataSaver(value: boolean): void {
  Application.setState(value, "dataSaver");
}

export class SettingsForm extends Form {
  override getSections(): FormSectionElement<unknown>[] {
    return [
      Section(
        {
          id: "content",
          footer:
            "By default every title on MangaDex shows up in search and discover, even ones " +
            "without chapters in your languages yet.",
        },
        [
          SelectRow("languages", {
            title: "Chapter Languages",
            value: getLanguages(),
            items: LANGUAGES,
            layout: "list",
            minItemCount: 1,
            maxItemCount: LANGUAGES.length,
            onValueChange: closureSelector(this, "languages", async (value) => {
              setLanguages(value);
              this.reloadForm();
            }),
          }),
          ToggleRow("showAdult", {
            title: "Show 18+ Titles",
            subtitle: "Erotica and pornographic titles",
            value: getShowAdult(),
            onValueChange: closureSelector(this, "showAdult", async (value) => {
              setShowAdult(value);
              this.reloadForm();
            }),
          }),
          ToggleRow("onlyWithChapters", {
            title: "Hide Titles Without Chapters",
            subtitle: "Only show titles with chapters in your languages",
            value: getOnlyWithChapters(),
            onValueChange: closureSelector(this, "onlyWithChapters", async (value) => {
              setOnlyWithChapters(value);
              this.reloadForm();
            }),
          }),
        ],
      ),
      Section("reader", [
        ToggleRow("dataSaver", {
          title: "Data Saver",
          subtitle: "Load compressed images",
          value: getDataSaver(),
          onValueChange: closureSelector(this, "dataSaver", async (value) => {
            setDataSaver(value);
            this.reloadForm();
          }),
        }),
      ]),
    ];
  }
}

export class SearchForm extends AdvancedSearchForm {
  private tags: TagSelection;
  private matchAnyTag: boolean;

  constructor(
    metadata: SearchMetadata | undefined,
    private tagSections: TagSection[],
  ) {
    super();
    this.tags = metadata?.tags ?? {};
    this.matchAnyTag = metadata?.matchAnyTag ?? false;
  }

  override getSections(): FormSectionElement<unknown>[] {
    return [
      Section(
        { id: "tags", footer: "Tags can be included or excluded." },
        this.tagSections.map((section) => {
          const ids = new Set(section.tags.map((tag) => tag.id));

          return TriStateSelectRow(section.id, {
            title: section.title,
            layout: "flow",
            value: Object.fromEntries(Object.entries(this.tags).filter(([id]) => ids.has(id))),
            items: section.tags,
            allowExclusion: true,
            allowEmptySelection: true,
            onValueChange: closureSelector(this, section.id, async (value) => {
              // Each row only knows its own tags, so the ones of the other rows are kept
              const otherTags = Object.entries(this.tags).filter(([id]) => !ids.has(id));
              this.tags = { ...Object.fromEntries(otherTags), ...value };
              this.reloadForm();
            }),
          });
        }),
      ),
      Section("matching", [
        ToggleRow("matchAnyTag", {
          title: "Match Any Included Tag",
          subtitle: "Otherwise titles need all of them",
          value: this.matchAnyTag,
          onValueChange: closureSelector(this, "matchAnyTag", async (value) => {
            this.matchAnyTag = value;
            this.reloadForm();
          }),
        }),
      ]),
    ];
  }

  override getSearchQueryMetadata(): SearchMetadata {
    return { tags: this.tags, matchAnyTag: this.matchAnyTag };
  }
}
