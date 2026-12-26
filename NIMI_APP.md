# Swashbuckler Diary

Swashbuckler Diary is a warm, privacy-first local life journal for Nimi Desktop and Hosted Web. Write private daily reflections in Markdown, record mood, weather, location, and tags, browse your writing cadence through an interactive Calendar and Mood Heatmap, revisit memories with On This Day flashbacks, export or import portable local JSON and Markdown backups, and reflect with the **AI Reflection Companion**.

## First steps

1. Open Swashbuckler Diary to start right away in **Guest Preview** with no sign-in wall. Eight pre-seeded diary entries across moods, weather, tags, recent days, and past years let you explore the timeline, writing streaks, heatmap, and On This Day flashbacks immediately.
2. Click **Write Entry** to open the distraction-free Markdown composer. Choose a mood, weather, optional location note, and tags, toggle live Markdown preview, and save directly to local browser storage.
3. Switch to **Calendar & Heatmap** to click any day on the month grid or 12-week activity and mood heatmap to inspect or create entries for that date, or open **On This Day** to revisit past memories from earlier years.
4. Click **AI Reflection** whenever you want gentle journaling prompts, a weekly mood and gratitude synthesis, or emotional pattern reflections grounded only in the diary entries you explicitly select.

## Models and configuration

Connect your Nimi PC and choose a local or cloud text model in Nimi Center. Review the excerpts before generating. Each request includes your focus question and up to 12 of the newest selected entries. Each excerpt includes the title, date, time, mood, weather, location, tags and up to 950 characters of the entry.

When a cloud model is selected, including an account default, the app shows the provider and model and asks for confirmation each time. Cancel to send nothing. Local requests never switch to the cloud automatically.

## Privacy and data handling

- **Local diary storage:** All diary entries, tags, profile signature, and display preferences are stored locally in browser `localStorage` on this device.
- **Explicit entry selection for AI reflection:** Inside the AI Reflection drawer, you choose exactly which entries or date range to include and can inspect the diary excerpts before generating.
- **Personal reflection only:** AI reflections are supportive journaling prompts and personal observations, not medical, psychological, or crisis counseling.
- **Portable local backups:** Open **Vault & Backup** at any time to export a full JSON backup or a readable Markdown archive, and import JSON backups (merge or replace) or Markdown files back into your diary.
- **Safe disconnect handling:** If your Nimi PC connection drops briefly, any active reflection stream stops cleanly while all local diary entries, composer edits, and drafts remain untouched.

## Known limitations

- **Device-local storage:** Entries live in browser `localStorage` per device and origin rather than automatic cloud sync; use **Vault & Backup** to export and move JSON or Markdown archives between devices.
- **Focused local-first web edition:** This Nimi edition focuses on lightweight local Markdown journaling, mood heatmaps, flashbacks, and local backups rather than upstream WebDAV sync, LAN transfer, or binary audio/video attachments.

## Help and source

- Adapted Nimi fork: https://github.com/nimiplatform/SwashbucklerDiary
- Upstream SwashbucklerDiary project (AGPL-3.0): https://github.com/Yu-Core/SwashbucklerDiary
- Issue tracker and support: [Nimi Issues](https://github.com/nimiplatform/nimi/issues)
