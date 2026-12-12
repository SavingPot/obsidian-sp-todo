import { CaptureData } from "./types";

/** Tasks-plugin priority emojis. */
export const PRIORITY_EMOJIS = ["⏬", "🔽", "🔼", "⏫", "🔺"] as const;

const PRIORITY_CLASS = "[⏬🔽🔼⏫🔺]";
/** Matches a list-item checkbox line and captures prefix + state + body. */
export const TODO_LINE_RE = /^(\s*(?:>\s*)*[-*+]\s+)\[([ xX])\]\s*([\s\S]*)$/;

/**
 * Renders a captured todo body (everything after the checkbox): title, time
 * block, ⏳ scheduled, 📅 due, ⏰ reminder, priority, #tags, 🔁 repeat.
 */
export function formatCaptureBody(data: CaptureData): string {
	const parts: string[] = [data.title.trim()];

	if (data.scheduledDate) {
		let token = "⏳ " + data.scheduledDate;
		if (data.scheduledStart && data.scheduledEnd) {
			token += ` [${data.scheduledStart}-${data.scheduledEnd}]`;
		} else if (data.scheduledStart) {
			token += ` ${data.scheduledStart}`;
		}
		parts.push(token);
	}
	if (data.dueDate) {
		let token = "📅 " + data.dueDate;
		if (data.dueTime) token += " " + data.dueTime;
		parts.push(token);
	}
	if (data.reminder) parts.push("⏰ " + data.reminder);
	if (data.priority) parts.push(data.priority);
	for (const raw of data.tags) {
		const tag = raw.trim().replace(/^#+/, "");
		if (tag) parts.push("#" + tag);
	}
	if (data.repeat) parts.push("🔁 " + data.repeat);

	return parts.join(" ").replace(/[ \t]+/g, " ").trimEnd();
}

/** Renders a captured todo as a new checkbox line. */
export function formatCaptureLine(data: CaptureData): string {
	return "- [ ] " + formatCaptureBody(data);
}

/** Renders a body under an existing prefix (indent / marker / quote). */
export function formatCaptureWithPrefix(prefix: string, checked: boolean, data: CaptureData): string {
	return `${prefix}[${checked ? "x" : " "}] ${formatCaptureBody(data)}`;
}

export interface ParsedCapture {
	prefix: string;
	checked: boolean;
	title: string;
	scheduledDate: string | null;
	scheduledStart: string | null;
	scheduledEnd: string | null;
	dueDate: string | null;
	dueTime: string | null;
	reminder: string | null;
	priority: string;
	tags: string[];
	repeat: string | null;
}

/** Inverse of {@link formatCaptureBody}: reads fields back out of a todo line. */
export function parseCaptureLine(line: string): ParsedCapture | null {
	const match = TODO_LINE_RE.exec(line);
	if (!match) return null;
	const prefix = match[1];
	const checked = match[2].toLowerCase() === "x";
	let body = match[3] ?? "";

	let repeat: string | null = null;
	const repeatMatch = body.match(/🔁\s*(.*)$/);
	if (repeatMatch && repeatMatch.index !== undefined) {
		repeat = repeatMatch[1].trim() || null;
		body = body.slice(0, repeatMatch.index).trimEnd();
	}

	let reminder: string | null = null;
	const reminderMatch = body.match(/⏰\s*(\d{4}-\d{2}-\d{2})\s+(\d{1,2}:\d{2})/);
	if (reminderMatch) {
		reminder = `${reminderMatch[1]} ${reminderMatch[2]}`;
		body = body.replace(reminderMatch[0], " ");
	}

	let dueDate: string | null = null;
	let dueTime: string | null = null;
	const dueMatch = body.match(/📅\s*(\d{4}-\d{2}-\d{2})(?:\s+(\d{1,2}:\d{2}))?/);
	if (dueMatch) {
		dueDate = dueMatch[1];
		dueTime = dueMatch[2] ?? null;
		body = body.replace(dueMatch[0], " ");
	}

	let scheduledStart: string | null = null;
	let scheduledEnd: string | null = null;
	const timeMatch = body.match(/\[(\d{1,2}:\d{2})-(\d{1,2}:\d{2})\]/);
	if (timeMatch) {
		scheduledStart = timeMatch[1];
		scheduledEnd = timeMatch[2];
		body = body.replace(timeMatch[0], " ");
	}

	let scheduledDate: string | null = null;
	const schedMatch = body.match(/⏳\s*(\d{4}-\d{2}-\d{2})(?:\s+(\d{1,2}:\d{2}))?/);
	if (schedMatch) {
		scheduledDate = schedMatch[1];
		if (schedMatch[2] && !scheduledStart) scheduledStart = schedMatch[2];
		body = body.replace(schedMatch[0], " ");
	}

	let priority = "";
	const priorityMatch = body.match(new RegExp(PRIORITY_CLASS));
	if (priorityMatch) {
		priority = priorityMatch[0];
		body = body.replace(priorityMatch[0], " ");
	}

	const tags: string[] = [];
	body = body.replace(/#([^\s#]+)/g, (_match, tag: string) => {
		tags.push(tag);
		return " ";
	});

	const title = body.replace(/[ \t]+/g, " ").trim();

	return { prefix, checked, title, scheduledDate, scheduledStart, scheduledEnd, dueDate, dueTime, reminder, priority, tags, repeat };
}

/** Normalizes a tag input string into a list of bare tag names. */
export function parseTags(input: string): string[] {
	return input
		.split(/[\s,，]+/)
		.map((tag) => tag.trim().replace(/^#+/, ""))
		.filter((tag) => tag.length > 0);
}
