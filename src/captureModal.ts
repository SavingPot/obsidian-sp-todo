import { App, Modal, Notice } from "obsidian";
import type SpTodoPlugin from "./main";
import { CaptureContext, CaptureData } from "./types";
import { ParsedCapture, parseTags } from "./format";
import { DateTimePickerModal } from "./dateTimePicker";

interface ChipItem {
	label: string;
	active: boolean;
	onClick: () => void;
}

interface PriorityChoice {
	value: string;
	label: string;
}

export interface CaptureEditContext {
	context: CaptureContext;
	parsed: ParsedCapture;
	category: string;
}

/** The capture dialog, also reused to edit an existing todo. */
export class CaptureModal extends Modal {
	private readonly plugin: SpTodoPlugin;
	private readonly edit: CaptureEditContext | null;

	private titleValue = "";
	private category = "";
	private scheduledDate: string | null = null;
	private allDay = true;
	private startTime = "";
	private endTime = "";
	private dueDate: string | null = null;
	private reminder: string | null = null;
	private reminderOffset: number | null = null;
	private priority = "";
	private tagsValue = "";
	private repeat = "";
	private checked = false;

	private titleInput: HTMLInputElement | null = null;
	private categoryBody: HTMLElement | null = null;
	private scheduleButton: HTMLButtonElement | null = null;
	private dueButton: HTMLButtonElement | null = null;
	private priorityBody: HTMLElement | null = null;
	private completeButton: HTMLButtonElement | null = null;

	constructor(app: App, plugin: SpTodoPlugin, edit: CaptureEditContext | null = null) {
		super(app);
		this.plugin = plugin;
		this.edit = edit;
		if (edit) {
			const parsed = edit.parsed;
			this.titleValue = parsed.title;
			this.category = edit.category;
			this.scheduledDate = parsed.scheduledDate;
			this.startTime = parsed.scheduledStart ?? "";
			this.endTime = parsed.scheduledEnd ?? "";
			this.allDay = !(parsed.scheduledStart || parsed.scheduledEnd);
			this.dueDate = parsed.dueDate;
			this.reminder = parsed.reminder;
			this.priority = parsed.priority;
			this.tagsValue = parsed.tags.join(" ");
			this.repeat = parsed.repeat ?? "";
			this.checked = parsed.checked;
		} else {
			this.category = plugin.settings.defaultCategory || plugin.settings.categories[0]?.name || "";
		}
	}

	onOpen(): void {
		this.modalEl.addClass("sp-todo-modal");
		this.contentEl.addClass("sp-todo-capture");
		this.contentEl.createEl("h3", { text: this.edit ? this.plugin.strings.editTitle : this.plugin.strings.modalTitle });

		this.renderTitleRow();
		this.categoryBody = this.row(this.plugin.strings.fieldCategory);
		this.renderScheduleRow();
		this.renderDueRow();
		this.priorityBody = this.row(this.plugin.strings.fieldPriority);
		this.renderTagsRow();
		this.renderFooter();

		this.renderCategory();
		this.renderPriority();

		window.setTimeout(() => {
			this.titleInput?.focus();
			this.titleInput?.select();
		}, 0);
	}

	onClose(): void {
		this.contentEl.empty();
	}

	private row(label: string): HTMLElement {
		const row = this.contentEl.createDiv({ cls: "sp-todo-row" });
		row.createDiv({ cls: "sp-todo-row-label", text: label });
		return row.createDiv({ cls: "sp-todo-row-body" });
	}

	private chips(body: HTMLElement | null, items: ChipItem[]): void {
		if (!body) return;
		body.empty();
		for (const item of items) {
			const button = body.createEl("button", { cls: "sp-todo-chip", text: item.label });
			if (item.active) button.addClass("is-active");
			button.onclick = (event) => {
				event.preventDefault();
				item.onClick();
			};
		}
	}

	private renderTitleRow(): void {
		const body = this.row(this.plugin.strings.fieldTitle);
		const input = body.createEl("input", { cls: "sp-todo-title-input" });
		input.type = "text";
		input.placeholder = this.plugin.strings.titlePlaceholder;
		input.value = this.titleValue;
		input.oninput = () => {
			this.titleValue = input.value;
		};
		this.titleInput = input;
	}

	private renderScheduleRow(): void {
		const body = this.row(this.plugin.strings.fieldScheduled);
		this.scheduleButton = body.createEl("button", { cls: "sp-todo-field-btn" });
		this.scheduleButton.setText(this.summarizeSchedule());
		this.scheduleButton.onclick = () => this.openDateTimePicker();
	}

	private renderDueRow(): void {
		const body = this.row(this.plugin.strings.fieldDue);
		this.dueButton = body.createEl("button", { cls: "sp-todo-field-btn" });
		this.dueButton.setText(this.summarizeDue());
		this.dueButton.onclick = () => this.openDuePicker();
	}

	private renderCategory(): void {
		const categories = this.plugin.settings.categories.filter((category) => category.name.length > 0);
		if (categories.length === 0) {
			if (this.categoryBody) {
				this.categoryBody.empty();
				this.categoryBody.createDiv({ cls: "sp-todo-muted", text: this.plugin.strings.noCategory });
			}
			return;
		}
		if (!categories.some((category) => category.name === this.category)) {
			this.category = categories[0].name;
		}
		this.chips(
			this.categoryBody,
			categories.map((category) => ({
				label: category.name,
				active: this.category === category.name,
				onClick: () => {
					this.category = category.name;
					this.renderCategory();
				},
			}))
		);
	}

	private renderPriority(): void {
		const s = this.plugin.strings;
		const choices: PriorityChoice[] = [
			{ value: "", label: s.priorityNone },
			{ value: "🔽", label: s.priorityLow },
			{ value: "🔼", label: s.priorityMedium },
			{ value: "⏫", label: s.priorityHigh },
		];
		this.chips(
			this.priorityBody,
			choices.map((choice) => ({
				label: choice.value ? `${choice.value} ${choice.label}` : choice.label,
				active: this.priority === choice.value,
				onClick: () => {
					this.priority = choice.value;
					this.renderPriority();
				},
			}))
		);
	}

	private renderTagsRow(): void {
		const body = this.row(this.plugin.strings.fieldTags);
		const input = body.createEl("input", { cls: "sp-todo-tags-input" });
		input.type = "text";
		input.placeholder = this.plugin.strings.tagsPlaceholder;
		input.value = this.tagsValue;
		input.oninput = () => {
			this.tagsValue = input.value;
		};
	}

	private renderFooter(): void {
		const s = this.plugin.strings;
		const footer = this.contentEl.createDiv({ cls: "sp-todo-footer" });
		const left = footer.createDiv({ cls: "sp-todo-footer-left" });
		const right = footer.createDiv({ cls: "sp-todo-footer-right" });

		if (this.edit) {
			this.completeButton = left.createEl("button", { text: this.checked ? s.markIncomplete : s.markComplete });
			this.completeButton.onclick = () => {
				this.checked = !this.checked;
				this.completeButton?.setText(this.checked ? s.markIncomplete : s.markComplete);
			};
			const del = left.createEl("button", { cls: "mod-warning", text: s.delete });
			del.onclick = () => void this.deleteExisting();
		}

		const cancel = right.createEl("button", { text: s.cancel });
		cancel.onclick = () => this.close();
		const save = right.createEl("button", { cls: "mod-cta", text: s.save });
		save.onclick = () => void this.save();
	}

	private repeatLabel(value: string): string {
		const s = this.plugin.strings;
		switch (value) {
			case "every day":
				return s.repeatDaily;
			case "every week":
				return s.repeatWeekly;
			case "every month":
				return s.repeatMonthly;
			case "every year":
				return s.repeatYearly;
			default:
				return value;
		}
	}

	private summarizeSchedule(): string {
		if (!this.scheduledDate) return this.plugin.strings.scheduleUnset;
		let text = this.scheduledDate;
		if (!this.allDay) {
			const start = this.startTime;
			const end = this.endTime;
			if (start && end) text += ` ${start}-${end}`;
			else if (start) text += ` ${start}`;
		}
		if (this.reminder) text += " · ⏰";
		if (this.repeat) text += " · " + this.repeatLabel(this.repeat);
		return text;
	}

	private summarizeDue(): string {
		return this.dueDate ?? this.plugin.strings.dueNone;
	}

	private openDateTimePicker(): void {
		new DateTimePickerModal(
			this.app,
			this.plugin.strings,
			{
				date: this.scheduledDate,
				allDay: this.allDay,
				start: this.startTime || null,
				end: this.endTime || null,
				reminderOffset: this.reminderOffset,
				reminder: this.reminder,
				repeat: this.repeat || null,
			},
			{},
			(value) => {
				this.scheduledDate = value.date;
				this.allDay = value.allDay;
				this.startTime = value.start ?? "";
				this.endTime = value.end ?? "";
				this.reminderOffset = value.reminderOffset;
				this.reminder = value.reminder;
				this.repeat = value.repeat ?? "";
				this.scheduleButton?.setText(this.summarizeSchedule());
			}
		).open();
	}

	private openDuePicker(): void {
		new DateTimePickerModal(
			this.app,
			this.plugin.strings,
			{ date: this.dueDate, allDay: true, start: null, end: null, reminderOffset: null, reminder: null, repeat: null },
			{ dateOnly: true },
			(value) => {
				this.dueDate = value.date;
				this.dueButton?.setText(this.summarizeDue());
			}
		).open();
	}

	private collect(): CaptureData {
		return {
			title: this.titleValue.trim(),
			category: this.category,
			scheduledDate: this.scheduledDate,
			scheduledStart: !this.allDay && this.startTime ? this.startTime : null,
			scheduledEnd: !this.allDay && this.endTime ? this.endTime : null,
			dueDate: this.dueDate,
			reminder: this.reminder,
			priority: this.priority,
			tags: parseTags(this.tagsValue),
			repeat: this.repeat || null,
		};
	}

	private async deleteExisting(): Promise<void> {
		if (!this.edit) return;
		const ok = await this.plugin.deleteCapture(this.edit.context);
		if (ok) this.close();
	}

	private async save(): Promise<void> {
		const data = this.collect();
		if (!data.title) {
			new Notice(this.plugin.strings.noticeEmptyTitle);
			return;
		}
		if (!data.category) {
			new Notice(this.plugin.strings.noticeNoCategory);
			return;
		}

		const ok = this.edit
			? await this.plugin.updateCapture(this.edit.context, data, this.checked)
			: await this.plugin.saveCapture(data);
		if (ok) this.close();
	}
}
