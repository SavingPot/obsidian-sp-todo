import { MarkdownView, normalizePath, Notice, Plugin, TFile, editorInfoField, moment } from "obsidian";
import { CaptureContext, CaptureData, DEFAULT_SETTINGS, SpTodoSettings } from "./types";
import { SpTodoSettingTab } from "./settings";
import { formatCaptureLine, formatCaptureWithPrefix, parseCaptureLine } from "./format";
import { appendTodoLine, resolveCategoryPath } from "./vaultInsert";
import { deleteLine, replaceLine } from "./editController";
import { CaptureModal } from "./captureModal";
import { TodoEntry, TodoPickerModal } from "./todoPicker";
import { createSpTodoActionExtension } from "./editorAction";
import { detectLang, getStrings, SpTodoStrings } from "./i18n";

export default class SpTodoPlugin extends Plugin {
	settings: SpTodoSettings = DEFAULT_SETTINGS;
	strings: SpTodoStrings = getStrings("en");

	async onload(): Promise<void> {
		await this.loadSettings();
		this.strings = getStrings(detectLang(moment.locale() || "en"));

		this.addSettingTab(new SpTodoSettingTab(this.app, this));

		this.addRibbonIcon("list-plus", this.strings.ribbonCapture, () => this.openCapture());

		this.addCommand({
			id: "capture-todo",
			name: this.strings.cmdCapture,
			callback: () => this.openCapture(),
		});

		this.addCommand({
			id: "edit-todo-picker",
			name: this.strings.cmdEditPicker,
			callback: () => this.openPicker(),
		});

		this.addCommand({
			id: "edit-current-todo",
			name: this.strings.cmdEditCurrent,
			editorCallback: (editor) => this.openEditForLine(editor.getCursor().line),
		});

		this.registerEditorExtension(
			createSpTodoActionExtension(
				(lineNumber) => this.openEditForLine(lineNumber),
				(view) => {
					const info = view.state.field(editorInfoField, false);
					const path = info?.file?.path;
					return !!path && this.isInCategoryFolder(path);
				}
			)
		);
	}

	openCapture(): void {
		new CaptureModal(this.app, this).open();
	}

	openPicker(): void {
		new TodoPickerModal(this.app, this, (entry) => {
			const context: CaptureContext = {
				filePath: entry.file.path,
				lineNumber: entry.lineNumber,
				originalLine: entry.originalLine,
				prefix: entry.parsed.prefix,
				checked: entry.parsed.checked,
			};
			new CaptureModal(this.app, this, { context, parsed: entry.parsed, category: entry.category }).open();
		}).open();
	}

	openEditForLine(lineNumber: number): void {
		const view = this.app.workspace.getActiveViewOfType(MarkdownView);
		const file = view?.file;
		if (!view || !file) return;
		const line = view.editor.getLine(lineNumber);
		const parsed = parseCaptureLine(line);
		if (!parsed) return;
		const category =
			this.categoryNameForPath(file.path) ??
			this.settings.defaultCategory ??
			this.settings.categories[0]?.name ??
			"";
		const context: CaptureContext = {
			filePath: file.path,
			lineNumber,
			originalLine: line,
			prefix: parsed.prefix,
			checked: parsed.checked,
		};
		new CaptureModal(this.app, this, { context, parsed, category }).open();
	}

	/** Every todo across the configured category files. */
	async collectTodos(): Promise<TodoEntry[]> {
		const entries: TodoEntry[] = [];
		for (const category of this.settings.categories) {
			if (!category.name) continue;
			const path = this.resolveTargetPath(category.name);
			const file = this.app.vault.getAbstractFileByPath(path);
			if (!(file instanceof TFile)) continue;
			const content = await this.app.vault.read(file);
			const lines = content.split(/\r?\n/);
			lines.forEach((line, index) => {
				const parsed = parseCaptureLine(line);
				if (parsed) {
					entries.push({ file, category: category.name, lineNumber: index, originalLine: line, parsed });
				}
			});
		}
		return entries;
	}

	async loadSettings(): Promise<void> {
		const stored = (await this.loadData()) as Partial<SpTodoSettings> | null;
		this.settings = Object.assign({}, DEFAULT_SETTINGS, stored ?? {});
		if (!Array.isArray(this.settings.categories)) this.settings.categories = [];
		if (!Array.isArray(this.settings.reminderPresets)) {
			this.settings.reminderPresets = DEFAULT_SETTINGS.reminderPresets;
		}
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
	}

	/** Appends a new captured todo and returns true on success. */
	async saveCapture(data: CaptureData): Promise<boolean> {
		try {
			const path = this.resolveTargetPath(data.category);
			const line = formatCaptureLine(data);
			const file = await appendTodoLine(this.app, path, line);
			new Notice(this.strings.noticeSaved(file.basename));
			if (this.settings.openAfterCapture) {
				await this.revealFile(file);
			}
			return true;
		} catch (error) {
			this.notifyError(error);
			return false;
		}
	}

	/** Rewrites (or moves) the todo referenced by `context`. */
	async updateCapture(context: CaptureContext, data: CaptureData, checked: boolean): Promise<boolean> {
		try {
			const newLine = formatCaptureWithPrefix(context.prefix, checked, data);
			const targetPath = this.resolveTargetPath(data.category);
			if (normalizePath(targetPath) === normalizePath(context.filePath)) {
				const file = this.app.vault.getAbstractFileByPath(context.filePath);
				if (!(file instanceof TFile)) throw new Error("file missing");
				const content = await this.app.vault.read(file);
				const next = replaceLine(
					content,
					{ lineNumber: context.lineNumber, originalLine: context.originalLine },
					newLine
				);
				if (next === null) {
					new Notice(this.strings.noticeLineChanged);
					return false;
				}
				await this.app.vault.modify(file, next);
			} else {
				const removed = await this.removeLineByRef(context);
				if (!removed) {
					new Notice(this.strings.noticeLineChanged);
					return false;
				}
				await appendTodoLine(this.app, targetPath, newLine);
			}
			new Notice(this.strings.noticeUpdated);
			return true;
		} catch (error) {
			this.notifyError(error);
			return false;
		}
	}

	async deleteCapture(context: CaptureContext): Promise<boolean> {
		const removed = await this.removeLineByRef(context);
		new Notice(removed ? this.strings.noticeDeleted : this.strings.noticeLineChanged);
		return removed;
	}

	async removeLineByRef(context: CaptureContext): Promise<boolean> {
		const file = this.app.vault.getAbstractFileByPath(context.filePath);
		if (!(file instanceof TFile)) return false;
		const content = await this.app.vault.read(file);
		const next = deleteLine(content, { lineNumber: context.lineNumber, originalLine: context.originalLine });
		if (next === null) return false;
		await this.app.vault.modify(file, next);
		return true;
	}

	private resolveTargetPath(categoryName: string): string {
		const category = this.settings.categories.find((item) => item.name === categoryName);
		const fileName = category ? category.file || category.name : categoryName;
		return resolveCategoryPath(this.settings.folder, fileName);
	}

	private categoryNameForPath(path: string): string | null {
		for (const category of this.settings.categories) {
			const categoryPath = resolveCategoryPath(this.settings.folder, category.file || category.name);
			if (normalizePath(categoryPath) === normalizePath(path)) return category.name;
		}
		return null;
	}

	private isInCategoryFolder(path: string): boolean {
		const folder = (this.settings.folder || "").replace(/^\/+|\/+$/g, "");
		if (!folder) return false;
		const normalized = normalizePath(path);
		return normalized === folder || normalized.startsWith(folder + "/");
	}

	private async revealFile(file: TFile): Promise<void> {
		const leaf = this.app.workspace.getLeaf(false);
		await leaf.openFile(file);
		const view = this.app.workspace.getActiveViewOfType(MarkdownView);
		if (view) {
			const editor = view.editor;
			const lastLine = editor.lineCount() - 1;
			editor.setCursor({ line: lastLine, ch: editor.getLine(lastLine).length });
			editor.scrollIntoView({ from: { line: lastLine, ch: 0 }, to: { line: lastLine, ch: 0 } }, true);
		}
	}

	private notifyError(error: unknown): void {
		const message = error instanceof Error ? error.message : String(error);
		new Notice(`SP Todo: ${message}`);
	}
}
