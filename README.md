# MangaDex Extension

Paperback 0.9 extension for [MangaDex](https://mangadex.org), built on the Inkdex template.

Unlike most MangaDex extensions, search and discover show every title MangaDex has by default:

- All content ratings, including erotica and pornographic (can be turned off in settings)
- Titles without chapters in your language (can be hidden in settings)
- Pasting a MangaDex link or ID in search opens that exact title

## Settings

- **Chapter Languages:** Which translations show up in chapter lists. English by default.
- **Show 18+ Titles:** Include erotica and pornographic titles in search and discover.
- **Hide Titles Without Chapters:** Only show titles with chapters in your languages.
- **Data Saver:** Load compressed images.

## Installation

Add this repository in Paperback with its GitHub Pages URL:
`https://<github-user-or-org>.github.io/<repository-name>/0.9/stable`

## Development

```sh
npm install
npm test -- MangaDex
npm run serve
```
