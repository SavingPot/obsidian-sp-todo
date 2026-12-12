import { App, Modal, Notice, setIcon } from "obsidian";
import { SpTodoStrings } from "./i18n";
import { addDays, pad2, parseDateString, shiftDateTime, toDateString, todayString } from "./dateUtils";

export interface DateTimeValue {
	date: string | null;
	allDay: boolean;
	start: string | null;
	end: string | null;
	dueDate: string | null;
	deadlineTime: string | null;
	reminderOffset: number | null;
	reminder: string | null;
	repeat: string | null;
}

export interface DateTimePickerOptions {
	dateOnly?: boolean;
}

type PanelKey = "reminder" | "repeat" | "due";
type TimeField = "start" | "end" | "deadline";

const REMINDER_PRESETS = [0, 5, 15, 30, 60, 1440];

/**
 * A TickTick-style picker: 按日 / 按点 tabs, quick chips, a month calendar, a
 * three-part time row (start / end / deadline), and 提醒 / 重复 / 死线 rows.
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
	private dueDate: string | null;
	private deadlineTime: string;
	private dueViewYear: number;
	private dueViewMonth: number;
	private reminderOffset: number | null;
	private reminderAbsolute: string | null;
	private repeat: string | null;

	private popup: FloatingPopup | null = null;
	private currentPanel: PanelKey | null = null;
	private openTimeField: TimeField | null = null;
	private pendingReminder: number | null = null;
	private timeInputs: Partial<Record<TimeField, HTMLInputElement>> = {};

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
		this.dueDate = initial.dueDate;
		this.deadlineTime = initial.deadlineTime ?? "";
		this.reminderAbsolute = initial.reminder ?? null;
		this.reminderOffset = this.dateOnly ? null : initial.reminderOffset;
		this.repeat = initial.repeat ?? null;
		if (!this.dateOnly && this.reminderOffset === null && this.reminderAbsolute) {
			this.reminderOffset = this.deriveOffset();
		}
		const base = parseDateString(initial.date) ?? new Date();
		this.viewYear = base.getFullYear();
		this.viewMonth = base.getMonth();
		const dueBase = parseDateString(initial.dueDate) ?? base;
		this.dueViewYear = dueBase.getFullYear();
		this.dueViewMonth = dueBase.getMonth();
	}

	onOpen(): void {
		this.modalEl.addClass("sp-todo-modal", "sp-todo-dtp-modal");
		this.contentEl.addClass("sp-todo-dtp");
		this.render();
	}

	onClose(): void {
		this.closePopup();
		this.contentEl.empty();
	}

	private render(): void {
		const s = this.strings;
		const { contentEl } = this;
		contentEl.empty();
		this.timeInputs = {};

		const title = contentEl.createDiv({ cls: "sp-dtp-title" });
		const titleIcon = title.createSpan({ cls: "sp-dtp-title-icon" });
		setIcon(titleIcon, "calendar");
		title.createSpan({ text: s.pickerDateTitle });

		if (!this.dateOnly) {
			const tabs = contentEl.createDiv({ cls: "sp-dtp-tabs" });
			const dateTab = tabs.createEl("button", { cls: "sp-dtp-tab" + (this.allDay ? " is-active" : ""), text: s.tabDate });
			dateTab.onclick = () => {
				this.allDay = true;
				this.closePopup();
				this.render();
			};
			const blockTab = tabs.createEl("button", { cls: "sp-dtp-tab" + (!this.allDay ? " is-active" : ""), text: s.tabTimeBlock });
			blockTab.onclick = () => {
				this.allDay = false;
				if (!this.start) this.start = "09:00";
				if (!this.end) this.end = "10:00";
				this.closePopup();
				this.render();
			};
		}

		const quick = contentEl.createDiv({ cls: "sp-dtp-quick" });
		this.quickButton(quick, "sun", s.quickToday, () => this.setDate(todayString()));
		this.quickButton(quick, "sunrise", s.quickTomorrow, () => this.setDate(toDateString(addDays(new Date(), 1))));
		this.quickButton(quick, "sunset", s.quickDayAfter, () => this.setDate(toDateString(addDays(new Date(), 2))));
		this.quickButton(quick, "calendar-plus", s.quickNextWeek, () => this.setDate(toDateString(addDays(new Date(), 7))));

		const bar = contentEl.createDiv({ cls: "sp-dtp-monthbar" });
		bar.createDiv({ cls: "sp-dtp-monthbar-side" });
		const center = bar.createDiv({ cls: "sp-dtp-monthcenter" });
		this.navButton(center, s.calendarPrev, () => this.shiftMonth(-1));
		center.createDiv({ cls: "sp-dtp-month", text: s.monthLabel(this.viewYear, this.viewMonth + 1) });
		this.navButton(center, s.calendarNext, () => this.shiftMonth(1));
		bar.createDiv({ cls: "sp-dtp-monthbar-side is-end" });

		const weekdays = contentEl.createDiv({ cls: "sp-dtp-weekdays" });
		for (const label of s.weekdays) {
			weekdays.createDiv({ cls: "sp-dtp-weekday", text: label });
		}

		const grid = contentEl.createDiv({ cls: "sp-dtp-grid" });
		this.renderGrid(grid, this.viewYear, this.viewMonth, this.date, (dateStr) => this.setDate(dateStr));

		if (!this.dateOnly) {
			const rows = contentEl.createDiv({ cls: "sp-dtp-rows" });
			this.renderTimeRow(rows);
			this.renderRow(rows, "bell", s.fieldReminder, this.reminderSummary(), "reminder");
			this.renderRow(rows, "repeat", s.fieldRepeat, this.repeatSummary(), "repeat");
			this.renderRow(rows, "calendar", s.fieldDue, this.dueSummary(), "due");
		}

		const footer = contentEl.createDiv({ cls: "sp-dtp-footer" });
		const clear = footer.createEl("button", { text: s.clear });
		clear.onclick = () => this.clearAll();
		const confirm = footer.createEl("button", { cls: "mod-cta", text: s.confirm });
		confirm.onclick = () => this.confirm();
	}

	private renderGrid(
		grid: HTMLElement,
		year: number,
		month: number,
		selected: string | null,
		onPick: (dateStr: string) => void
	): void {
		const first = new Date(year, month, 1);
		const offset = first.getDay(); // Sunday-first
		const startDate = addDays(first, -offset);
		const today = todayString();
		for (let i = 0; i < 42; i++) {
			const day = addDays(startDate, i);
			const dateStr = toDateString(day);
			const cell = grid.createEl("div", { cls: "sp-dtp-day", text: String(day.getDate()) });
			cell.setAttribute("role", "button");
			cell.tabIndex = 0;
			if (day.getMonth() !== month) cell.addClass("is-muted");
			if (dateStr === today) cell.addClass("is-today");
			if (dateStr === selected) cell.addClass("is-selected");
			cell.onclick = () => onPick(dateStr);
		}
	}

	private renderTimeRow(parent: HTMLElement): void {
		const s = this.strings;
		const row = parent.createDiv({ cls: "sp-dtp-row sp-dtp-timerow" });
		const icon = row.createSpan({ cls: "sp-dtp-row-icon" });
		setIcon(icon, "clock");

		if (this.allDay) {
			const allDay = row.createSpan({ cls: "sp-dtp-timerow-allday", text: s.timeAllDay });
			allDay.setAttribute("role", "button");
			allDay.onclick = () => {
				this.allDay = false;
				if (!this.start) this.start = "09:00";
				if (!this.end) this.end = "10:00";
				this.render();
			};
			return;
		}

		const makeInput = (field: TimeField, placeholder: string): void => {
			const input = row.createEl("input", { cls: "sp-dtp-timerow-input" });
			input.type = "text";
			input.placeholder = placeholder;
			input.value = this.fieldValue(field);
			input.onfocus = () => this.openTimeList(field, row);
			input.onclick = () => this.openTimeList(field, row);
			const commit = () => {
				if (!this.applyTimeField(field, input.value)) input.value = this.fieldValue(field);
			};
			input.onblur = commit;
			input.onkeydown = (event) => {
				if (event.key === "Enter") {
					event.preventDefault();
					commit();
					this.closePopup();
				}
			};
			this.timeInputs[field] = input;
		};

		makeInput("start", s.fieldStart);
		row.createSpan({ cls: "sp-dtp-muted", text: "~" });
		makeInput("end", s.fieldEnd);
		makeInput("deadline", s.fieldDue);
	}

	private fieldValue(field: TimeField): string {
		if (field === "start") return this.start;
		if (field === "end") return this.end;
		return this.deadlineTime;
	}

	private applyTimeField(field: TimeField, value: string): boolean {
		const normalized = this.normalizeTime(value);
		if (!normalized) return false;
		if (field === "start") {
			this.start = normalized;
			if (!this.end || this.end <= normalized) {
				this.end = this.plusHour(normalized);
				const endInput = this.timeInputs.end;
				if (endInput) endInput.value = this.end;
			}
		} else if (field === "end") {
			this.end = normalized;
		} else {
			this.deadlineTime = normalized;
		}
		const input = this.timeInputs[field];
		if (input) input.value = normalized;
		return true;
	}

	private normalizeTime(value: string): string | null {
		const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
		if (!match) return null;
		const hour = Math.min(23, Math.max(0, Number(match[1])));
		const minute = Math.min(59, Math.max(0, Number(match[2])));
		return `${pad2(hour)}:${pad2(minute)}`;
	}

	private plusHour(time: string): string {
		const match = /^(\d{1,2}):(\d{2})$/.exec(time);
		if (!match) return time;
		let total = Number(match[1]) * 60 + Number(match[2]) + 60;
		if (total >= 24 * 60) total = 24 * 60 - 1;
		return `${pad2(Math.floor(total / 60))}:${pad2(total % 60)}`;
	}

	private timeOptions(): string[] {
		const options: string[] = [];
		for (let hour = 0; hour < 24; hour++) {
			options.push(`${pad2(hour)}:00`, `${pad2(hour)}:30`);
		}
		return options;
	}

	private openTimeList(field: TimeField, row: HTMLElement): void {
		if (this.popup && this.openTimeField === field && this.popup.trigger === row) return;
		this.closePopup();
		const popup = new FloatingPopup(row, () => {
			if (this.popup === popup) {
				this.popup = null;
				this.openTimeField = null;
			}
		});
		this.popup = popup;
		this.openTimeField = field;
		const width = Math.min(row.getBoundingClientRect().width, window.innerWidth - 16);
		if (width > 0) popup.container.setCssStyles({ width: `${width}px` });
		this.renderTimeList(popup.container, field);
		popup.position();
	}

	private renderTimeList(parent: HTMLElement, field: TimeField): void {
		const value = this.fieldValue(field);
		const panel = parent.createDiv({ cls: "sp-dtp-menu sp-dtp-timepanel" });
		const list = panel.createDiv({ cls: "sp-dtp-timelist" });
		for (const time of this.timeOptions()) {
			const selected = value === time;
			const item = list.createDiv({ cls: "sp-dtp-timeitem" + (selected ? " is-selected" : ""), text: time });
			if (selected) {
				const check = item.createSpan({ cls: "sp-dtp-timecheck" });
				setIcon(check, "check");
			}
			item.onclick = () => {
				this.applyTimeField(field, time);
				this.closePopup();
			};
		}
		window.setTimeout(() => {
			const selected = list.querySelector(".sp-dtp-timeitem.is-selected") as HTMLElement | null;
			if (selected) list.scrollTop = selected.offsetTop - list.clientHeight / 2;
		}, 0);
	}

	private renderRow(parent: HTMLElement, icon: string, label: string, value: string, key: PanelKey): void {
		const row = parent.createDiv({ cls: "sp-dtp-row" });
		const left = row.createDiv({ cls: "sp-dtp-row-left" });
		const iconEl = left.createSpan({ cls: "sp-dtp-row-icon" });
		setIcon(iconEl, icon);
		left.createSpan({ cls: "sp-dtp-row-label", text: label });
		row.createSpan({ cls: "sp-dtp-row-value", text: value });
		const chevron = row.createSpan({ cls: "sp-dtp-row-chevron" });
		setIcon(chevron, "chevron-right");
		row.onclick = () => this.openRowMenu(key, row);
	}

	private openRowMenu(key: PanelKey, trigger: HTMLElement): void {
		const wasOpen = this.popup?.trigger === trigger && this.currentPanel === key;
		this.closePopup();
		if (wasOpen) return;
		if (key === "reminder") this.pendingReminder = this.reminderOffset;
		const popup = new FloatingPopup(trigger, () => {
			if (this.popup === popup) this.popup = null;
		});
		this.popup = popup;
		this.currentPanel = key;
		const width = Math.min(trigger.getBoundingClientRect().width, window.innerWidth - 16);
		if (width > 0) popup.container.setCssStyles({ width: `${width}px` });
		this.renderPanel(key, popup.container);
		popup.position();
	}

	private renderPanel(key: PanelKey, container: HTMLElement): void {
		if (key === "reminder") this.renderReminderPanel(container);
		else if (key === "repeat") this.renderRepeatPanel(container);
		else this.renderDuePanel(container);
	}

	private refreshPopup(): void {
		if (!this.popup || !this.currentPanel) return;
		const container = this.popup.container;
		container.empty();
		this.renderPanel(this.currentPanel, container);
		this.popup.position();
	}

	private closePopup(): void {
		this.popup?.close();
		this.popup = null;
		this.currentPanel = null;
		this.openTimeField = null;
	}

	private renderReminderPanel(parent: HTMLElement): void {
		const s = this.strings;
		const panel = parent.createDiv({ cls: "sp-dtp-menu" });
		const list = panel.createDiv({ cls: "sp-dtp-menu-list" });
		const choices: { value: number | null; label: string }[] = [
			{ value: null, label: s.reminderNone },
			{ value: 0, label: s.reminderAtTime },
			{ value: 5, label: s.reminderLabel(5) },
			{ value: 30, label: s.reminderLabel(30) },
			{ value: 60, label: s.reminderLabel(60) },
			{ value: 1440, label: s.reminderLabel(1440) },
			{ value: -1, label: s.custom },
		];
		const items: { value: number | null; el: HTMLElement }[] = [];
		for (const choice of choices) {
			const active = choice.value !== -1 && this.pendingReminder === choice.value;
			const item = list.createDiv({ cls: "sp-dtp-menu-item" + (active ? " is-selected" : ""), text: choice.label });
			items.push({ value: choice.value, el: item });
			item.onclick = () => {
				if (choice.value === -1) {
					new Notice(s.notSupported);
					return;
				}
				this.pendingReminder = choice.value;
				for (const entry of items) {
					if (entry.value === choice.value) entry.el.addClass("is-selected");
					else entry.el.removeClass("is-selected");
				}
			};
		}

		const footer = panel.createDiv({ cls: "sp-dtp-menu-footer" });
		const cancel = footer.createEl("button", { text: s.cancel });
		cancel.onclick = () => this.closePopup();
		const confirm = footer.createEl("button", { cls: "mod-cta", text: s.confirm });
		confirm.onclick = () => {
			this.reminderOffset = this.pendingReminder;
			this.reminderAbsolute = null;
			this.closePopup();
			this.render();
		};
	}

	private renderRepeatPanel(parent: HTMLElement): void {
		const s = this.strings;
		const panel = parent.createDiv({ cls: "sp-dtp-menu" });
		const base = parseDateString(this.date ?? "") ?? new Date();
		const weekdayLabel = s.lang === "zh" ? `周${s.weekdays[base.getDay()]}` : s.weekdays[base.getDay()];
		const dayLabel = s.lang === "zh" ? `${base.getDate()}日` : `day ${base.getDate()}`;
		const yearLabel =
			s.lang === "zh" ? `${base.getMonth() + 1}月${base.getDate()}日` : `${base.getMonth() + 1}/${base.getDate()}`;

		const list = panel.createDiv({ cls: "sp-dtp-menu-list" });
		const choices: { value: string; label: string }[] = [
			{ value: "every day", label: s.repeatDaily },
			{ value: "every week", label: `${s.repeatWeekly} (${weekdayLabel})` },
			{ value: "every month", label: `${s.repeatMonthly} (${dayLabel})` },
			{ value: "every year", label: `${s.repeatYearly} (${yearLabel})` },
		];
		for (const choice of choices) {
			const item = list.createDiv({ cls: "sp-dtp-menu-item" + (this.repeat === choice.value ? " is-selected" : ""), text: choice.label });
			item.onclick = () => {
				this.repeat = choice.value;
				this.closePopup();
				this.render();
			};
		}

		list.createDiv({ cls: "sp-dtp-menu-sep" });
		const extras: { label: string; value?: string; sub?: boolean; unsupported?: boolean }[] = [
			{ label: s.workday, value: "every weekday", sub: true },
			{ label: s.holiday, sub: true, unsupported: true },
			{ label: s.ebbinghaus, unsupported: true },
			{ label: s.custom, unsupported: true },
		];
		for (const extra of extras) {
			const item = list.createDiv({ cls: "sp-dtp-menu-item" + (extra.sub ? " has-sub" : ""), text: extra.label });
			if (extra.sub) {
				const chevron = item.createSpan({ cls: "sp-dtp-menu-sub" });
				setIcon(chevron, "chevron-right");
			}
			item.onclick = () => {
				if (extra.unsupported || !extra.value) {
					new Notice(s.notSupported);
					return;
				}
				this.repeat = extra.value;
				this.closePopup();
				this.render();
			};
		}
	}

	private renderDuePanel(parent: HTMLElement): void {
		const s = this.strings;
		const panel = parent.createDiv({ cls: "sp-dtp-menu sp-dtp-duepanel" });

		const bar = panel.createDiv({ cls: "sp-dtp-monthbar" });
		bar.createDiv({ cls: "sp-dtp-monthbar-side" });
		const center = bar.createDiv({ cls: "sp-dtp-monthcenter" });
		this.navButton(center, s.calendarPrev, () => this.shiftDueMonth(-1));
		center.createDiv({ cls: "sp-dtp-month", text: s.monthLabel(this.dueViewYear, this.dueViewMonth + 1) });
		this.navButton(center, s.calendarNext, () => this.shiftDueMonth(1));
		bar.createDiv({ cls: "sp-dtp-monthbar-side is-end" });

		const weekdays = panel.createDiv({ cls: "sp-dtp-weekdays" });
		for (const label of s.weekdays) {
			weekdays.createDiv({ cls: "sp-dtp-weekday", text: label });
		}

		const grid = panel.createDiv({ cls: "sp-dtp-grid" });
		this.renderGrid(grid, this.dueViewYear, this.dueViewMonth, this.dueDate, (dateStr) => {
			this.dueDate = dateStr;
			this.closePopup();
			this.render();
		});

		const footer = panel.createDiv({ cls: "sp-dtp-menu-footer" });
		const clear = footer.createEl("button", { text: s.clear });
		clear.onclick = () => {
			this.dueDate = null;
			this.closePopup();
			this.render();
		};
	}

	private shiftDueMonth(delta: number): void {
		const next = new Date(this.dueViewYear, this.dueViewMonth + delta, 1);
		this.dueViewYear = next.getFullYear();
		this.dueViewMonth = next.getMonth();
		this.refreshPopup();
	}

	private quickButton(parent: HTMLElement, icon: string, label: string, onClick: () => void): void {
		const el = parent.createEl("div", { cls: "sp-dtp-quick-btn" });
		el.setAttribute("role", "button");
		el.setAttribute("aria-label", label);
		el.title = label;
		el.tabIndex = 0;
		setIcon(el, icon);
		el.onclick = () => onClick();
	}

	private navButton(parent: HTMLElement, glyph: string, onClick: () => void): void {
		const button = parent.createEl("div", { cls: "sp-dtp-nav-btn", text: glyph });
		button.setAttribute("role", "button");
		button.setAttribute("aria-label", glyph);
		button.tabIndex = 0;
		button.onclick = () => onClick();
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
			case "every weekday":
				return s.workday;
			default:
				return s.repeatNone;
		}
	}

	private dueSummary(): string {
		return this.dueDate ?? this.strings.dueNone;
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
		this.dueDate = null;
		this.deadlineTime = "";
		this.reminderOffset = null;
		this.reminderAbsolute = null;
		this.repeat = null;
		this.closePopup();
		this.render();
	}

	private confirm(): void {
		const reminder = this.reminderOffset !== null ? this.computeReminder(this.reminderOffset) : this.reminderAbsolute;
		let dueDate = this.dueDate;
		if (!dueDate && !this.allDay && this.deadlineTime && this.date) dueDate = this.date;
		this.onConfirm({
			date: this.date,
			allDay: this.allDay,
			start: this.allDay ? null : this.start || null,
			end: this.allDay ? null : this.end || null,
			dueDate,
			deadlineTime: this.allDay ? null : this.deadlineTime || null,
			reminderOffset: this.reminderOffset,
			reminder,
			repeat: this.repeat,
		});
		this.close();
	}
}

/** A lightweight floating panel anchored to an element (a dropdown/popover). */
class FloatingPopup {
	readonly trigger: HTMLElement;
	readonly container: HTMLElement;
	private readonly onClose: () => void;
	private readonly pointerHandler: (event: PointerEvent) => void;
	private readonly keyHandler: (event: KeyboardEvent) => void;
	private readonly repositionHandler: () => void;
	private readonly blurHandler: () => void;
	private closed = false;

	constructor(trigger: HTMLElement, onClose: () => void) {
		this.trigger = trigger;
		this.onClose = onClose;
		this.container = document.body.createDiv({ cls: "sp-todo-dtp sp-dtp-popup" });
		this.container.setCssStyles({ left: "-9999px", top: "-9999px" });

		this.pointerHandler = (event: PointerEvent) => {
			const target = event.target as Node | null;
			if (target && (this.container.contains(target) || this.trigger.contains(target))) return;
			this.close();
		};
		this.keyHandler = (event: KeyboardEvent) => {
			if (event.key === "Escape") this.close();
		};
		this.repositionHandler = () => this.position();
		this.blurHandler = () => this.close();

		document.addEventListener("pointerdown", this.pointerHandler, true);
		document.addEventListener("keydown", this.keyHandler);
		window.addEventListener("resize", this.repositionHandler);
		window.addEventListener("blur", this.blurHandler);
		document.addEventListener("scroll", this.repositionHandler, true);
	}

	position(): void {
		const rect = this.trigger.getBoundingClientRect();
		const popup = this.container.getBoundingClientRect();
		const margin = 8;
		let left = rect.left;
		let top = rect.bottom + 6;
		if (left + popup.width > window.innerWidth - margin) left = window.innerWidth - popup.width - margin;
		if (top + popup.height > window.innerHeight - margin) top = rect.top - popup.height - 6;
		left = Math.max(margin, left);
		top = Math.max(margin, top);
		this.container.setCssStyles({ left: `${left}px`, top: `${top}px` });
	}

	close(): void {
		if (this.closed) return;
		this.closed = true;
		document.removeEventListener("pointerdown", this.pointerHandler, true);
		document.removeEventListener("keydown", this.keyHandler);
		window.removeEventListener("resize", this.repositionHandler);
		window.removeEventListener("blur", this.blurHandler);
		document.removeEventListener("scroll", this.repositionHandler, true);
		this.container.remove();
		this.onClose();
	}
}
