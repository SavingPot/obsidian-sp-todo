import { App, Modal, Notice } from "obsidian";
import type SpTodoPlugin from "./main";
import { CaptureContext, CaptureData } from "./types";
import { ParsedCapture, parseTags } from "./format";
import { addDays, nextMonday, shiftDateTime, toDateString, todayString } from "./dateUtils";
import { CalendarModal } from "./calendarModal";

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

/** The one-shot capture dialog, also reused to edit an existing todo. */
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
	private reminderPreset: number | null = null;
	private priority = "";
	private tagsValue = "";
	private repeat = "";
	private checked = false;

	private titleInput: HTMLInputElement | null = null;
	private categoryBody: HTMLElement | null = null;
	private scheduledBody: HTMLElement | null = null;
	private timeBody: HTMLElement | null = null;
	private dueBody: HTMLElement | null = null;
	private reminderBody: HTMLElement | null = null;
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
		this.scheduledBody = this.row(this.plugin.strings.fieldScheduled);
		this.timeBody = this.row(this.plugin.strings.fieldTime);
		this.dueBody = this.row(this.plugin.strings.fieldDue);
		this.reminderBody = this.row(this.plugin.strings.fieldReminder);
		this.priorityBody = this.row(this.plugin.strings.fieldPriority);
		this.renderTagsRow();
		this.renderRepeatRow();
		this.renderFooter();

		this.renderCategory();
		this.renderScheduled();
		this.renderTime();
		this.renderDue();
		this.renderReminder();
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

	private renderScheduled(): void {
		const s = this.plugin.strings;
		const today = new Date();
		const presets = [
			{ label: s.chipToday, date: toDateString(today) },
			{ label: s.chipTomorrow, date: toDateString(addDays(today, 1)) },
			{ label: s.chipDayAfter, date: toDateString(addDays(today, 2)) },
			{ label: s.chipNextMonday, date: toDateString(nextMonday(today)) },
		];
		const items: ChipItem[] = presets.map((preset) => ({
			label: preset.label,
			active: this.scheduledDate === preset.date,
			onClick: () => this.setScheduled(preset.date),
		}));
		items.push({ label: s.chipPickDate, active: false, onClick: () => this.openCalendar(this.scheduledDate, (date) => this.setScheduled(date)) });
		if (this.scheduledDate) {
			items.push({ label: s.chipClear, active: false, onClick: () => this.setScheduled(null) });
		}
		this.chips(this.scheduledBody, items);
		if (this.scheduledDate && this.scheduledBody) {
			this.scheduledBody.createDiv({ cls: "sp-todo-value", text: this.scheduledDate });
		}
	}

	private setScheduled(date: string | null): void {
		this.scheduledDate = date;
		this.refreshRelativeReminder();
		this.renderScheduled();
		this.renderTime();
		this.renderReminder();
	}

	private renderTime(): void {
		const s = this.plugin.strings;
		if (!this.timeBody) return;
		this.timeBody.empty();

		const allDayLabel = this.timeBody.createEl("label", { cls: "sp-todo-inline" });
		const allDayCheck = allDayLabel.createEl("input");
		allDayCheck.type = "checkbox";
		allDayCheck.checked = this.allDay;
		allDayLabel.createSpan({ text: s.timeAllDay });
		allDayCheck.onchange = () => {
			this.allDay = allDayCheck.checked;
			this.refreshRelativeReminder();
			this.renderTime();
			this.renderReminder();
		};

		if (!this.allDay) {
			const start = this.timeBody.createEl("input", { cls: "sp-todo-time" });
			start.type = "time";
			start.value = this.startTime;
			start.onchange = () => {
				this.startTime = start.value;
				this.refreshRelativeReminder();
				this.renderReminder();
			};
			this.timeBody.createSpan({ cls: "sp-todo-muted", text: "~" });
			const end = this.timeBody.createEl("input", { cls: "sp-todo-time" });
			end.type = "time";
			end.value = this.endTime;
			end.onchange = () => {
				this.endTime = end.value;
			};
		}
	}

	private renderDue(): void {
		const s = this.plugin.strings;
		this.chips(this.dueBody, [
			{ label: s.dueNone, active: this.dueDate === null, onClick: () => this.setDue(null) },
			{ label: s.duePick, active: false, onClick: () => this.openCalendar(this.dueDate, (date) => this.setDue(date)) },
		]);
		if (this.dueDate && this.dueBody) {
			this.dueBody.createDiv({ cls: "sp-todo-value", text: this.dueDate });
		}
	}

	private setDue(date: string | null): void {
		this.dueDate = date;
		this.renderDue();
	}

	private presetValue(minutes: number): string | null {
		const baseDate = this.scheduledDate ?? todayString();
		const baseTime = !this.allDay && this.startTime ? this.startTime : "09:00";
		return shiftDateTime(baseDate, baseTime, -minutes);
	}

	private refreshRelativeReminder(): void {
		if (this.reminderPreset !== null) {
			this.reminder = this.presetValue(this.reminderPreset);
		}
	}

	private renderReminder(): void {
		const s = this.plugin.strings;
		const items: ChipItem[] = [
			{ label: s.reminderNone, active: this.reminderPreset === null && this.reminder === null, onClick: () => this.setReminder(null) },
		];
		for (const minutes of this.plugin.settings.reminderPresets) {
			items.push({
				label: s.reminderBefore(minutes),
				active: this.reminderPreset === minutes,
				onClick: () => this.setReminder(minutes),
			});
		}
		this.chips(this.reminderBody, items);
		if (this.reminderBody) {
			if (this.reminder) {
				this.reminderBody.createDiv({ cls: "sp-todo-value", text: "⏰ " + this.reminder });
			}
			this.reminderBody.createDiv({ cls: "sp-todo-muted", text: s.reminderHint });
		}
	}

	private setReminder(minutes: number | null): void {
		if (minutes === null) {
			this.reminderPreset = null;
			this.reminder = null;
		} else {
			this.reminderPreset = minutes;
			this.reminder = this.presetValue(minutes);
		}
		this.renderReminder();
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

	private renderRepeatRow(): void {
		const s = this.plugin.strings;
		const body = this.row(s.fieldRepeat);
		const select = body.createEl("select", { cls: "dropdown" });
		const options: { value: string; label: string }[] = [
			{ value: "", label: s.repeatNone },
			{ value: "every day", label: s.repeatDaily },
			{ value: "every week", label: s.repeatWeekly },
			{ value: "every month", label: s.repeatMonthly },
			{ value: "every year", label: s.repeatYearly },
		];
		for (const option of options) {
			const el = select.createEl("option", { text: option.label });
			el.value = option.value;
		}
		select.value = this.repeat;
		select.onchange = () => {
			this.repeat = select.value;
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

	private openCalendar(initial: string | null, onPick: (date: string) => void): void {
		new CalendarModal(this.app, this.plugin.strings, initial, onPick).open();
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
