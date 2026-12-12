# SP Todo

> [!warning] 已废弃，不再维护
> **Deprecated — abandoned, no longer maintained.** 本仓库仅作存档，不再更新，也不再处理 issue / PR。
> The code is kept here for reference only; there will be no further updates.

**Why it was abandoned**

- Obsidian **Tasks** has no concept of a time of day. Its parser peels
  signifiers off the **end** of the line, so a `[09:00-10:00]` block or an `⏰`
  reminder next to `⏳` / `📅` stops Tasks from recognizing any date at all.
- The only Tasks-compatible layout pushes the time block into the task
  description, where it renders as part of the title. The "one line, few taps,
  real time block" idea then stops paying for itself.
- The author's own workflow went back to **DidaSync + TickTick** for reminders
  and plain Markdown checkboxes for everything else. A third place to keep
  todos was one too many.

If you want the same job done today: use [Tasks](https://github.com/obsidian-tasks-group/obsidian-tasks)
for date-level todos, and [Reminder](https://github.com/uphy/obsidian-reminder)
for the pings.

A one-shot **capture dialog** for Obsidian. Type a title, tap a few chips, hit
Save — the todo is appended to a per-category file as a single Tasks-style line.

Built around the workflow: **capture fast, keep todos in Markdown, one file per
category.**

## What it does

- **Capture dialog** (command palette / ribbon): title, category, scheduled day,
  time block, due date, reminder, priority, tags, repeat.
- **2–3 taps** for the common case: type a title → tap `Today` → tap a reminder →
  Save.
- **One file per category.** Categories map to files inside a folder; the dialog
  shows them as chips. Missing files are created on save.
- **Full calendar picker** for scheduled / due dates (month grid, prev/next,
  Today).
- **Tasks semantics** in the output line: `⏳` scheduled, `📅` due, `⏫🔼🔽`
  priority, `🔁` recurrence, `#tags`, plus a `[HH:mm-HH:mm]` time block and an
  `⏰` reminder.
- Works on desktop and mobile; bilingual UI (English / 简体中文).

## Output format

```markdown
- [ ] 复习多项式除法 ⏳ 2026-12-13 [09:00-10:30] 📅 2026-12-15 ⏰ 2026-12-13 08:30 ⏫ #高数 🔁 every week
```

The `⏰` reminder is **only written to the line**; the plugin does not send
notifications. Point the Reminder plugin (or any tool that reads `⏰`) at it if
you want pings.

Note that Tasks itself does **not** read this line: `[09:00-10:30]` and
`⏰ …` are unknown text to it, and it only parses signifiers at the end of the
line. See the deprecation note at the top.

## Settings

- **Folder** — where the category files live (default `01日记/待办`).
- **Categories** — each category is one file: a display name (the chip) plus the
  note name (no extension).
- **Default category** — preselected when the dialog opens.
- **Reminder presets** — minutes-before values shown as chips (default `5, 30, 60`).
- **Open file after saving** — jump to the file when the todo is added.

## Install

Copy `main.js`, `manifest.json`, and `styles.css` into
`<vault>/.obsidian/plugins/sp-todo/`, then enable **SP Todo** in
*Settings → Community plugins* and reload Obsidian.

## Development

```bash
npm install
npm run dev      # watch build
npm run build    # production build → main.js
npm test         # unit tests (formatting)
```

## License

MIT. The capture-dialog / calendar UX is inspired by the author's own DidaSync
fork; no code is copied from third-party plugins.
