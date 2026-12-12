import { MarkdownView, Notice, Plugin, moment, TFile } from "obsidian";
import { CaptureData, DEFAULT_SETTINGS, SpTodoSettings } from "./types";
import { SpTodoSettingTab } from "./settings";
import { formatCaptureLine } from "./format";
import { appendTodoLine, resolveCategoryPath } from "./vaultInsert";
import { CaptureModal } from "./captureModal";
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
	}

	openCapture(): void {
		new CaptureModal(this.app, this).open();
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

	/** Writes a captured todo and returns true on success. */
	async saveCapture(data: CaptureData): Promise<boolean> {
		try {
			const category = this.settings.categories.find((item) => item.name === data.category);
			const fileName = category ? category.file : data.category;
			const path = resolveCategoryPath(this.settings.folder, fileName);
			const line = formatCaptureLine(data);
			const file = await appendTodoLine(this.app, path, line);
			new Notice(this.strings.noticeSaved(file.basename));
			if (this.settings.openAfterCapture) {
				await this.revealCapture(file);
			}
			return true;
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			new Notice(`SP Todo: ${message}`);
			return false;
		}
	}

	private async revealCapture(file: TFile): Promise<void> {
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
}
