import { App, Modal } from "obsidian";
import { SpTodoStrings } from "./i18n";
import { pad2, parseDateString, toDateString, todayString } from "./dateUtils";

/** A month-grid date picker used for the scheduled / due fields. */
export class CalendarModal extends Modal {
	private readonly strings: SpTodoStrings;
	private readonly onPick: (date: string) => void;
	private selected: string | null;
	private viewYear: number;
	private viewMonth: number;
	private gridEl: HTMLElement | null = null;

	constructor(app: App, strings: SpTodoStrings, initial: string | null, onPick: (date: string) => void) {
		super(app);
		this.strings = strings;
		this.onPick = onPick;
		this.selected = initial;
		const base = parseDateString(initial) ?? new Date();
		this.viewYear = base.getFullYear();
		this.viewMonth = base.getMonth();
	}

	onOpen(): void {
		this.modalEl.addClass("sp-todo-calendar-modal");
		this.contentEl.addClass("sp-todo-calendar");
		this.render();
	}

	onClose(): void {
		this.contentEl.empty();
	}

	private render(): void {
		const { contentEl } = this;
		contentEl.empty();

		const header = contentEl.createDiv("sp-todo-cal-header");
		const prev = header.createEl("button", { cls: "sp-todo-cal-nav", text: this.strings.calendarPrev });
		prev.setAttr("aria-label", "Previous month");
		prev.onclick = () => this.shiftMonth(-1);

		header.createDiv({ cls: "sp-todo-cal-title", text: `${this.viewYear}-${pad2(this.viewMonth + 1)}` });

		const next = header.createEl("button", { cls: "sp-todo-cal-nav", text: this.strings.calendarNext });
		next.setAttr("aria-label", "Next month");
		next.onclick = () => this.shiftMonth(1);

		const weekdays = contentEl.createDiv("sp-todo-cal-weekdays");
		for (const label of this.strings.weekdays) {
			weekdays.createDiv({ cls: "sp-todo-cal-weekday", text: label });
		}

		this.gridEl = contentEl.createDiv("sp-todo-cal-grid");
		this.renderGrid();

		const footer = contentEl.createDiv("sp-todo-cal-footer");
		const todayBtn = footer.createEl("button", { cls: "sp-todo-cal-today", text: this.strings.calendarToday });
		todayBtn.onclick = () => this.pick(todayString());
	}

	private renderGrid(): void {
		if (!this.gridEl) return;
		this.gridEl.empty();
		const first = new Date(this.viewYear, this.viewMonth, 1);
		const startOffset = (first.getDay() + 6) % 7; // Monday-first
		const daysInMonth = new Date(this.viewYear, this.viewMonth + 1, 0).getDate();
		const today = todayString();

		for (let i = 0; i < startOffset; i++) {
			this.gridEl.createDiv({ cls: "sp-todo-cal-cell is-empty" });
		}
		for (let day = 1; day <= daysInMonth; day++) {
			const dateStr = toDateString(new Date(this.viewYear, this.viewMonth, day));
			const cell = this.gridEl.createEl("button", { cls: "sp-todo-cal-cell", text: String(day) });
			if (dateStr === today) cell.addClass("is-today");
			if (dateStr === this.selected) cell.addClass("is-selected");
			cell.onclick = () => this.pick(dateStr);
		}
	}

	private shiftMonth(delta: number): void {
		const d = new Date(this.viewYear, this.viewMonth + delta, 1);
		this.viewYear = d.getFullYear();
		this.viewMonth = d.getMonth();
		this.render();
	}

	private pick(date: string): void {
		this.onPick(date);
		this.close();
	}
}
