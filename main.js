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
var import_obsidian7 = require("obsidian");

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
var PRIORITY_CLASS = "[⏬🔽🔼⏫🔺]";
var TODO_LINE_RE = /^(\s*(?:>\s*)*[-*+]\s+)\[([ xX])\]\s*([\s\S]*)$/;
function formatCaptureBody(data) {
  const parts = [data.title.trim()];
  if (data.scheduledDate) {
    let token = "⏳ " + data.scheduledDate;
    if (data.scheduledStart && data.scheduledEnd) {
      token += ` [${data.scheduledStart}-${data.scheduledEnd}]`;
    } else if (data.scheduledStart) {
      token += ` ${data.scheduledStart}`;
    }
    parts.push(token);
  }
  if (data.dueDate) {
    let token = "📅 " + data.dueDate;
    if (data.dueTime) token += " " + data.dueTime;
    parts.push(token);
  }
  if (data.reminder) parts.push("⏰ " + data.reminder);
  if (data.priority) parts.push(data.priority);
  for (const raw of data.tags) {
    const tag = raw.trim().replace(/^#+/, "");
    if (tag) parts.push("#" + tag);
  }
  if (data.repeat) parts.push("🔁 " + data.repeat);
  return parts.join(" ").replace(/[ \t]+/g, " ").trimEnd();
}
function formatCaptureLine(data) {
  return "- [ ] " + formatCaptureBody(data);
}
function formatCaptureWithPrefix(prefix, checked, data) {
  return `${prefix}[${checked ? "x" : " "}] ${formatCaptureBody(data)}`;
}
function parseCaptureLine(line) {
  var _a, _b;
  const match = TODO_LINE_RE.exec(line);
  if (!match) return null;
  const prefix = match[1];
  const checked = match[2].toLowerCase() === "x";
  let body = (_a = match[3]) != null ? _a : "";
  let repeat = null;
  const repeatMatch = body.match(/🔁\s*(.*)$/);
  if (repeatMatch && repeatMatch.index !== void 0) {
    repeat = repeatMatch[1].trim() || null;
    body = body.slice(0, repeatMatch.index).trimEnd();
  }
  let reminder = null;
  const reminderMatch = body.match(/⏰\s*(\d{4}-\d{2}-\d{2})\s+(\d{1,2}:\d{2})/);
  if (reminderMatch) {
    reminder = `${reminderMatch[1]} ${reminderMatch[2]}`;
    body = body.replace(reminderMatch[0], " ");
  }
  let dueDate = null;
  let dueTime = null;
  const dueMatch = body.match(/📅\s*(\d{4}-\d{2}-\d{2})(?:\s+(\d{1,2}:\d{2}))?/);
  if (dueMatch) {
    dueDate = dueMatch[1];
    dueTime = (_b = dueMatch[2]) != null ? _b : null;
    body = body.replace(dueMatch[0], " ");
  }
  let scheduledStart = null;
  let scheduledEnd = null;
  const timeMatch = body.match(/\[(\d{1,2}:\d{2})-(\d{1,2}:\d{2})\]/);
  if (timeMatch) {
    scheduledStart = timeMatch[1];
    scheduledEnd = timeMatch[2];
    body = body.replace(timeMatch[0], " ");
  }
  let scheduledDate = null;
  const schedMatch = body.match(/⏳\s*(\d{4}-\d{2}-\d{2})(?:\s+(\d{1,2}:\d{2}))?/);
  if (schedMatch) {
    scheduledDate = schedMatch[1];
    if (schedMatch[2] && !scheduledStart) scheduledStart = schedMatch[2];
    body = body.replace(schedMatch[0], " ");
  }
  let priority = "";
  const priorityMatch = body.match(new RegExp(PRIORITY_CLASS));
  if (priorityMatch) {
    priority = priorityMatch[0];
    body = body.replace(priorityMatch[0], " ");
  }
  const tags = [];
  body = body.replace(/#([^\s#]+)/g, (_match, tag) => {
    tags.push(tag);
    return " ";
  });
  const title = body.replace(/[ \t]+/g, " ").trim();
  return { prefix, checked, title, scheduledDate, scheduledStart, scheduledEnd, dueDate, dueTime, reminder, priority, tags, repeat };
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

// src/editController.ts
function splitText(text) {
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const trailing = text.endsWith(eol);
  const lines = text.split(eol);
  if (trailing) lines.pop();
  return { lines, eol, trailing };
}
function joinText(split) {
  return split.lines.join(split.eol) + (split.trailing ? split.eol : "");
}
function findLineIndex(lines, ref) {
  if (ref.lineNumber >= 0 && ref.lineNumber < lines.length && lines[ref.lineNumber] === ref.originalLine) {
    return ref.lineNumber;
  }
  return lines.indexOf(ref.originalLine);
}
function replaceLine(text, ref, newLine) {
  const split = splitText(text);
  const index = findLineIndex(split.lines, ref);
  if (index === -1) return null;
  split.lines[index] = newLine;
  return joinText(split);
}
function deleteLine(text, ref) {
  const split = splitText(text);
  const index = findLineIndex(split.lines, ref);
  if (index === -1) return null;
  split.lines.splice(index, 1);
  return joinText(split);
}

// src/captureModal.ts
var import_obsidian4 = require("obsidian");

// src/dateTimePicker.ts
var import_obsidian3 = require("obsidian");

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
function shiftDateTime(date, time, minutes) {
  const day = parseDateString(date);
  if (!day) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;
  const dt = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Number(match[1]), Number(match[2]));
  dt.setMinutes(dt.getMinutes() + minutes);
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())} ${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
}

// src/dateTimePicker.ts
var REMINDER_PRESETS = [0, 5, 15, 30, 60, 1440];
var DateTimePickerModal = class extends import_obsidian3.Modal {
  constructor(app, strings, initial, options, onConfirm) {
    var _a, _b, _c, _d, _e, _f, _g;
    super(app);
    this.popup = null;
    this.currentPanel = null;
    this.openTimeField = null;
    this.pendingReminder = null;
    this.timeInputs = {};
    this.strings = strings;
    this.dateOnly = options.dateOnly === true;
    this.onConfirm = onConfirm;
    this.date = initial.date;
    this.allDay = this.dateOnly ? true : initial.allDay;
    this.start = (_a = initial.start) != null ? _a : "";
    this.end = (_b = initial.end) != null ? _b : "";
    this.dueDate = initial.dueDate;
    this.deadlineTime = (_c = initial.deadlineTime) != null ? _c : "";
    this.reminderAbsolute = (_d = initial.reminder) != null ? _d : null;
    this.reminderOffset = this.dateOnly ? null : initial.reminderOffset;
    this.repeat = (_e = initial.repeat) != null ? _e : null;
    if (!this.dateOnly && this.reminderOffset === null && this.reminderAbsolute) {
      this.reminderOffset = this.deriveOffset();
    }
    const base = (_f = parseDateString(initial.date)) != null ? _f : /* @__PURE__ */ new Date();
    this.viewYear = base.getFullYear();
    this.viewMonth = base.getMonth();
    const dueBase = (_g = parseDateString(initial.dueDate)) != null ? _g : base;
    this.dueViewYear = dueBase.getFullYear();
    this.dueViewMonth = dueBase.getMonth();
  }
  onOpen() {
    this.modalEl.addClass("sp-todo-modal", "sp-todo-dtp-modal");
    this.contentEl.addClass("sp-todo-dtp");
    this.render();
  }
  onClose() {
    this.closePopup();
    this.contentEl.empty();
  }
  render() {
    const s = this.strings;
    const { contentEl } = this;
    contentEl.empty();
    this.timeInputs = {};
    const title = contentEl.createDiv({ cls: "sp-dtp-title" });
    const titleIcon = title.createSpan({ cls: "sp-dtp-title-icon" });
    (0, import_obsidian3.setIcon)(titleIcon, "calendar");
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
    this.quickButton(quick, "sunrise", s.quickTomorrow, () => this.setDate(toDateString(addDays(/* @__PURE__ */ new Date(), 1))));
    this.quickButton(quick, "sunset", s.quickDayAfter, () => this.setDate(toDateString(addDays(/* @__PURE__ */ new Date(), 2))));
    this.quickButton(quick, "calendar-plus", s.quickNextWeek, () => this.setDate(toDateString(addDays(/* @__PURE__ */ new Date(), 7))));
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
  renderGrid(grid, year, month, selected, onPick) {
    const first = new Date(year, month, 1);
    const offset = first.getDay();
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
  renderTimeRow(parent) {
    const s = this.strings;
    const row = parent.createDiv({ cls: "sp-dtp-row sp-dtp-timerow" });
    const icon = row.createSpan({ cls: "sp-dtp-row-icon" });
    (0, import_obsidian3.setIcon)(icon, "clock");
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
    const makeInput = (field, placeholder) => {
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
  fieldValue(field) {
    if (field === "start") return this.start;
    if (field === "end") return this.end;
    return this.deadlineTime;
  }
  applyTimeField(field, value) {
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
  normalizeTime(value) {
    const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
    if (!match) return null;
    const hour = Math.min(23, Math.max(0, Number(match[1])));
    const minute = Math.min(59, Math.max(0, Number(match[2])));
    return `${pad2(hour)}:${pad2(minute)}`;
  }
  plusHour(time) {
    const match = /^(\d{1,2}):(\d{2})$/.exec(time);
    if (!match) return time;
    let total = Number(match[1]) * 60 + Number(match[2]) + 60;
    if (total >= 24 * 60) total = 24 * 60 - 1;
    return `${pad2(Math.floor(total / 60))}:${pad2(total % 60)}`;
  }
  timeOptions() {
    const options = [];
    for (let hour = 0; hour < 24; hour++) {
      options.push(`${pad2(hour)}:00`, `${pad2(hour)}:30`);
    }
    return options;
  }
  openTimeList(field, row) {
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
  renderTimeList(parent, field) {
    const value = this.fieldValue(field);
    const panel = parent.createDiv({ cls: "sp-dtp-menu sp-dtp-timepanel" });
    const list = panel.createDiv({ cls: "sp-dtp-timelist" });
    for (const time of this.timeOptions()) {
      const selected = value === time;
      const item = list.createDiv({ cls: "sp-dtp-timeitem" + (selected ? " is-selected" : ""), text: time });
      if (selected) {
        const check = item.createSpan({ cls: "sp-dtp-timecheck" });
        (0, import_obsidian3.setIcon)(check, "check");
      }
      item.onclick = () => {
        this.applyTimeField(field, time);
        this.closePopup();
      };
    }
    window.setTimeout(() => {
      const selected = list.querySelector(".sp-dtp-timeitem.is-selected");
      if (selected) list.scrollTop = selected.offsetTop - list.clientHeight / 2;
    }, 0);
  }
  renderRow(parent, icon, label, value, key) {
    const row = parent.createDiv({ cls: "sp-dtp-row" });
    const left = row.createDiv({ cls: "sp-dtp-row-left" });
    const iconEl = left.createSpan({ cls: "sp-dtp-row-icon" });
    (0, import_obsidian3.setIcon)(iconEl, icon);
    left.createSpan({ cls: "sp-dtp-row-label", text: label });
    row.createSpan({ cls: "sp-dtp-row-value", text: value });
    const chevron = row.createSpan({ cls: "sp-dtp-row-chevron" });
    (0, import_obsidian3.setIcon)(chevron, "chevron-right");
    row.onclick = () => this.openRowMenu(key, row);
  }
  openRowMenu(key, trigger) {
    var _a;
    const wasOpen = ((_a = this.popup) == null ? void 0 : _a.trigger) === trigger && this.currentPanel === key;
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
  renderPanel(key, container) {
    if (key === "reminder") this.renderReminderPanel(container);
    else if (key === "repeat") this.renderRepeatPanel(container);
    else this.renderDuePanel(container);
  }
  refreshPopup() {
    if (!this.popup || !this.currentPanel) return;
    const container = this.popup.container;
    container.empty();
    this.renderPanel(this.currentPanel, container);
    this.popup.position();
  }
  closePopup() {
    var _a;
    (_a = this.popup) == null ? void 0 : _a.close();
    this.popup = null;
    this.currentPanel = null;
    this.openTimeField = null;
  }
  renderReminderPanel(parent) {
    const s = this.strings;
    const panel = parent.createDiv({ cls: "sp-dtp-menu" });
    const list = panel.createDiv({ cls: "sp-dtp-menu-list" });
    const choices = [
      { value: null, label: s.reminderNone },
      { value: 0, label: s.reminderAtTime },
      { value: 5, label: s.reminderLabel(5) },
      { value: 30, label: s.reminderLabel(30) },
      { value: 60, label: s.reminderLabel(60) },
      { value: 1440, label: s.reminderLabel(1440) },
      { value: -1, label: s.custom }
    ];
    const items = [];
    for (const choice of choices) {
      const active = choice.value !== -1 && this.pendingReminder === choice.value;
      const item = list.createDiv({ cls: "sp-dtp-menu-item" + (active ? " is-selected" : ""), text: choice.label });
      items.push({ value: choice.value, el: item });
      item.onclick = () => {
        if (choice.value === -1) {
          new import_obsidian3.Notice(s.notSupported);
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
  renderRepeatPanel(parent) {
    var _a, _b;
    const s = this.strings;
    const panel = parent.createDiv({ cls: "sp-dtp-menu" });
    const base = (_b = parseDateString((_a = this.date) != null ? _a : "")) != null ? _b : /* @__PURE__ */ new Date();
    const weekdayLabel = s.lang === "zh" ? `周${s.weekdays[base.getDay()]}` : s.weekdays[base.getDay()];
    const dayLabel = s.lang === "zh" ? `${base.getDate()}日` : `day ${base.getDate()}`;
    const yearLabel = s.lang === "zh" ? `${base.getMonth() + 1}月${base.getDate()}日` : `${base.getMonth() + 1}/${base.getDate()}`;
    const list = panel.createDiv({ cls: "sp-dtp-menu-list" });
    const choices = [
      { value: "every day", label: s.repeatDaily },
      { value: "every week", label: `${s.repeatWeekly} (${weekdayLabel})` },
      { value: "every month", label: `${s.repeatMonthly} (${dayLabel})` },
      { value: "every year", label: `${s.repeatYearly} (${yearLabel})` }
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
    const extras = [
      { label: s.workday, value: "every weekday", sub: true },
      { label: s.holiday, sub: true, unsupported: true },
      { label: s.ebbinghaus, unsupported: true },
      { label: s.custom, unsupported: true }
    ];
    for (const extra of extras) {
      const item = list.createDiv({ cls: "sp-dtp-menu-item" + (extra.sub ? " has-sub" : ""), text: extra.label });
      if (extra.sub) {
        const chevron = item.createSpan({ cls: "sp-dtp-menu-sub" });
        (0, import_obsidian3.setIcon)(chevron, "chevron-right");
      }
      item.onclick = () => {
        if (extra.unsupported || !extra.value) {
          new import_obsidian3.Notice(s.notSupported);
          return;
        }
        this.repeat = extra.value;
        this.closePopup();
        this.render();
      };
    }
  }
  renderDuePanel(parent) {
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
  shiftDueMonth(delta) {
    const next = new Date(this.dueViewYear, this.dueViewMonth + delta, 1);
    this.dueViewYear = next.getFullYear();
    this.dueViewMonth = next.getMonth();
    this.refreshPopup();
  }
  quickButton(parent, icon, label, onClick) {
    const el = parent.createEl("div", { cls: "sp-dtp-quick-btn" });
    el.setAttribute("role", "button");
    el.setAttribute("aria-label", label);
    el.title = label;
    el.tabIndex = 0;
    (0, import_obsidian3.setIcon)(el, icon);
    el.onclick = () => onClick();
  }
  navButton(parent, glyph, onClick) {
    const button = parent.createEl("div", { cls: "sp-dtp-nav-btn", text: glyph });
    button.setAttribute("role", "button");
    button.setAttribute("aria-label", glyph);
    button.tabIndex = 0;
    button.onclick = () => onClick();
  }
  reminderSummary() {
    if (this.reminderOffset !== null) return this.strings.reminderLabel(this.reminderOffset);
    if (this.reminderAbsolute) return "⏰ " + this.reminderAbsolute;
    return this.strings.reminderNone;
  }
  repeatSummary() {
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
  dueSummary() {
    var _a;
    return (_a = this.dueDate) != null ? _a : this.strings.dueNone;
  }
  baseTime() {
    return !this.allDay && this.start ? this.start : "09:00";
  }
  computeReminder(minutes) {
    if (!this.date) return null;
    return shiftDateTime(this.date, this.baseTime(), -minutes);
  }
  deriveOffset() {
    if (!this.reminderAbsolute) return null;
    for (const minutes of REMINDER_PRESETS) {
      if (this.computeReminder(minutes) === this.reminderAbsolute) return minutes;
    }
    return null;
  }
  setDate(dateStr) {
    this.date = dateStr;
    const parsed = parseDateString(dateStr);
    if (parsed) {
      this.viewYear = parsed.getFullYear();
      this.viewMonth = parsed.getMonth();
    }
    this.render();
  }
  shiftMonth(delta) {
    const next = new Date(this.viewYear, this.viewMonth + delta, 1);
    this.viewYear = next.getFullYear();
    this.viewMonth = next.getMonth();
    this.render();
  }
  clearAll() {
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
  confirm() {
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
      repeat: this.repeat
    });
    this.close();
  }
};
var FloatingPopup = class {
  constructor(trigger, onClose) {
    this.closed = false;
    this.trigger = trigger;
    this.onClose = onClose;
    this.container = document.body.createDiv({ cls: "sp-todo-dtp sp-dtp-popup" });
    this.container.setCssStyles({ left: "-9999px", top: "-9999px" });
    this.pointerHandler = (event) => {
      const target = event.target;
      if (target && (this.container.contains(target) || this.trigger.contains(target))) return;
      this.close();
    };
    this.keyHandler = (event) => {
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
  position() {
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
  close() {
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
};

// src/captureModal.ts
var CaptureModal = class extends import_obsidian4.Modal {
  constructor(app, plugin, edit = null) {
    var _a, _b, _c, _d;
    super(app);
    this.titleValue = "";
    this.category = "";
    this.scheduledDate = null;
    this.allDay = true;
    this.startTime = "";
    this.endTime = "";
    this.dueDate = null;
    this.dueTime = null;
    this.reminder = null;
    this.reminderOffset = null;
    this.priority = "";
    this.tagsValue = "";
    this.repeat = "";
    this.checked = false;
    this.titleInput = null;
    this.categoryBody = null;
    this.scheduleButton = null;
    this.priorityBody = null;
    this.completeButton = null;
    this.plugin = plugin;
    this.edit = edit;
    if (edit) {
      const parsed = edit.parsed;
      this.titleValue = parsed.title;
      this.category = edit.category;
      this.scheduledDate = parsed.scheduledDate;
      this.startTime = (_a = parsed.scheduledStart) != null ? _a : "";
      this.endTime = (_b = parsed.scheduledEnd) != null ? _b : "";
      this.allDay = !(parsed.scheduledStart || parsed.scheduledEnd);
      this.dueDate = parsed.dueDate;
      this.dueTime = parsed.dueTime;
      this.reminder = parsed.reminder;
      this.priority = parsed.priority;
      this.tagsValue = parsed.tags.join(" ");
      this.repeat = (_c = parsed.repeat) != null ? _c : "";
      this.checked = parsed.checked;
    } else {
      this.category = plugin.settings.defaultCategory || ((_d = plugin.settings.categories[0]) == null ? void 0 : _d.name) || "";
    }
  }
  onOpen() {
    this.modalEl.addClass("sp-todo-modal");
    this.contentEl.addClass("sp-todo-capture");
    this.contentEl.createEl("h3", { text: this.edit ? this.plugin.strings.editTitle : this.plugin.strings.modalTitle });
    this.renderTitleRow();
    this.categoryBody = this.row(this.plugin.strings.fieldCategory);
    this.renderScheduleRow();
    this.priorityBody = this.row(this.plugin.strings.fieldPriority);
    this.renderTagsRow();
    this.renderFooter();
    this.renderCategory();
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
  renderScheduleRow() {
    const body = this.row(this.plugin.strings.fieldScheduled);
    this.scheduleButton = body.createEl("button", { cls: "sp-todo-field-btn" });
    this.scheduleButton.setText(this.summarizeSchedule());
    this.scheduleButton.onclick = () => this.openDateTimePicker();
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
  renderFooter() {
    const s = this.plugin.strings;
    const footer = this.contentEl.createDiv({ cls: "sp-todo-footer" });
    const left = footer.createDiv({ cls: "sp-todo-footer-left" });
    const right = footer.createDiv({ cls: "sp-todo-footer-right" });
    if (this.edit) {
      this.completeButton = left.createEl("button", { text: this.checked ? s.markIncomplete : s.markComplete });
      this.completeButton.onclick = () => {
        var _a;
        this.checked = !this.checked;
        (_a = this.completeButton) == null ? void 0 : _a.setText(this.checked ? s.markIncomplete : s.markComplete);
      };
      const del = left.createEl("button", { cls: "mod-warning", text: s.delete });
      del.onclick = () => void this.deleteExisting();
    }
    const cancel = right.createEl("button", { text: s.cancel });
    cancel.onclick = () => this.close();
    const save = right.createEl("button", { cls: "mod-cta", text: s.save });
    save.onclick = () => void this.save();
  }
  repeatLabel(value) {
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
  summarizeSchedule() {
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
    if (this.dueDate) text += " · 📅 " + this.dueDate + (this.dueTime ? " " + this.dueTime : "");
    return text;
  }
  openDateTimePicker() {
    new DateTimePickerModal(
      this.app,
      this.plugin.strings,
      {
        date: this.scheduledDate,
        allDay: this.allDay,
        start: this.startTime || null,
        end: this.endTime || null,
        dueDate: this.dueDate,
        deadlineTime: this.dueTime,
        reminderOffset: this.reminderOffset,
        reminder: this.reminder,
        repeat: this.repeat || null
      },
      {},
      (value) => {
        var _a, _b, _c, _d;
        this.scheduledDate = value.date;
        this.allDay = value.allDay;
        this.startTime = (_a = value.start) != null ? _a : "";
        this.endTime = (_b = value.end) != null ? _b : "";
        this.dueDate = value.dueDate;
        this.dueTime = value.deadlineTime;
        this.reminderOffset = value.reminderOffset;
        this.reminder = value.reminder;
        this.repeat = (_c = value.repeat) != null ? _c : "";
        (_d = this.scheduleButton) == null ? void 0 : _d.setText(this.summarizeSchedule());
      }
    ).open();
  }
  collect() {
    return {
      title: this.titleValue.trim(),
      category: this.category,
      scheduledDate: this.scheduledDate,
      scheduledStart: !this.allDay && this.startTime ? this.startTime : null,
      scheduledEnd: !this.allDay && this.endTime ? this.endTime : null,
      dueDate: this.dueDate,
      dueTime: this.dueTime,
      reminder: this.reminder,
      priority: this.priority,
      tags: parseTags(this.tagsValue),
      repeat: this.repeat || null
    };
  }
  async deleteExisting() {
    if (!this.edit) return;
    const ok = await this.plugin.deleteCapture(this.edit.context);
    if (ok) this.close();
  }
  async save() {
    const data = this.collect();
    if (!data.title) {
      new import_obsidian4.Notice(this.plugin.strings.noticeEmptyTitle);
      return;
    }
    if (!data.category) {
      new import_obsidian4.Notice(this.plugin.strings.noticeNoCategory);
      return;
    }
    const ok = this.edit ? await this.plugin.updateCapture(this.edit.context, data, this.checked) : await this.plugin.saveCapture(data);
    if (ok) this.close();
  }
};

// src/todoPicker.ts
var import_obsidian5 = require("obsidian");
var TodoPickerModal = class extends import_obsidian5.Modal {
  constructor(app, plugin, onPick) {
    super(app);
    this.query = "";
    this.entries = [];
    this.listEl = null;
    this.plugin = plugin;
    this.onPick = onPick;
  }
  onOpen() {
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
  onClose() {
    this.contentEl.empty();
  }
  async load() {
    this.entries = await this.plugin.collectTodos();
    this.renderList();
  }
  renderList() {
    if (!this.listEl) return;
    this.listEl.empty();
    const query = this.query.trim().toLowerCase();
    const filtered = query ? this.entries.filter((entry) => entry.parsed.title.toLowerCase().includes(query)) : this.entries;
    if (filtered.length === 0) {
      this.listEl.createDiv({ cls: "sp-todo-muted", text: this.plugin.strings.pickerEmpty });
      return;
    }
    for (const entry of filtered) {
      const row = this.listEl.createDiv({ cls: "sp-todo-picker-row" });
      row.createSpan({
        cls: entry.parsed.checked ? "sp-todo-picker-check is-done" : "sp-todo-picker-check",
        text: entry.parsed.checked ? "✓" : "○"
      });
      row.createSpan({
        cls: entry.parsed.checked ? "sp-todo-picker-title is-done" : "sp-todo-picker-title",
        text: entry.parsed.title || this.plugin.strings.untitled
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
  metaText(parsed) {
    const parts = [];
    if (parsed.scheduledDate) parts.push("⏳ " + parsed.scheduledDate);
    if (parsed.dueDate) parts.push("📅 " + parsed.dueDate);
    return parts.join("  ");
  }
};

// src/editorAction.ts
var import_state = require("@codemirror/state");
var import_view = require("@codemirror/view");
var import_obsidian6 = require("obsidian");
var SpTodoActionWidget = class extends import_view.WidgetType {
  constructor(lineNumber, onOpen) {
    super();
    this.lineNumber = lineNumber;
    this.onOpen = onOpen;
  }
  eq(other) {
    return other.lineNumber === this.lineNumber;
  }
  toDOM() {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "sp-todo-inline-btn";
    button.setAttribute("aria-label", "SP Todo");
    (0, import_obsidian6.setIcon)(button, "pencil");
    button.onclick = (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.onOpen(this.lineNumber);
    };
    return button;
  }
  ignoreEvent() {
    return true;
  }
};
function buildDecorations(view, onOpen, isEnabled) {
  const builder = new import_state.RangeSetBuilder();
  if (!isEnabled(view)) return builder.finish();
  for (const range of view.visibleRanges) {
    let position = range.from;
    while (position <= range.to) {
      const line = view.state.doc.lineAt(position);
      if (TODO_LINE_RE.test(line.text)) {
        builder.add(
          line.to,
          line.to,
          import_view.Decoration.widget({ widget: new SpTodoActionWidget(line.number - 1, onOpen), side: 1 })
        );
      }
      if (line.to >= range.to) break;
      position = line.to + 1;
    }
  }
  return builder.finish();
}
function createSpTodoActionExtension(onOpen, isEnabled) {
  return import_view.ViewPlugin.fromClass(
    class {
      constructor(view) {
        this.decorations = buildDecorations(view, onOpen, isEnabled);
      }
      update(update) {
        if (update.docChanged || update.viewportChanged) {
          this.decorations = buildDecorations(update.view, onOpen, isEnabled);
        }
      }
    },
    {
      decorations: (value) => value.decorations
    }
  );
}

// src/i18n.ts
var en = {
  lang: "en",
  cmdCapture: "Capture a todo",
  ribbonCapture: "Capture a todo",
  modalTitle: "Capture todo",
  editTitle: "Edit todo",
  fieldTitle: "Title",
  titlePlaceholder: "What needs doing?",
  fieldCategory: "Category",
  noCategory: "No categories configured — add one in the plugin settings.",
  fieldScheduled: "Set time",
  chipToday: "Today",
  chipTomorrow: "Tomorrow",
  chipDayAfter: "In 2 days",
  chipNextMonday: "Next Mon",
  chipPickDate: "Pick…",
  chipClear: "Clear",
  fieldTime: "Time",
  fieldStart: "Start",
  fieldEnd: "End",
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
  weekdays: ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"],
  pickerTitle: "Edit a todo",
  pickerSearchPlaceholder: "Search todos…",
  pickerEmpty: "No todos found.",
  pickerLoading: "Loading…",
  untitled: "(untitled)",
  markComplete: "Mark complete",
  markIncomplete: "Mark incomplete",
  delete: "Delete",
  noticeDeleted: "Todo deleted.",
  noticeUpdated: "Todo updated.",
  noticeLineChanged: "The line changed elsewhere; nothing was written.",
  cmdEditPicker: "Edit a todo…",
  cmdEditCurrent: "Edit the todo on this line",
  pickerDateTitle: "Set date",
  tabDate: "By day",
  tabTimeBlock: "By time",
  quickToday: "Today",
  quickTomorrow: "Tomorrow",
  quickDayAfter: "In 2 days",
  quickNextWeek: "In 7 days",
  quickTonight: "Tonight",
  clear: "Clear",
  confirm: "OK",
  expand: "Expand",
  collapse: "Collapse",
  reminderAtTime: "On time",
  reminderLabel: (minutes) => minutes === 0 ? "On time" : minutes % 1440 === 0 ? `${minutes / 1440}d before` : minutes % 60 === 0 ? `${minutes / 60}h before` : `${minutes}m before`,
  custom: "Custom",
  workday: "Weekdays",
  holiday: "Holidays",
  ebbinghaus: "Ebbinghaus",
  notSupported: "Not supported yet",
  monthLabel: (year, month1) => {
    var _a;
    const names = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    return `${(_a = names[month1 - 1]) != null ? _a : ""} ${year}`;
  },
  scheduleUnset: "Not set"
};
var zh = {
  lang: "zh",
  cmdCapture: "捕捉待办",
  ribbonCapture: "捕捉待办",
  modalTitle: "捕捉待办",
  editTitle: "编辑待办",
  fieldTitle: "标题",
  titlePlaceholder: "要做什么？",
  fieldCategory: "分类",
  noCategory: "尚未配置分类——请在插件设置里添加。",
  fieldScheduled: "设置时间",
  chipToday: "今天",
  chipTomorrow: "明天",
  chipDayAfter: "后天",
  chipNextMonday: "下周一",
  chipPickDate: "选择…",
  chipClear: "清除",
  fieldTime: "时间",
  fieldStart: "开始",
  fieldEnd: "结束",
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
  weekdays: ["日", "一", "二", "三", "四", "五", "六"],
  pickerTitle: "编辑待办",
  pickerSearchPlaceholder: "搜索待办…",
  pickerEmpty: "没有找到待办。",
  pickerLoading: "加载中…",
  untitled: "（无标题）",
  markComplete: "标记完成",
  markIncomplete: "取消完成",
  delete: "删除",
  noticeDeleted: "已删除待办。",
  noticeUpdated: "已更新待办。",
  noticeLineChanged: "该行已在别处变化，未写入。",
  cmdEditPicker: "编辑待办…",
  cmdEditCurrent: "编辑当前行的待办",
  pickerDateTitle: "设置日期",
  tabDate: "按日",
  tabTimeBlock: "按点",
  quickToday: "今天",
  quickTomorrow: "明天",
  quickDayAfter: "后天",
  quickNextWeek: "下周",
  quickTonight: "今晚",
  clear: "清除",
  confirm: "确定",
  expand: "展开",
  collapse: "收起",
  reminderAtTime: "准时",
  reminderLabel: (minutes) => minutes === 0 ? "准时" : minutes % 1440 === 0 ? `提前${minutes / 1440}天` : minutes % 60 === 0 ? `提前${minutes / 60}小时` : `提前${minutes}分`,
  custom: "自定义",
  workday: "工作日",
  holiday: "节假日",
  ebbinghaus: "艾宾浩斯记忆法",
  notSupported: "暂不支持",
  monthLabel: (year, month1) => `${year}年${month1}月`,
  scheduleUnset: "未设置"
};
function getStrings(lang) {
  return lang === "zh" ? zh : en;
}
function detectLang(locale) {
  return locale.toLowerCase().startsWith("zh") ? "zh" : "en";
}

// src/main.ts
var SpTodoPlugin = class extends import_obsidian7.Plugin {
  constructor() {
    super(...arguments);
    this.settings = DEFAULT_SETTINGS;
    this.strings = getStrings("en");
  }
  async onload() {
    await this.loadSettings();
    this.strings = getStrings(detectLang(import_obsidian7.moment.locale() || "en"));
    this.addSettingTab(new SpTodoSettingTab(this.app, this));
    this.addRibbonIcon("list-plus", this.strings.ribbonCapture, () => this.openCapture());
    this.addCommand({
      id: "capture-todo",
      name: this.strings.cmdCapture,
      callback: () => this.openCapture()
    });
    this.addCommand({
      id: "edit-todo-picker",
      name: this.strings.cmdEditPicker,
      callback: () => this.openPicker()
    });
    this.addCommand({
      id: "edit-current-todo",
      name: this.strings.cmdEditCurrent,
      editorCallback: (editor) => this.openEditForLine(editor.getCursor().line)
    });
    this.registerEditorExtension(
      createSpTodoActionExtension(
        (lineNumber) => this.openEditForLine(lineNumber),
        (view) => {
          var _a;
          const info = view.state.field(import_obsidian7.editorInfoField, false);
          const path = (_a = info == null ? void 0 : info.file) == null ? void 0 : _a.path;
          return !!path && this.isInCategoryFolder(path);
        }
      )
    );
  }
  openCapture() {
    new CaptureModal(this.app, this).open();
  }
  openPicker() {
    new TodoPickerModal(this.app, this, (entry) => {
      const context = {
        filePath: entry.file.path,
        lineNumber: entry.lineNumber,
        originalLine: entry.originalLine,
        prefix: entry.parsed.prefix,
        checked: entry.parsed.checked
      };
      new CaptureModal(this.app, this, { context, parsed: entry.parsed, category: entry.category }).open();
    }).open();
  }
  openEditForLine(lineNumber) {
    var _a, _b, _c, _d;
    const view = this.app.workspace.getActiveViewOfType(import_obsidian7.MarkdownView);
    const file = view == null ? void 0 : view.file;
    if (!view || !file) return;
    const line = view.editor.getLine(lineNumber);
    const parsed = parseCaptureLine(line);
    if (!parsed) return;
    const category = (_d = (_c = (_a = this.categoryNameForPath(file.path)) != null ? _a : this.settings.defaultCategory) != null ? _c : (_b = this.settings.categories[0]) == null ? void 0 : _b.name) != null ? _d : "";
    const context = {
      filePath: file.path,
      lineNumber,
      originalLine: line,
      prefix: parsed.prefix,
      checked: parsed.checked
    };
    new CaptureModal(this.app, this, { context, parsed, category }).open();
  }
  /** Every todo across the configured category files. */
  async collectTodos() {
    const entries = [];
    for (const category of this.settings.categories) {
      if (!category.name) continue;
      const path = this.resolveTargetPath(category.name);
      const file = this.app.vault.getAbstractFileByPath(path);
      if (!(file instanceof import_obsidian7.TFile)) continue;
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
  /** Appends a new captured todo and returns true on success. */
  async saveCapture(data) {
    try {
      const path = this.resolveTargetPath(data.category);
      const line = formatCaptureLine(data);
      const file = await appendTodoLine(this.app, path, line);
      new import_obsidian7.Notice(this.strings.noticeSaved(file.basename));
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
  async updateCapture(context, data, checked) {
    try {
      const newLine = formatCaptureWithPrefix(context.prefix, checked, data);
      const targetPath = this.resolveTargetPath(data.category);
      if ((0, import_obsidian7.normalizePath)(targetPath) === (0, import_obsidian7.normalizePath)(context.filePath)) {
        const file = this.app.vault.getAbstractFileByPath(context.filePath);
        if (!(file instanceof import_obsidian7.TFile)) throw new Error("file missing");
        const content = await this.app.vault.read(file);
        const next = replaceLine(
          content,
          { lineNumber: context.lineNumber, originalLine: context.originalLine },
          newLine
        );
        if (next === null) {
          new import_obsidian7.Notice(this.strings.noticeLineChanged);
          return false;
        }
        await this.app.vault.modify(file, next);
      } else {
        const removed = await this.removeLineByRef(context);
        if (!removed) {
          new import_obsidian7.Notice(this.strings.noticeLineChanged);
          return false;
        }
        await appendTodoLine(this.app, targetPath, newLine);
      }
      new import_obsidian7.Notice(this.strings.noticeUpdated);
      return true;
    } catch (error) {
      this.notifyError(error);
      return false;
    }
  }
  async deleteCapture(context) {
    const removed = await this.removeLineByRef(context);
    new import_obsidian7.Notice(removed ? this.strings.noticeDeleted : this.strings.noticeLineChanged);
    return removed;
  }
  async removeLineByRef(context) {
    const file = this.app.vault.getAbstractFileByPath(context.filePath);
    if (!(file instanceof import_obsidian7.TFile)) return false;
    const content = await this.app.vault.read(file);
    const next = deleteLine(content, { lineNumber: context.lineNumber, originalLine: context.originalLine });
    if (next === null) return false;
    await this.app.vault.modify(file, next);
    return true;
  }
  resolveTargetPath(categoryName) {
    const category = this.settings.categories.find((item) => item.name === categoryName);
    const fileName = category ? category.file || category.name : categoryName;
    return resolveCategoryPath(this.settings.folder, fileName);
  }
  categoryNameForPath(path) {
    for (const category of this.settings.categories) {
      const categoryPath = resolveCategoryPath(this.settings.folder, category.file || category.name);
      if ((0, import_obsidian7.normalizePath)(categoryPath) === (0, import_obsidian7.normalizePath)(path)) return category.name;
    }
    return null;
  }
  isInCategoryFolder(path) {
    const folder = (this.settings.folder || "").replace(/^\/+|\/+$/g, "");
    if (!folder) return false;
    const normalized = (0, import_obsidian7.normalizePath)(path);
    return normalized === folder || normalized.startsWith(folder + "/");
  }
  async revealFile(file) {
    const leaf = this.app.workspace.getLeaf(false);
    await leaf.openFile(file);
    const view = this.app.workspace.getActiveViewOfType(import_obsidian7.MarkdownView);
    if (view) {
      const editor = view.editor;
      const lastLine = editor.lineCount() - 1;
      editor.setCursor({ line: lastLine, ch: editor.getLine(lastLine).length });
      editor.scrollIntoView({ from: { line: lastLine, ch: 0 }, to: { line: lastLine, ch: 0 } }, true);
    }
  }
  notifyError(error) {
    const message = error instanceof Error ? error.message : String(error);
    new import_obsidian7.Notice(`SP Todo: ${message}`);
  }
};
