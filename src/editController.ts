/** Pure text helpers for editing a single todo line in place. */

export interface LineRef {
	/** Line number captured when the edit dialog opened (0-based). */
	lineNumber: number;
	/** The exact line text captured when the dialog opened. */
	originalLine: string;
}

interface SplitText {
	lines: string[];
	eol: string;
	trailing: boolean;
}

export function splitText(text: string): SplitText {
	const eol = text.includes("\r\n") ? "\r\n" : "\n";
	const trailing = text.endsWith(eol);
	const lines = text.split(eol);
	if (trailing) lines.pop();
	return { lines, eol, trailing };
}

export function joinText(split: SplitText): string {
	return split.lines.join(split.eol) + (split.trailing ? split.eol : "");
}

/**
 * Locates `ref` in `lines`: prefers the recorded line number, and falls back to
 * the first line with identical text. Returns -1 when it cannot be found.
 */
export function findLineIndex(lines: string[], ref: LineRef): number {
	if (ref.lineNumber >= 0 && ref.lineNumber < lines.length && lines[ref.lineNumber] === ref.originalLine) {
		return ref.lineNumber;
	}
	return lines.indexOf(ref.originalLine);
}

/** Replaces the referenced line. Returns null when the line is gone. */
export function replaceLine(text: string, ref: LineRef, newLine: string): string | null {
	const split = splitText(text);
	const index = findLineIndex(split.lines, ref);
	if (index === -1) return null;
	split.lines[index] = newLine;
	return joinText(split);
}

/** Deletes the referenced line. Returns null when the line is gone. */
export function deleteLine(text: string, ref: LineRef): string | null {
	const split = splitText(text);
	const index = findLineIndex(split.lines, ref);
	if (index === -1) return null;
	split.lines.splice(index, 1);
	return joinText(split);
}
