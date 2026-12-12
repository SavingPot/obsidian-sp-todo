/** Small, dependency-free local-date helpers. */

export function pad2(n: number): string {
	return String(n).padStart(2, "0");
}

/** Local date as YYYY-MM-DD. */
export function toDateString(d: Date): string {
	return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function todayString(): string {
	return toDateString(new Date());
}

/** Parses YYYY-MM-DD into a local Date, or null. */
export function parseDateString(value: string | null | undefined): Date | null {
	if (!value) return null;
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
	if (!match) return null;
	const year = Number(match[1]);
	const month = Number(match[2]) - 1;
	const day = Number(match[3]);
	const date = new Date(year, month, day);
	return date.getMonth() === month && date.getDate() === day ? date : null;
}

/** Midnight-anchored copy with `days` added. */
export function addDays(base: Date, days: number): Date {
	const copy = new Date(base.getFullYear(), base.getMonth(), base.getDate());
	copy.setDate(copy.getDate() + days);
	return copy;
}

/** The upcoming Monday (strictly after today). */
export function nextMonday(base: Date): Date {
	const copy = new Date(base.getFullYear(), base.getMonth(), base.getDate());
	const delta = ((8 - copy.getDay()) % 7) || 7;
	copy.setDate(copy.getDate() + delta);
	return copy;
}

/** Adds `minutes` to a "YYYY-MM-DD" + "HH:mm" pair, returning YYYY-MM-DD HH:mm. */
export function shiftDateTime(date: string, time: string, minutes: number): string | null {
	const day = parseDateString(date);
	if (!day) return null;
	const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
	if (!match) return null;
	const dt = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Number(match[1]), Number(match[2]));
	dt.setMinutes(dt.getMinutes() + minutes);
	return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())} ${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
}

/** Formats a Date as "YYYY-MM-DD HH:mm". */
export function toDateTimeString(d: Date): string {
	return `${toDateString(d)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
