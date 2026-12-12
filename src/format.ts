import { CaptureData } from "./types";

/** Tasks-plugin priority emojis, lowest → highest. */
export const PRIORITY_EMOJIS = ["⏬", "🔽", "🔼", "⏫", "🔺"] as const;

/**
 * Renders a captured todo as a single Tasks-style markdown line.
 *
 *   - [ ] Title ⏳ 2026-12-13 [09:00-10:30] 📅 2026-12-15 ⏰ 2026-12-13 08:30 ⏫ #tag 🔁 every week
 *
 * Dates use the Tasks semantics (⏳ scheduled / 📅 due). The time block and
 * the ⏰ reminder are extra tokens understood by other tools (DidaSync,
 * Reminder); plain Tasks ignores them.
 */
export function formatCaptureLine(data: CaptureData): string {
	const title = data.title.trim();
	const parts: string[] = ["- [ ] " + title];

	if (data.scheduledDate) {
		let token = "⏳ " + data.scheduledDate;
		if (data.scheduledStart && data.scheduledEnd) {
			token += ` [${data.scheduledStart}-${data.scheduledEnd}]`;
		} else if (data.scheduledStart) {
			token += ` ${data.scheduledStart}`;
		}
		parts.push(token);
	}
	if (data.dueDate) parts.push("📅 " + data.dueDate);
	if (data.reminder) parts.push("⏰ " + data.reminder);
	if (data.priority) parts.push(data.priority);
	for (const raw of data.tags) {
		const tag = raw.trim().replace(/^#+/, "");
		if (tag) parts.push("#" + tag);
	}
	if (data.repeat) parts.push("🔁 " + data.repeat);

	return parts.join(" ").replace(/[ \t]+/g, " ").trimEnd();
}

/** Normalizes a tag input string into a list of bare tag names. */
export function parseTags(input: string): string[] {
	return input
		.split(/[\s,，]+/)
		.map((tag) => tag.trim().replace(/^#+/, ""))
		.filter((tag) => tag.length > 0);
}
