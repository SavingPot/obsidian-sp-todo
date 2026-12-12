import { App, PluginSettingTab, Setting } from "obsidian";
import type SpTodoPlugin from "./main";

export class SpTodoSettingTab extends PluginSettingTab {
	private readonly plugin: SpTodoPlugin;

	constructor(app: App, plugin: SpTodoPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		const s = this.plugin.strings;
		containerEl.empty();

		new Setting(containerEl).setName(s.settingsHeadingGeneral).setHeading();

		new Setting(containerEl)
			.setName(s.settingFolderName)
			.setDesc(s.settingFolderDesc)
			.addText((text) =>
				text.setPlaceholder("01日记/待办").setValue(this.plugin.settings.folder).onChange(async (value) => {
					this.plugin.settings.folder = value.trim();
					await this.plugin.saveSettings();
				})
			);

		containerEl.createEl("h4", { text: s.settingCategoriesName });
		containerEl.createDiv({ cls: "setting-item-description", text: s.settingCategoriesDesc });

		this.plugin.settings.categories.forEach((category, index) => {
			const setting = new Setting(containerEl);
			setting.addText((text) =>
				text.setPlaceholder(s.settingCategoryNamePlaceholder).setValue(category.name).onChange(async (value) => {
					category.name = value.trim();
					await this.plugin.saveSettings();
				})
			);
			setting.addText((text) =>
				text.setPlaceholder(s.settingCategoryFilePlaceholder).setValue(category.file).onChange(async (value) => {
					category.file = value.trim();
					await this.plugin.saveSettings();
				})
			);
			setting.addExtraButton((button) =>
				button
					.setIcon("trash")
					.setTooltip(s.settingRemoveCategory)
					.onClick(async () => {
						this.plugin.settings.categories.splice(index, 1);
						await this.plugin.saveSettings();
						this.display();
					})
			);
		});

		new Setting(containerEl).addButton((button) =>
			button.setButtonText(s.settingAddCategory).onClick(async () => {
				this.plugin.settings.categories.push({ name: "", file: "" });
				await this.plugin.saveSettings();
				this.display();
			})
		);

		const categoryNames = this.plugin.settings.categories.map((category) => category.name).filter((name) => name.length > 0);
		new Setting(containerEl)
			.setName(s.settingDefaultCategoryName)
			.setDesc(s.settingDefaultCategoryDesc)
			.addDropdown((dropdown) => {
				if (categoryNames.length === 0) {
					dropdown.addOption("", s.noCategory);
				}
				for (const name of categoryNames) {
					dropdown.addOption(name, name);
				}
				const current = categoryNames.includes(this.plugin.settings.defaultCategory)
					? this.plugin.settings.defaultCategory
					: categoryNames[0] ?? "";
				dropdown.setValue(current);
				dropdown.onChange(async (value) => {
					this.plugin.settings.defaultCategory = value;
					await this.plugin.saveSettings();
				});
			});

		new Setting(containerEl)
			.setName(s.settingReminderPresetsName)
			.setDesc(s.settingReminderPresetsDesc)
			.addText((text) =>
				text.setValue(this.plugin.settings.reminderPresets.join(", ")).onChange(async (value) => {
					const presets = value
						.split(/[\s,，]+/)
						.map((part) => Number.parseInt(part, 10))
						.filter((n) => Number.isFinite(n) && n > 0);
					this.plugin.settings.reminderPresets = presets;
					await this.plugin.saveSettings();
				})
			);

		new Setting(containerEl)
			.setName(s.settingOpenAfterName)
			.setDesc(s.settingOpenAfterDesc)
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.openAfterCapture).onChange(async (value) => {
					this.plugin.settings.openAfterCapture = value;
					await this.plugin.saveSettings();
				})
			);
	}
}
