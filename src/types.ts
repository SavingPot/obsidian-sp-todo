export interface SpTodoCategory {
	/** Display name shown as a chip in the capture dialog. */
	name: string;
	/** File name (without extension) inside the target folder. */
	file: string;
}

export interface SpTodoSettings {
	/** Folder that holds the per-category files. */
	folder: string;
	categories: SpTodoCategory[];
	defaultCategory: string;
	/** Reminder presets in minutes-before, shown as chips. */
	reminderPresets: number[];
	/** Open the category file after saving. */
	openAfterCapture: boolean;
}

export const DEFAULT_SETTINGS: SpTodoSettings = {
	folder: "01日记/待办",
	categories: [{ name: "收集箱", file: "收集箱" }],
	defaultCategory: "收集箱",
	reminderPresets: [5, 30, 60],
	openAfterCapture: false,
};

/**
 * Everything the dialog collects. Kept free of Obsidian types so the line
 * formatting stays unit-testable.
 */
export interface CaptureData {
	title: string;
	category: string;
	/** Scheduled day → ⏳. */
	scheduledDate: string | null;
	/** Time block start, "HH:mm". */
	scheduledStart: string | null;
	/** Time block end, "HH:mm". */
	scheduledEnd: string | null;
	/** Due day → 📅. */
	dueDate: string | null;
	/** Due time (HH:mm) → 📅 date time, when the task is 按点. */
	dueTime: string | null;
	/** Absolute reminder → ⏰, "YYYY-MM-DD HH:mm". */
	reminder: string | null;
	/** Tasks priority emoji, or "" for none. */
	priority: string;
	tags: string[];
	/** Recurrence as Tasks text, e.g. "every week", or null. */
	repeat: string | null;
}

/** Where an existing todo lives, captured when its edit dialog opens. */
export interface CaptureContext {
	filePath: string;
	lineNumber: number;
	originalLine: string;
	prefix: string;
	checked: boolean;
}
