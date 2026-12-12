import { App, Modal, setIcon } from "obsidian";
import { SpTodoStrings } from "./i18n";
import { addDays, parseDateString, shiftDateTime, toDateString, todayString } from "./dateUtils";

export interface DateTimeValue {
	date: string | null;
	allDay: boolean;
	start: string | null;
	end: string | null;
	reminderOffset: number | null;
	reminder: string | null;
	repeat: string | null;
}

export interface DateTimePickerOptions {
	dateOnly?: boolean;
}

type PanelKey = "time" | "reminder" | "repeat";

const REMINDER_PRESETS = [0, 5, 15, 30, 60, 1440];

/**
 * A TickTick-style date/time picker: 日期 / 时间段 tabs, quick chips, a month
 * calendar (centered ‹ month › header + 展开), and 时间 / 提醒 / 重复 rows.
 * Also used in date-only mode.
 */
export class DateTimePickerModal extends Modal {
	private readonly strings: SpTodoStrings;
	private readonly dateOnly: boolean;
	private readonly onConfirm: (value: DateTimeValue) => void;

	private viewYear: number;
	private viewMonth: number;
	private date: string | null;
	private allDay: boolean;
	private start: string;
	private end: string;
	private reminderOffset: number | null;
	private reminderAbsolute: string | null;
	private repeat: string | null;
	private openPanel: PanelKey | null = null;

	constructor(
		app: App,
		strings: SpTodoStrings,
		initial: DateTimeValue,
		options: DateTimePickerOptions,
		onConfirm: (value: DateTimeValue) => void
	) {
		super(app);
		this.strings = strings;
		this.dateOnly = options.dateOnly === true;
		this.onConfirm = onConfirm;
		this.date = initial.date;
		this.allDay = this.dateOnly ? true : initial.allDay;
		this.start = initial.start ?? "";
		this.end = initial.end ?? "";
		this.reminderAbsolute = initial.reminder ?? null;
		this.reminderOffset = this.dateOnly ? null : initial.reminderOffset;
		this.repeat = initial.repeat ?? null;
		if (!this.dateOnly && this.reminderOffset === null && this.reminderAbsolute) {
			this.reminderOffset = this.deriveOffset();
		}
		const base = parseDateString(initial.date) ?? new Date();
		this.viewYear = base.getFullYear();
		this.viewMonth = base.getMonth();
	}

	onOpen(): void {
		this.modalEl.addClass("sp-todo-modal", "sp-todo-dtp-modal");
		this.contentEl.addClass("sp-todo-dtp");
		this.render();
	}

	onClose(): void {
		this.contentEl.empty();
	}

	private render(): void {
		const s = this.strings;
		const { contentEl } = this;
		contentEl.empty();

		const title = contentEl.createDiv({ cls: "sp-dtp-title" });
		const titleIcon = title.createSpan({ cls: "sp-dtp-title-icon" });
		setIcon(titleIcon, "calendar");
		title.createSpan({ text: s.pickerDateTitle });

		if (!this.dateOnly) {
			const tabs = contentEl.createDiv({ cls: "sp-dtp-tabs" });
			const dateTab = tabs.createEl("button", { cls: "sp-dtp-tab" + (this.allDay ? " is-active" : ""), text: s.tabDate });
			dateTab.onclick = () => {
				this.allDay = true;
				this.openPanel = null;
				this.render();
			};
			const blockTab = tabs.createEl("button", { cls: "sp-dtp-tab" + (!this.allDay ? " is-active" : ""), text: s.tabTimeBlock });
			blockTab.onclick = () => {
				this.allDay = false;
				if (!this.start) this.start = "09:00";
				if (!this.end) this.end = "10:00";
				this.openPanel = null;
				this.render();
			};
		}

		const quick = contentEl.createDiv({ cls: "sp-dtp-quick" });
		this.quickButton(quick, "sun", s.quickToday, () => this.setDate(todayString()));
		this.quickButton(quick, "sunrise", s.quickTomorrow, () => this.setDate(toDateString(addDays(new Date(), 1))));
		this.quickButton(quick, "calendar-plus", s.quickNextWeek, () => this.setDate(toDateString(addDays(new Date(), 7))));
		this.quickButton(quick, "moon", s.quickTonight, () => this.tonight());

		const bar = contentEl.createDiv({ cls: "sp-dtp-monthbar" });
		bar.createDiv({ cls: "sp-dtp-monthbar-side" });
		const center = bar.createDiv({ cls: "sp-dtp-monthcenter" });
		this.navButton(center, "chevron-left", s.calendarPrev, () => this.shiftMonth(-1));
		center.createDiv({ cls: "sp-dtp-month", text: s.monthLabel(this.viewYear, this.viewMonth + 1) });
		this.navButton(center, "chevron-right", s.calendarNext, () => this.shiftMonth(1));
		bar.createDiv({ cls: "sp-dtp-monthbar-side is-end" });

		const weekdays = contentEl.createDiv({ cls: "sp-dtp-weekdays" });
		for (const label of s.weekdays) {
			weekdays.createDiv({ cls: "sp-dtp-weekday", text: label });
		}

		const grid = contentEl.createDiv({ cls: "sp-dtp-grid" });
		this.renderGrid(grid, this.viewYear, this.viewMonth);

		if (!this.dateOnly) {
			const rows = contentEl.createDiv({ cls: "sp-dtp-rows" });
			this.renderRow(rows, "clock", s.fieldTime, this.timeSummary(), "time");
			if (this.openPanel === "time") this.renderTimePanel(rows);
			this.renderRow(rows, "bell", s.fieldReminder, this.reminderSummary(), "reminder");
			if (this.openPanel === "reminder") this.renderReminderPanel(rows);
			this.renderRow(rows, "repeat", s.fieldRepeat, this.repeatSummary(), "repeat");
			if (this.openPanel === "repeat") this.renderRepeatPanel(rows);
		}

		const footer = contentEl.createDiv({ cls: "sp-dtp-footer" });
		const clear = footer.createEl("button", { text: s.clear });
		clear.onclick = () => this.clearAll();
		const confirm = footer.createEl("button", { cls: "mod-cta", text: s.confirm });
		confirm.onclick = () => this.confirm();
	}

	private renderGrid(grid: HTMLElement, year: number, month: number): void {
		const first = new Date(year, month, 1);
		const offset = first.getDay(); // Sunday-first
		const startDate = addDays(first, -offset);
		const today = todayString();
		for (let i = 0; i < 42; i++) {
			const day = addDays(startDate, i);
			const dateStr = toDateString(day);
			const cell = grid.createEl("button", { cls: "sp-dtp-day", text: String(day.getDate()) });
			if (day.getMonth() !== month) cell.addClass("is-muted");
			if (dateStr === today) cell.addClass("is-today");
			if (dateStr === this.date) cell.addClass("is-selected");
			cell.onclick = () => this.setDate(dateStr);
		}
	}

	private renderRow(parent: HTMLElement, icon: string, label: string, value: string, key: PanelKey): void {
		const row = parent.createDiv({ cls: "sp-dtp-row" + (this.openPanel === key ? " is-open" : "") });
		const left = row.createDiv({ cls: "sp-dtp-row-left" });
		const iconEl = left.createSpan({ cls: "sp-dtp-row-icon" });
		setIcon(iconEl, icon);
		left.createSpan({ cls: "sp-dtp-row-label", text: label });
		row.createSpan({ cls: "sp-dtp-row-value", text: value });
		const chevron = row.createSpan({ cls: "sp-dtp-row-chevron" });
		setIcon(chevron, "chevron-right");
		row.onclick = () => {
			this.openPanel = this.openPanel === key ? null : key;
			this.render();
		};
	}

	private renderTimePanel(parent: HTMLElement): void {
		const s = this.strings;
		const panel = parent.createDiv({ cls: "sp-dtp-panel" });
		const allDayLabel = panel.createEl("label", { cls: "sp-dtp-inline" });
		const check = allDayLabel.createEl("input");
		check.type = "checkbox";
		check.checked = this.allDay;
		allDayLabel.createSpan({ text: s.timeAllDay });
		check.onchange = () => {
			this.allDay = check.checked;
			if (!this.allDay && !this.start) {
				this.start = "09:00";
				this.end = "10:00";
			}
			this.render();
		};
		if (!this.allDay) {
			const start = panel.createEl("input", { cls: "sp-dtp-time" });
			start.type = "time";
			start.value = this.start;
			start.onchange = () => {
				this.start = start.value;
				this.render();
			};
			panel.createSpan({ cls: "sp-dtp-muted", text: "~" });
			const end = panel.createEl("input", { cls: "sp-dtp-time" });
			end.type = "time";
			end.value = this.end;
			end.onchange = () => {
				this.end = end.value;
				this.render();
			};
		}
	}

	private renderReminderPanel(parent: HTMLElement): void {
		const s = this.strings;
		const panel = parent.createDiv({ cls: "sp-dtp-panel sp-dtp-chips" });
		const choices: { value: number | null; label: string }[] = [
			{ value: null, label: s.reminderNone },
			{ value: 0, label: s.reminderAtTime },
			...REMINDER_PRESETS.filter((minutes) => minutes !== 0).map((minutes) => ({
				value: minutes,
				label: s.reminderLabel(minutes),
			})),
		];
		for (const choice of choices) {
			const active =
				this.reminderOffset === choice.value && (this.reminderOffset !== null || !this.reminderAbsolute);
			const button = panel.createEl("button", { cls: "sp-dtp-chip" + (active ? " is-active" : ""), text: choice.label });
			button.onclick = () => {
				this.reminderOffset = choice.value;
				this.reminderAbsolute = null;
				this.render();
			};
		}
		if (this.reminderAbsolute && this.reminderOffset === null) {
			panel.createDiv({ cls: "sp-dtp-muted", text: "⏰ " + this.reminderAbsolute });
		}
	}

	private renderRepeatPanel(parent: HTMLElement): void {
		const s = this.strings;
		const panel = parent.createDiv({ cls: "sp-dtp-panel sp-dtp-chips" });
		const choices: { value: string | null; label: string }[] = [
			{ value: null, label: s.repeatNone },
			{ value: "every day", label: s.repeatDaily },
			{ value: "every week", label: s.repeatWeekly },
			{ value: "every month", label: s.repeatMonthly },
			{ value: "every year", label: s.repeatYearly },
		];
		for (const choice of choices) {
			const button = panel.createEl("button", {
				cls: "sp-dtp-chip" + (this.repeat === choice.value ? " is-active" : ""),
				text: choice.label,
			});
			button.onclick = () => {
				this.repeat = choice.value;
				this.render();
			};
		}
	}

	private quickButton(parent: HTMLElement, icon: string, label: string, onClick: () => void): void {
		const button = parent.createEl("button", { cls: "sp-dtp-quick-btn" });
		button.setAttribute("aria-label", label);
		button.title = label;
		setIcon(button, icon);
		button.onclick = () => onClick();
	}

	private navButton(parent: HTMLElement, icon: string, label: string, onClick: () => void): void {
		const button = parent.createEl("button", { cls: "sp-dtp-nav-btn" });
		button.setAttribute("aria-label", label);
		button.title = label;
		setIcon(button, icon);
		button.onclick = () => onClick();
	}

	private timeSummary(): string {
		if (this.allDay) return this.strings.timeAllDay;
		const start = this.start || "09:00";
		return this.end ? `${start}-${this.end}` : start;
	}

	private reminderSummary(): string {
		if (this.reminderOffset !== null) return this.strings.reminderLabel(this.reminderOffset);
		if (this.reminderAbsolute) return "⏰ " + this.reminderAbsolute;
		return this.strings.reminderNone;
	}

	private repeatSummary(): string {
		const s = this.strings;
		switch (this.repeat) {
			case "every day":
				return s.repeatDaily;
			case "every week":
				return s.repeatWeekly;
			case "every month":
				return s.repeatMonthly;
			case "every year":
				return s.repeatYearly;
			default:
				return s.repeatNone;
		}
	}

	private baseTime(): string {
		return !this.allDay && this.start ? this.start : "09:00";
	}

	private computeReminder(minutes: number): string | null {
		if (!this.date) return null;
		return shiftDateTime(this.date, this.baseTime(), -minutes);
	}

	private deriveOffset(): number | null {
		if (!this.reminderAbsolute) return null;
		for (const minutes of REMINDER_PRESETS) {
			if (this.computeReminder(minutes) === this.reminderAbsolute) return minutes;
		}
		return null;
	}

	private setDate(dateStr: string): void {
		this.date = dateStr;
		const parsed = parseDateString(dateStr);
		if (parsed) {
			this.viewYear = parsed.getFullYear();
			this.viewMonth = parsed.getMonth();
		}
		this.render();
	}

	private tonight(): void {
		this.date = todayString();
		const parsed = parseDateString(this.date);
		if (parsed) {
			this.viewYear = parsed.getFullYear();
			this.viewMonth = parsed.getMonth();
		}
		this.allDay = false;
		this.start = "20:00";
		this.end = "21:00";
		this.render();
	}

	private shiftMonth(delta: number): void {
		const next = new Date(this.viewYear, this.viewMonth + delta, 1);
		this.viewYear = next.getFullYear();
		this.viewMonth = next.getMonth();
		this.render();
	}

	private clearAll(): void {
		this.date = null;
		this.allDay = true;
		this.start = "";
		this.end = "";
		this.reminderOffset = null;
		this.reminderAbsolute = null;
		this.repeat = null;
		this.openPanel = null;
		this.render();
	}

	private confirm(): void {
		const reminder = this.reminderOffset !== null ? this.computeReminder(this.reminderOffset) : this.reminderAbsolute;
		this.onConfirm({
			date: this.date,
			allDay: this.allDay,
			start: this.allDay ? null : this.start || null,
			end: this.allDay ? null : this.end || null,
			reminderOffset: this.reminderOffset,
			reminder,
			repeat: this.repeat,
		});
		this.close();
	}
}
