import {
  closureSelector,
  Form,
  Section,
  SelectRow,
  ToggleRow,
  type FormSectionElement,
} from "@paperback/types";

import { LANGUAGES } from "./models";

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
