import { App, Modal, TFile } from "obsidian";
import type SpTodoPlugin from "./main";
import { ParsedCapture } from "./format";

export interface TodoEntry {
	file: TFile;
	category: string;
	lineNumber: number;
	originalLine: string;
	parsed: ParsedCapture;
}

/** Searchable list of every todo across the category files. */
export class TodoPickerModal extends Modal {
	private readonly plugin: SpTodoPlugin;
	private readonly onPick: (entry: TodoEntry) => void;
	private query = "";
	private entries: TodoEntry[] = [];
	private listEl: HTMLElement | null = null;

	constructor(app: App, plugin: SpTodoPlugin, onPick: (entry: TodoEntry) => void) {
		super(app);
		this.plugin = plugin;
		this.onPick = onPick;
	}

	onOpen(): void {
		this.modalEl.addClass("sp-todo-modal");
		this.contentEl.addClass("sp-todo-picker");
		this.contentEl.createEl("h3", { text: this.plugin.strings.pickerTitle });

		const search = this.contentEl.createEl("input", { cls: "sp-todo-picker-search" });
		search.type = "search";
		search.placeholder = this.plugin.strings.pickerSearchPlaceholder;
		search.oninput = () => {
			this.query = search.value;
			this.renderList();
		};

		this.listEl = this.contentEl.createDiv({ cls: "sp-todo-picker-list" });
		this.listEl.createDiv({ cls: "sp-todo-muted", text: this.plugin.strings.pickerLoading });

		void this.load().then(() => search.focus());
	}

	onClose(): void {
		this.contentEl.empty();
	}

	private async load(): Promise<void> {
		this.entries = await this.plugin.collectTodos();
		this.renderList();
	}

	private renderList(): void {
		if (!this.listEl) return;
		this.listEl.empty();
		const query = this.query.trim().toLowerCase();
		const filtered = query
			? this.entries.filter((entry) => entry.parsed.title.toLowerCase().includes(query))
			: this.entries;
		if (filtered.length === 0) {
			this.listEl.createDiv({ cls: "sp-todo-muted", text: this.plugin.strings.pickerEmpty });
			return;
		}
		for (const entry of filtered) {
			const row = this.listEl.createDiv({ cls: "sp-todo-picker-row" });
			row.createSpan({
				cls: entry.parsed.checked ? "sp-todo-picker-check is-done" : "sp-todo-picker-check",
				text: entry.parsed.checked ? "✓" : "○",
			});
			row.createSpan({
				cls: entry.parsed.checked ? "sp-todo-picker-title is-done" : "sp-todo-picker-title",
				text: entry.parsed.title || this.plugin.strings.untitled,
			});
			const meta = this.metaText(entry.parsed);
			if (meta) row.createSpan({ cls: "sp-todo-picker-meta", text: meta });
			row.createSpan({ cls: "sp-todo-picker-cat", text: entry.category });
			row.onclick = () => {
				this.close();
				this.onPick(entry);
			};
		}
	}

	private metaText(parsed: ParsedCapture): string {
		const parts: string[] = [];
		if (parsed.scheduledDate) parts.push("⏳ " + parsed.scheduledDate);
		if (parsed.dueDate) parts.push("📅 " + parsed.dueDate);
		return parts.join("  ");
	}
}
