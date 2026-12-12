var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => SpTodoPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian5 = require("obsidian");

// src/types.ts
var DEFAULT_SETTINGS = {
  folder: "01日记/待办",
  categories: [{ name: "收集箱", file: "收集箱" }],
  defaultCategory: "收集箱",
  reminderPresets: [5, 30, 60],
  openAfterCapture: false
};

// src/settings.ts
var import_obsidian = require("obsidian");
var SpTodoSettingTab = class extends import_obsidian.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    const s = this.plugin.strings;
    containerEl.empty();
    new import_obsidian.Setting(containerEl).setName(s.settingsHeadingGeneral).setHeading();
    new import_obsidian.Setting(containerEl).setName(s.settingFolderName).setDesc(s.settingFolderDesc).addText(
      (text) => text.setPlaceholder("01日记/待办").setValue(this.plugin.settings.folder).onChange(async (value) => {
        this.plugin.settings.folder = value.trim();
        await this.plugin.saveSettings();
      })
    );
    containerEl.createEl("h4", { text: s.settingCategoriesName });
    containerEl.createDiv({ cls: "setting-item-description", text: s.settingCategoriesDesc });
    this.plugin.settings.categories.forEach((category, index) => {
      const setting = new import_obsidian.Setting(containerEl);
      setting.addText(
        (text) => text.setPlaceholder(s.settingCategoryNamePlaceholder).setValue(category.name).onChange(async (value) => {
          category.name = value.trim();
          await this.plugin.saveSettings();
        })
      );
      setting.addText(
        (text) => text.setPlaceholder(s.settingCategoryFilePlaceholder).setValue(category.file).onChange(async (value) => {
          category.file = value.trim();
          await this.plugin.saveSettings();
        })
      );
      setting.addExtraButton(
        (button) => button.setIcon("trash").setTooltip(s.settingRemoveCategory).onClick(async () => {
          this.plugin.settings.categories.splice(index, 1);
          await this.plugin.saveSettings();
          this.display();
        })
      );
    });
    new import_obsidian.Setting(containerEl).addButton(
      (button) => button.setButtonText(s.settingAddCategory).onClick(async () => {
        this.plugin.settings.categories.push({ name: "", file: "" });
        await this.plugin.saveSettings();
        this.display();
      })
    );
    const categoryNames = this.plugin.settings.categories.map((category) => category.name).filter((name) => name.length > 0);
    new import_obsidian.Setting(containerEl).setName(s.settingDefaultCategoryName).setDesc(s.settingDefaultCategoryDesc).addDropdown((dropdown) => {
      var _a;
      if (categoryNames.length === 0) {
        dropdown.addOption("", s.noCategory);
      }
      for (const name of categoryNames) {
        dropdown.addOption(name, name);
      }
      const current = categoryNames.includes(this.plugin.settings.defaultCategory) ? this.plugin.settings.defaultCategory : (_a = categoryNames[0]) != null ? _a : "";
      dropdown.setValue(current);
      dropdown.onChange(async (value) => {
        this.plugin.settings.defaultCategory = value;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian.Setting(containerEl).setName(s.settingReminderPresetsName).setDesc(s.settingReminderPresetsDesc).addText(
      (text) => text.setValue(this.plugin.settings.reminderPresets.join(", ")).onChange(async (value) => {
        const presets = value.split(/[\s,，]+/).map((part) => Number.parseInt(part, 10)).filter((n) => Number.isFinite(n) && n > 0);
        this.plugin.settings.reminderPresets = presets;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian.Setting(containerEl).setName(s.settingOpenAfterName).setDesc(s.settingOpenAfterDesc).addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.openAfterCapture).onChange(async (value) => {
        this.plugin.settings.openAfterCapture = value;
        await this.plugin.saveSettings();
      })
    );
  }
};

// src/format.ts
function formatCaptureLine(data) {
  const title = data.title.trim();
  const parts = ["- [ ] " + title];
  if (data.scheduledDate) {
    let token = "⏳ " + data.scheduledDate;
    if (data.scheduledStart && data.scheduledEnd) {
      token += ` [${data.scheduledStart}-${data.scheduledEnd}]`;
    } else if (data.scheduledStart) {
      token += ` ${data.scheduledStart}`;
    }
    parts.push(token);
  }
  if (data.dueDate) parts.push("📅 " + data.dueDate);
  if (data.reminder) parts.push("⏰ " + data.reminder);
  if (data.priority) parts.push(data.priority);
  for (const raw of data.tags) {
    const tag = raw.trim().replace(/^#+/, "");
    if (tag) parts.push("#" + tag);
  }
  if (data.repeat) parts.push("🔁 " + data.repeat);
  return parts.join(" ").replace(/[ \t]+/g, " ").trimEnd();
}
function parseTags(input) {
  return input.split(/[\s,，]+/).map((tag) => tag.trim().replace(/^#+/, "")).filter((tag) => tag.length > 0);
}

// src/vaultInsert.ts
var import_obsidian2 = require("obsidian");
function resolveCategoryPath(folder, file) {
  const cleanFolder = (folder || "").replace(/^\/+|\/+$/g, "");
  const cleanFile = (file || "").replace(/^\/+|\/+$/g, "").replace(/\.md$/i, "");
  const name = cleanFile || "Todo";
  return (0, import_obsidian2.normalizePath)(cleanFolder ? `${cleanFolder}/${name}.md` : `${name}.md`);
}
async function ensureFolder(app, folder) {
  const clean = (folder || "").replace(/^\/+|\/+$/g, "");
  if (!clean) return;
  const parts = (0, import_obsidian2.normalizePath)(clean).split("/").filter((part) => part && part !== ".");
  let current = "";
  for (const part of parts) {
    current = current ? `${current}/${part}` : part;
    const path = (0, import_obsidian2.normalizePath)(current);
    if (!app.vault.getAbstractFileByPath(path)) {
      try {
        await app.vault.createFolder(path);
      } catch (error) {
        if (!app.vault.getAbstractFileByPath(path)) throw error;
      }
    }
  }
}
async function appendToFile(app, file, line) {
  const content = await app.vault.read(file);
  const prefix = content.length > 0 && !content.endsWith("\n") ? "\n" : "";
  await app.vault.modify(file, content + prefix + line + "\n");
  return file;
}
async function appendTodoLine(app, path, line) {
  const normalized = (0, import_obsidian2.normalizePath)(path);
  const folder = normalized.split("/").slice(0, -1).join("/");
  await ensureFolder(app, folder);
  const existing = app.vault.getAbstractFileByPath(normalized);
  if (existing instanceof import_obsidian2.TFile) {
    return appendToFile(app, existing, line);
  }
  try {
    return await app.vault.create(normalized, line + "\n");
  } catch (error) {
    const retry = app.vault.getAbstractFileByPath(normalized);
    if (retry instanceof import_obsidian2.TFile) return appendToFile(app, retry, line);
    throw error;
  }
}

// src/captureModal.ts
var import_obsidian4 = require("obsidian");

// src/dateUtils.ts
function pad2(n) {
  return String(n).padStart(2, "0");
}
function toDateString(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function todayString() {
  return toDateString(/* @__PURE__ */ new Date());
}
function parseDateString(value) {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  return date.getMonth() === month && date.getDate() === day ? date : null;
}
function addDays(base, days) {
  const copy = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  copy.setDate(copy.getDate() + days);
  return copy;
}
function nextMonday(base) {
  const copy = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  const delta = (8 - copy.getDay()) % 7 || 7;
  copy.setDate(copy.getDate() + delta);
  return copy;
}
function shiftDateTime(date, time, minutes) {
  const day = parseDateString(date);
  if (!day) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;
  const dt = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Number(match[1]), Number(match[2]));
  dt.setMinutes(dt.getMinutes() + minutes);
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())} ${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
}

// src/calendarModal.ts
var import_obsidian3 = require("obsidian");
var CalendarModal = class extends import_obsidian3.Modal {
  constructor(app, strings, initial, onPick) {
    var _a;
    super(app);
    this.gridEl = null;
    this.strings = strings;
    this.onPick = onPick;
    this.selected = initial;
    const base = (_a = parseDateString(initial)) != null ? _a : /* @__PURE__ */ new Date();
    this.viewYear = base.getFullYear();
    this.viewMonth = base.getMonth();
  }
  onOpen() {
    this.modalEl.addClass("sp-todo-calendar-modal");
    this.contentEl.addClass("sp-todo-calendar");
    this.render();
  }
  onClose() {
    this.contentEl.empty();
  }
  render() {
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
  renderGrid() {
    if (!this.gridEl) return;
    this.gridEl.empty();
    const first = new Date(this.viewYear, this.viewMonth, 1);
    const startOffset = (first.getDay() + 6) % 7;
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
  shiftMonth(delta) {
    const d = new Date(this.viewYear, this.viewMonth + delta, 1);
    this.viewYear = d.getFullYear();
    this.viewMonth = d.getMonth();
    this.render();
  }
  pick(date) {
    this.onPick(date);
    this.close();
  }
};

// src/captureModal.ts
var CaptureModal = class extends import_obsidian4.Modal {
  constructor(app, plugin) {
    var _a;
    super(app);
    this.titleValue = "";
    this.category = "";
    this.scheduledDate = null;
    this.allDay = true;
    this.startTime = "";
    this.endTime = "";
    this.dueDate = null;
    this.reminderOffset = null;
    this.priority = "";
    this.tagsValue = "";
    this.repeat = "";
    this.titleInput = null;
    this.categoryBody = null;
    this.scheduledBody = null;
    this.timeBody = null;
    this.dueBody = null;
    this.reminderBody = null;
    this.priorityBody = null;
    this.plugin = plugin;
    this.category = plugin.settings.defaultCategory || ((_a = plugin.settings.categories[0]) == null ? void 0 : _a.name) || "";
  }
  onOpen() {
    this.modalEl.addClass("sp-todo-modal");
    this.contentEl.addClass("sp-todo-capture");
    this.contentEl.createEl("h3", { text: this.plugin.strings.modalTitle });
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
      var _a, _b;
      (_a = this.titleInput) == null ? void 0 : _a.focus();
      (_b = this.titleInput) == null ? void 0 : _b.select();
    }, 0);
  }
  onClose() {
    this.contentEl.empty();
  }
  row(label) {
    const row = this.contentEl.createDiv({ cls: "sp-todo-row" });
    row.createDiv({ cls: "sp-todo-row-label", text: label });
    return row.createDiv({ cls: "sp-todo-row-body" });
  }
  chips(body, items) {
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
  renderTitleRow() {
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
  renderCategory() {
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
        }
      }))
    );
  }
  renderScheduled() {
    const s = this.plugin.strings;
    const today = /* @__PURE__ */ new Date();
    const presets = [
      { label: s.chipToday, date: toDateString(today) },
      { label: s.chipTomorrow, date: toDateString(addDays(today, 1)) },
      { label: s.chipDayAfter, date: toDateString(addDays(today, 2)) },
      { label: s.chipNextMonday, date: toDateString(nextMonday(today)) }
    ];
    const items = presets.map((preset) => ({
      label: preset.label,
      active: this.scheduledDate === preset.date,
      onClick: () => this.setScheduled(preset.date)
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
  setScheduled(date) {
    this.scheduledDate = date;
    this.renderScheduled();
    this.renderTime();
    this.renderReminder();
  }
  renderTime() {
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
      this.renderTime();
      this.renderReminder();
    };
    if (!this.allDay) {
      const start = this.timeBody.createEl("input", { cls: "sp-todo-time" });
      start.type = "time";
      start.value = this.startTime;
      start.onchange = () => {
        this.startTime = start.value;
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
  renderDue() {
    const s = this.plugin.strings;
    this.chips(this.dueBody, [
      { label: s.dueNone, active: this.dueDate === null, onClick: () => this.setDue(null) },
      { label: s.duePick, active: false, onClick: () => this.openCalendar(this.dueDate, (date) => this.setDue(date)) }
    ]);
    if (this.dueDate && this.dueBody) {
      this.dueBody.createDiv({ cls: "sp-todo-value", text: this.dueDate });
    }
  }
  setDue(date) {
    this.dueDate = date;
    this.renderDue();
  }
  renderReminder() {
    const s = this.plugin.strings;
    const items = [
      { label: s.reminderNone, active: this.reminderOffset === null, onClick: () => this.setReminder(null) }
    ];
    for (const minutes of this.plugin.settings.reminderPresets) {
      items.push({
        label: s.reminderBefore(minutes),
        active: this.reminderOffset === minutes,
        onClick: () => this.setReminder(minutes)
      });
    }
    this.chips(this.reminderBody, items);
    if (this.reminderBody) {
      this.reminderBody.createDiv({ cls: "sp-todo-muted", text: s.reminderHint });
    }
  }
  setReminder(minutes) {
    this.reminderOffset = minutes;
    this.renderReminder();
  }
  renderPriority() {
    const s = this.plugin.strings;
    const choices = [
      { value: "", label: s.priorityNone },
      { value: "🔽", label: s.priorityLow },
      { value: "🔼", label: s.priorityMedium },
      { value: "⏫", label: s.priorityHigh }
    ];
    this.chips(
      this.priorityBody,
      choices.map((choice) => ({
        label: choice.value ? `${choice.value} ${choice.label}` : choice.label,
        active: this.priority === choice.value,
        onClick: () => {
          this.priority = choice.value;
          this.renderPriority();
        }
      }))
    );
  }
  renderTagsRow() {
    const body = this.row(this.plugin.strings.fieldTags);
    const input = body.createEl("input", { cls: "sp-todo-tags-input" });
    input.type = "text";
    input.placeholder = this.plugin.strings.tagsPlaceholder;
    input.value = this.tagsValue;
    input.oninput = () => {
      this.tagsValue = input.value;
    };
  }
  renderRepeatRow() {
    const s = this.plugin.strings;
    const body = this.row(s.fieldRepeat);
    const select = body.createEl("select", { cls: "dropdown" });
    const options = [
      { value: "", label: s.repeatNone },
      { value: "every day", label: s.repeatDaily },
      { value: "every week", label: s.repeatWeekly },
      { value: "every month", label: s.repeatMonthly },
      { value: "every year", label: s.repeatYearly }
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
  renderFooter() {
    const footer = this.contentEl.createDiv({ cls: "sp-todo-footer" });
    const cancel = footer.createEl("button", { text: this.plugin.strings.cancel });
    cancel.onclick = () => this.close();
    const save = footer.createEl("button", { cls: "mod-cta", text: this.plugin.strings.save });
    save.onclick = () => void this.save();
  }
  openCalendar(initial, onPick) {
    new CalendarModal(this.app, this.plugin.strings, initial, onPick).open();
  }
  buildReminder() {
    var _a;
    if (this.reminderOffset === null) return null;
    const baseDate = (_a = this.scheduledDate) != null ? _a : todayString();
    const baseTime = !this.allDay && this.startTime ? this.startTime : "09:00";
    return shiftDateTime(baseDate, baseTime, -this.reminderOffset);
  }
  async save() {
    const title = this.titleValue.trim();
    if (!title) {
      new import_obsidian4.Notice(this.plugin.strings.noticeEmptyTitle);
      return;
    }
    if (!this.category) {
      new import_obsidian4.Notice(this.plugin.strings.noticeNoCategory);
      return;
    }
    const data = {
      title,
      category: this.category,
      scheduledDate: this.scheduledDate,
      scheduledStart: !this.allDay && this.startTime ? this.startTime : null,
      scheduledEnd: !this.allDay && this.endTime ? this.endTime : null,
      dueDate: this.dueDate,
      reminder: this.buildReminder(),
      priority: this.priority,
      tags: parseTags(this.tagsValue),
      repeat: this.repeat || null
    };
    const ok = await this.plugin.saveCapture(data);
    if (ok) this.close();
  }
};

// src/i18n.ts
var en = {
  cmdCapture: "Capture a todo",
  ribbonCapture: "Capture a todo",
  modalTitle: "Capture todo",
  fieldTitle: "Title",
  titlePlaceholder: "What needs doing?",
  fieldCategory: "Category",
  noCategory: "No categories configured — add one in the plugin settings.",
  fieldScheduled: "Scheduled",
  chipToday: "Today",
  chipTomorrow: "Tomorrow",
  chipDayAfter: "In 2 days",
  chipNextMonday: "Next Mon",
  chipPickDate: "Pick…",
  chipClear: "Clear",
  fieldTime: "Time",
  timeAllDay: "All day",
  fieldDue: "Due",
  dueNone: "None",
  duePick: "Pick…",
  fieldReminder: "Reminder",
  reminderNone: "None",
  reminderBefore: (minutes) => `-${minutes}m`,
  reminderHint: "Reminder time is only written to the line as ⏰; the plugin does not send notifications.",
  fieldPriority: "Priority",
  priorityNone: "None",
  priorityLow: "Low",
  priorityMedium: "Med",
  priorityHigh: "High",
  fieldTags: "Tags",
  tagsPlaceholder: "tag1 tag2",
  fieldRepeat: "Repeat",
  repeatNone: "None",
  repeatDaily: "Every day",
  repeatWeekly: "Every week",
  repeatMonthly: "Every month",
  repeatYearly: "Every year",
  save: "Save",
  cancel: "Cancel",
  noticeSaved: (file) => `Todo added to "${file}".`,
  noticeEmptyTitle: "Please enter a title.",
  noticeNoCategory: "No category selected.",
  settingsHeadingGeneral: "SP Todo",
  settingFolderName: "Folder",
  settingFolderDesc: "Folder that holds the per-category files, e.g. 01日记/待办.",
  settingCategoriesName: "Categories",
  settingCategoriesDesc: "Each category is one file inside the folder. Name is shown as a chip; file is the note name (no extension).",
  settingCategoryNamePlaceholder: "Name",
  settingCategoryFilePlaceholder: "File name",
  settingAddCategory: "Add category",
  settingRemoveCategory: "Remove",
  settingDefaultCategoryName: "Default category",
  settingDefaultCategoryDesc: "Category preselected when the capture dialog opens.",
  settingReminderPresetsName: "Reminder presets",
  settingReminderPresetsDesc: "Minutes-before values shown as reminder chips, comma separated (e.g. 5, 30, 60).",
  settingOpenAfterName: "Open file after saving",
  settingOpenAfterDesc: "Open the category file at the end of the captured todo.",
  calendarToday: "Today",
  calendarPrev: "‹",
  calendarNext: "›",
  weekdays: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]
};
var zh = {
  cmdCapture: "捕捉待办",
  ribbonCapture: "捕捉待办",
  modalTitle: "捕捉待办",
  fieldTitle: "标题",
  titlePlaceholder: "要做什么？",
  fieldCategory: "分类",
  noCategory: "尚未配置分类——请在插件设置里添加。",
  fieldScheduled: "执行日",
  chipToday: "今天",
  chipTomorrow: "明天",
  chipDayAfter: "后天",
  chipNextMonday: "下周一",
  chipPickDate: "选择…",
  chipClear: "清除",
  fieldTime: "时间",
  timeAllDay: "全天",
  fieldDue: "死线",
  dueNone: "无",
  duePick: "选择…",
  fieldReminder: "提醒",
  reminderNone: "不提醒",
  reminderBefore: (minutes) => `提前${minutes}分`,
  reminderHint: "提醒时间只作为 ⏰ 写入行里；插件本身不发送通知。",
  fieldPriority: "优先级",
  priorityNone: "无",
  priorityLow: "低",
  priorityMedium: "中",
  priorityHigh: "高",
  fieldTags: "标签",
  tagsPlaceholder: "标签1 标签2",
  fieldRepeat: "重复",
  repeatNone: "无",
  repeatDaily: "每天",
  repeatWeekly: "每周",
  repeatMonthly: "每月",
  repeatYearly: "每年",
  save: "保存",
  cancel: "取消",
  noticeSaved: (file) => `已添加待办到「${file}」。`,
  noticeEmptyTitle: "请先输入标题。",
  noticeNoCategory: "没有选中分类。",
  settingsHeadingGeneral: "SP Todo",
  settingFolderName: "文件夹",
  settingFolderDesc: "存放各分类文件的文件夹，例如 01日记/待办。",
  settingCategoriesName: "分类",
  settingCategoriesDesc: "一个分类 = 文件夹里的一个文件。名称作为弹窗里的标签；文件名为笔记名（不含扩展名）。",
  settingCategoryNamePlaceholder: "名称",
  settingCategoryFilePlaceholder: "文件名",
  settingAddCategory: "添加分类",
  settingRemoveCategory: "删除",
  settingDefaultCategoryName: "默认分类",
  settingDefaultCategoryDesc: "打开捕捉弹窗时默认选中的分类。",
  settingReminderPresetsName: "提醒预设",
  settingReminderPresetsDesc: "作为提醒标签显示的“提前几分钟”，用逗号分隔（如 5, 30, 60）。",
  settingOpenAfterName: "保存后打开文件",
  settingOpenAfterDesc: "保存后打开该分类文件并定位到新加的一行。",
  calendarToday: "今天",
  calendarPrev: "‹",
  calendarNext: "›",
  weekdays: ["一", "二", "三", "四", "五", "六", "日"]
};
function getStrings(lang) {
  return lang === "zh" ? zh : en;
}
function detectLang(locale) {
  return locale.toLowerCase().startsWith("zh") ? "zh" : "en";
}

// src/main.ts
var SpTodoPlugin = class extends import_obsidian5.Plugin {
  constructor() {
    super(...arguments);
    this.settings = DEFAULT_SETTINGS;
    this.strings = getStrings("en");
  }
  async onload() {
    await this.loadSettings();
    this.strings = getStrings(detectLang(import_obsidian5.moment.locale() || "en"));
    this.addSettingTab(new SpTodoSettingTab(this.app, this));
    this.addRibbonIcon("list-plus", this.strings.ribbonCapture, () => this.openCapture());
    this.addCommand({
      id: "capture-todo",
      name: this.strings.cmdCapture,
      callback: () => this.openCapture()
    });
  }
  openCapture() {
    new CaptureModal(this.app, this).open();
  }
  async loadSettings() {
    const stored = await this.loadData();
    this.settings = Object.assign({}, DEFAULT_SETTINGS, stored != null ? stored : {});
    if (!Array.isArray(this.settings.categories)) this.settings.categories = [];
    if (!Array.isArray(this.settings.reminderPresets)) {
      this.settings.reminderPresets = DEFAULT_SETTINGS.reminderPresets;
    }
  }
  async saveSettings() {
    await this.saveData(this.settings);
  }
  /** Writes a captured todo and returns true on success. */
  async saveCapture(data) {
    try {
      const category = this.settings.categories.find((item) => item.name === data.category);
      const fileName = category ? category.file : data.category;
      const path = resolveCategoryPath(this.settings.folder, fileName);
      const line = formatCaptureLine(data);
      const file = await appendTodoLine(this.app, path, line);
      new import_obsidian5.Notice(this.strings.noticeSaved(file.basename));
      if (this.settings.openAfterCapture) {
        await this.revealCapture(file);
      }
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      new import_obsidian5.Notice(`SP Todo: ${message}`);
      return false;
    }
  }
  async revealCapture(file) {
    const leaf = this.app.workspace.getLeaf(false);
    await leaf.openFile(file);
    const view = this.app.workspace.getActiveViewOfType(import_obsidian5.MarkdownView);
    if (view) {
      const editor = view.editor;
      const lastLine = editor.lineCount() - 1;
      editor.setCursor({ line: lastLine, ch: editor.getLine(lastLine).length });
      editor.scrollIntoView({ from: { line: lastLine, ch: 0 }, to: { line: lastLine, ch: 0 } }, true);
    }
  }
};
