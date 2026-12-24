# Swashbuckler Diary

Swashbuckler Diary is a warm, privacy-first local life journal for Nimi Desktop and Hosted Web. Write private daily reflections in Markdown, record mood, weather, location, and tags, browse your writing cadence through an interactive Calendar and Mood Heatmap, revisit memories with On This Day flashbacks, export or import portable local JSON and Markdown backups, and reflect with a strictly on-device **Local Reflection Companion**.

## First steps

1. Open Swashbuckler Diary to start right away in **Guest Preview** with no sign-in wall. Eight pre-seeded diary entries across moods, weather, tags, recent days, and past years let you explore the timeline, writing streaks, heatmap, and On This Day flashbacks immediately.
2. Click **Write Entry** to open the distraction-free Markdown composer. Choose a mood, weather, optional location note, and tags, toggle live Markdown preview, and save directly to local browser storage.
3. Switch to **Calendar & Heatmap** to click any day on the month grid or 12-week activity and mood heatmap to inspect or create entries for that date, or open **On This Day** to revisit past memories from earlier years.
4. Click **Local Reflection** whenever you want gentle journaling prompts, a weekly mood and gratitude synthesis, or emotional pattern reflections grounded only in the diary entries you explicitly select.

## Models and configuration

AI routing is managed by Nimi Center on your Nimi PC. Swashbuckler Diary never asks for cloud API keys and never sends diary entries to an external journal server.

- **Local Reflection Companion (`reflector`, required for AI reflection, strictly on-device):** Declared with `local_only: true` (`allowed_routes: [local]`). Nimi Runtime enforces that every prompt containing your personal diary entries executes strictly on a local text model installed on your Nimi PC and is never transmitted to cloud LLM providers. If no local model is configured yet, Nimi Center opens with local model guidance when you trigger a reflection.

## Privacy and data handling

- **Private entries stay on your device:** All diary entries, tags, profile signature, and display preferences are stored locally in browser `localStorage` on this device. Swashbuckler Diary requires no remote server and makes zero third-party network calls.
- **Explicit entry selection for AI reflection:** Inside the Local Reflection drawer, you choose exactly which entries or date range to include and can inspect the exact prompt context before generating.
- **Personal reflection only:** AI reflections are supportive journaling prompts and personal observations, not medical, psychological, or crisis counseling.
- **Portable local backups:** Open **Vault & Backup** at any time to export a full JSON backup or a readable Markdown archive, and import JSON backups (merge or replace) or Markdown files back into your diary.
- **Safe disconnect handling:** If your Nimi PC connection drops briefly, any active local reflection stream stops cleanly while all local diary entries, composer edits, and drafts remain untouched.

## Known limitations

- **Local text model required for AI reflections:** Because the `reflector` slot enforces `local_only: true` to protect deeply personal journal entries, cloud-only models are blocked until a local text model is configured in Nimi Center.
- **Device-local storage:** Entries live in browser `localStorage` per device and origin rather than automatic cloud sync; use **Vault & Backup** to export and move JSON or Markdown archives between devices.
- **Focused local-first web edition:** This Nimi edition focuses on lightweight local Markdown journaling, mood heatmaps, flashbacks, and local backups rather than upstream WebDAV sync, LAN transfer, or binary audio/video attachments.

## Help and source

- Adapted Nimi fork: https://github.com/nimiplatform/SwashbucklerDiary
- Upstream SwashbucklerDiary project (AGPL-3.0): https://github.com/Yu-Core/SwashbucklerDiary
- Issue tracker and support: [Nimi Issues](https://github.com/nimiplatform/nimi/issues)
