import { strict as assert } from "assert";
import { formatCaptureLine, parseTags } from "../src/format";
import { CaptureData } from "../src/types";

function base(overrides: Partial<CaptureData> = {}): CaptureData {
	return {
		title: "写点东西",
		category: "收集箱",
		scheduledDate: null,
		scheduledStart: null,
		scheduledEnd: null,
		dueDate: null,
		reminder: null,
		priority: "",
		tags: [],
		repeat: null,
		...overrides,
	};
}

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

console.log("format tests passed");
