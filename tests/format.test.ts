import { strict as assert } from "assert";
import { formatCaptureLine, formatCaptureWithPrefix, parseCaptureLine, parseTags } from "../src/format";
import { deleteLine, replaceLine } from "../src/editController";
import { CaptureData } from "../src/types";

function base(overrides: Partial<CaptureData> = {}): CaptureData {
	return {
		title: "写点东西",
		category: "收集箱",
		scheduledDate: null,
		scheduledStart: null,
		scheduledEnd: null,
		dueDate: null,
		dueTime: null,
		reminder: null,
		priority: "",
		tags: [],
		repeat: null,
		...overrides,
	};
}

// --- formatting ---
assert.equal(formatCaptureLine(base()), "- [ ] 写点东西");
assert.equal(
	formatCaptureLine(base({ scheduledDate: "2026-12-13", scheduledStart: "09:00", scheduledEnd: "10:30" })),
	"- [ ] 写点东西 ⏳ 2026-12-13 [09:00-10:30]"
);
assert.equal(
	formatCaptureLine(base({ scheduledDate: "2026-12-13", scheduledStart: "09:00" })),
	"- [ ] 写点东西 ⏳ 2026-12-13 09:00"
);
assert.equal(
	formatCaptureLine(
		base({
			dueDate: "2026-12-15",
			reminder: "2026-12-13 08:30",
			priority: "⏫",
			tags: ["#a", "b"],
			repeat: "every week",
		})
	),
	"- [ ] 写点东西 📅 2026-12-15 ⏰ 2026-12-13 08:30 ⏫ #a #b 🔁 every week"
);
assert.deepEqual(parseTags("  #a  b, c ， d "), ["a", "b", "c", "d"]);

assert.equal(
	formatCaptureLine(base({ dueDate: "2026-12-15", dueTime: "18:00" })),
	"- [ ] 写点东西 📅 2026-12-15 18:00"
);

// --- parsing ---
const full = "- [ ] 写点东西 ⏳ 2026-12-13 [09:00-10:30] 📅 2026-12-15 ⏰ 2026-12-13 08:30 ⏫ #a #b 🔁 every week";
const parsed = parseCaptureLine(full);
assert.ok(parsed);
assert.equal(parsed.title, "写点东西");
assert.equal(parsed.prefix, "- ");
assert.equal(parsed.checked, false);
assert.equal(parsed.scheduledDate, "2026-12-13");
assert.equal(parsed.scheduledStart, "09:00");
assert.equal(parsed.scheduledEnd, "10:30");
assert.equal(parsed.dueDate, "2026-12-15");
assert.equal(parsed.reminder, "2026-12-13 08:30");
assert.equal(parsed.priority, "⏫");
assert.deepEqual(parsed.tags, ["a", "b"]);
assert.equal(parsed.repeat, "every week");

// round trip
assert.equal(
	formatCaptureLine({
		title: parsed.title,
		category: "x",
		scheduledDate: parsed.scheduledDate,
		scheduledStart: parsed.scheduledStart,
		scheduledEnd: parsed.scheduledEnd,
		dueDate: parsed.dueDate,
		dueTime: parsed.dueTime,
		reminder: parsed.reminder,
		priority: parsed.priority,
		tags: parsed.tags,
		repeat: parsed.repeat,
	}),
	full
);

const indented = parseCaptureLine("  - [x] Task ⏳ 2026-12-13");
assert.ok(indented);
assert.equal(indented.prefix, "  - ");
assert.equal(indented.checked, true);
assert.equal(indented.title, "Task");
assert.equal(indented.scheduledDate, "2026-12-13");

// prefix + checkbox are preserved on rewrite
assert.equal(
	formatCaptureWithPrefix("  - ", true, base({ title: "Task", scheduledDate: "2026-12-13" })),
	"  - [x] Task ⏳ 2026-12-13"
);

// --- in-place editing ---
const text = "line1\n- [ ] a\nline3";
assert.equal(replaceLine(text, { lineNumber: 1, originalLine: "- [ ] a" }, "- [x] a"), "line1\n- [x] a\nline3");
assert.equal(replaceLine(text, { lineNumber: 9, originalLine: "- [ ] a" }, "- [x] a"), "line1\n- [x] a\nline3");
assert.equal(deleteLine(text, { lineNumber: 1, originalLine: "- [ ] a" }), "line1\nline3");
assert.equal(replaceLine(text, { lineNumber: 1, originalLine: "- [ ] missing" }, "x"), null);
assert.equal(deleteLine(text, { lineNumber: 1, originalLine: "- [ ] missing" }), null);

console.log("format tests passed");
