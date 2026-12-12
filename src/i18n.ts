export type Lang = "en" | "zh";

export interface SpTodoStrings {
	lang: "en" | "zh";
	cmdCapture: string;
	ribbonCapture: string;
	modalTitle: string;
	editTitle: string;
	fieldTitle: string;
	titlePlaceholder: string;
	fieldCategory: string;
	noCategory: string;
	fieldScheduled: string;
	chipToday: string;
	chipTomorrow: string;
	chipDayAfter: string;
	chipNextMonday: string;
	chipPickDate: string;
	chipClear: string;
	fieldTime: string;
	fieldStart: string;
	fieldEnd: string;
	timeAllDay: string;
	fieldDue: string;
	dueNone: string;
	duePick: string;
	fieldReminder: string;
	reminderNone: string;
	reminderBefore: (minutes: number) => string;
	reminderHint: string;
	fieldPriority: string;
	priorityNone: string;
	priorityLow: string;
	priorityMedium: string;
	priorityHigh: string;
	fieldTags: string;
	tagsPlaceholder: string;
	fieldRepeat: string;
	repeatNone: string;
	repeatDaily: string;
	repeatWeekly: string;
	repeatMonthly: string;
	repeatYearly: string;
	save: string;
	cancel: string;
	noticeSaved: (file: string) => string;
	noticeEmptyTitle: string;
	noticeNoCategory: string;
	settingsHeadingGeneral: string;
	settingFolderName: string;
	settingFolderDesc: string;
	settingCategoriesName: string;
	settingCategoriesDesc: string;
	settingCategoryNamePlaceholder: string;
	settingCategoryFilePlaceholder: string;
	settingAddCategory: string;
	settingRemoveCategory: string;
	settingDefaultCategoryName: string;
	settingDefaultCategoryDesc: string;
	settingReminderPresetsName: string;
	settingReminderPresetsDesc: string;
	settingOpenAfterName: string;
	settingOpenAfterDesc: string;
	calendarToday: string;
	calendarPrev: string;
	calendarNext: string;
	weekdays: string[];
	pickerTitle: string;
	pickerSearchPlaceholder: string;
	pickerEmpty: string;
	pickerLoading: string;
	untitled: string;
	markComplete: string;
	markIncomplete: string;
	delete: string;
	noticeDeleted: string;
	noticeUpdated: string;
	noticeLineChanged: string;
	cmdEditPicker: string;
	cmdEditCurrent: string;
	pickerDateTitle: string;
	tabDate: string;
	tabTimeBlock: string;
	quickToday: string;
	quickTomorrow: string;
	quickDayAfter: string;
	quickNextWeek: string;
	quickTonight: string;
	clear: string;
	confirm: string;
	expand: string;
	collapse: string;
	reminderAtTime: string;
	reminderLabel: (minutes: number) => string;
	custom: string;
	workday: string;
	holiday: string;
	ebbinghaus: string;
	notSupported: string;
	monthLabel: (year: number, month1: number) => string;
	scheduleUnset: string;
}

const en: SpTodoStrings = {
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
	reminderLabel: (minutes) =>
		minutes === 0
			? "On time"
			: minutes % 1440 === 0
				? `${minutes / 1440}d before`
				: minutes % 60 === 0
					? `${minutes / 60}h before`
					: `${minutes}m before`,
	custom: "Custom",
	workday: "Weekdays",
	holiday: "Holidays",
	ebbinghaus: "Ebbinghaus",
	notSupported: "Not supported yet",
	monthLabel: (year, month1) => {
		const names = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
		return `${names[month1 - 1] ?? ""} ${year}`;
	},
	scheduleUnset: "Not set",
};

const zh: SpTodoStrings = {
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
	reminderLabel: (minutes) =>
		minutes === 0
			? "准时"
			: minutes % 1440 === 0
				? `提前${minutes / 1440}天`
				: minutes % 60 === 0
					? `提前${minutes / 60}小时`
					: `提前${minutes}分`,
	custom: "自定义",
	workday: "工作日",
	holiday: "节假日",
	ebbinghaus: "艾宾浩斯记忆法",
	notSupported: "暂不支持",
	monthLabel: (year, month1) => `${year}年${month1}月`,
	scheduleUnset: "未设置",
};

export function getStrings(lang: Lang): SpTodoStrings {
	return lang === "zh" ? zh : en;
}

/** Detects the UI language from Obsidian's moment locale. */
export function detectLang(locale: string): Lang {
	return locale.toLowerCase().startsWith("zh") ? "zh" : "en";
}
