import { App, normalizePath, TFile } from "obsidian";

/** Builds the note path for a category: `<folder>/<file>.md`. */
export function resolveCategoryPath(folder: string, file: string): string {
	const cleanFolder = (folder || "").replace(/^\/+|\/+$/g, "");
	const cleanFile = (file || "").replace(/^\/+|\/+$/g, "").replace(/\.md$/i, "");
	const name = cleanFile || "Todo";
	return normalizePath(cleanFolder ? `${cleanFolder}/${name}.md` : `${name}.md`);
}

/** Creates every missing folder along `folder`. */
export async function ensureFolder(app: App, folder: string): Promise<void> {
	const clean = (folder || "").replace(/^\/+|\/+$/g, "");
	if (!clean) return;
	const parts = normalizePath(clean).split("/").filter((part) => part && part !== ".");
	let current = "";
	for (const part of parts) {
		current = current ? `${current}/${part}` : part;
		const path = normalizePath(current);
		if (!app.vault.getAbstractFileByPath(path)) {
			try {
				await app.vault.createFolder(path);
			} catch (error) {
				// Folder may have been created concurrently; ignore that case.
				if (!app.vault.getAbstractFileByPath(path)) throw error;
			}
		}
	}
}

async function appendToFile(app: App, file: TFile, line: string): Promise<TFile> {
	const content = await app.vault.read(file);
	const prefix = content.length > 0 && !content.endsWith("\n") ? "\n" : "";
	await app.vault.modify(file, content + prefix + line + "\n");
	return file;
}

/**
 * Appends `line` to the note at `path`, creating the file (and its folder)
 * when missing. Always leaves a trailing newline.
 */
export async function appendTodoLine(app: App, path: string, line: string): Promise<TFile> {
	const normalized = normalizePath(path);
	const folder = normalized.split("/").slice(0, -1).join("/");
	await ensureFolder(app, folder);

	const existing = app.vault.getAbstractFileByPath(normalized);
	if (existing instanceof TFile) {
		return appendToFile(app, existing, line);
	}

	try {
		return await app.vault.create(normalized, line + "\n");
	} catch (error) {
		const retry = app.vault.getAbstractFileByPath(normalized);
		if (retry instanceof TFile) return appendToFile(app, retry, line);
		throw error;
	}
}
