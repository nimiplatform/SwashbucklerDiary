> **Independent Nimi adaptation** of [Yu-Core/SwashbucklerDiary](https://github.com/Yu-Core/SwashbucklerDiary)
>
> Nimi maintains this unofficial fork. No upstream endorsement is implied. [Report issues with this version to Nimi](https://github.com/nimiplatform/nimi/issues).
>
> Upstream maintainers are welcome to take over the integration. We honor requests to remove it even when the license allows continued use. [Adaptation policy](https://github.com/nimiplatform/nimi/blob/main/OPEN_SOURCE_ADAPTATIONS.md) · [ecosystem@nimi.ai](mailto:ecosystem@nimi.ai)

# Swashbuckler Diary (侠客日记) — Nimi Local-First Edition

> *"After the incident, brush off your clothes and hide deep in your name."*
> *「事了拂衣去，深藏身与名」*

A warm, minimalist, strictly privacy-first local life diary adapted from [Yu-Core/SwashbucklerDiary](https://github.com/Yu-Core/SwashbucklerDiary) (baseline commit `d1b4e7f`, AGPL-3.0) for **Nimi Desktop** (`managed-web`) and **Hosted Web** (`web`).

## Highlights

- **Local-First Private Diary Stream**: Chronological timeline with mood tags, weather tags, location notes, custom tags, pinning, optional Privacy Blur mode, full-text search, and multi-facet filtering.
- **Distraction-Free Markdown Composer**: Clean writing canvas with formatting toolbar, Write / Split / Preview modes, safe Markdown renderer, live word & CJK character counts, editable date/time, mood/weather/location/tag selectors.
- **Calendar & Mood Heatmap**: Interactive monthly calendar plus a 12-week toggleable **Activity / Mood Heatmap** — click any day to browse or write an entry for that date.
- **On This Day / History Flashback**: Automatically surfaces memories from past years on the current month & day, plus a date picker and random memory capsule.
- **JSON & Markdown Local Backup**: Export full JSON backups or formatted Markdown anthologies; import JSON (merge or replace) or `.md` files offline.
- **Strictly On-Device Local Reflection (`local_only: true`)**: On-demand Nimi AI Reflection Companion (`reflector` slot with `local_only: true` and `allowed_routes: [local]`) for gentle journaling prompts, weekly mood & gratitude synthesis, and emotional pattern reflections — diary entries never leave your PC for cloud LLMs.
- **Bilingual EN / 中文 UI** and **Warm Paper Light / Quiet Ink Night** themes (`surface_tone: auto`).

## Development

```bash
pnpm install
pnpm run sync
pnpm run test:app
pnpm run build
pnpm run build:web
pnpm run check
pnpm run pack
```

## License

Preserved under the upstream **GNU Affero General Public License v3.0 (AGPL-3.0)** — see [LICENSE](./LICENSE).
