import { Extension, RangeSetBuilder } from "@codemirror/state";
import { Decoration, DecorationSet, EditorView, ViewPlugin, ViewUpdate, WidgetType } from "@codemirror/view";
import { setIcon } from "obsidian";
import { TODO_LINE_RE } from "./format";

/** A small pencil button rendered at the end of a todo line. */
class SpTodoActionWidget extends WidgetType {
	constructor(
		private readonly lineNumber: number,
		private readonly onOpen: (lineNumber: number) => void
	) {
		super();
	}

	eq(other: SpTodoActionWidget): boolean {
		return other.lineNumber === this.lineNumber;
	}

	toDOM(): HTMLElement {
		const button = document.createElement("button");
		button.type = "button";
		button.className = "sp-todo-inline-btn";
		button.setAttribute("aria-label", "SP Todo");
		setIcon(button, "pencil");
		button.onclick = (event) => {
			event.preventDefault();
			event.stopPropagation();
			this.onOpen(this.lineNumber);
		};
		return button;
	}

	ignoreEvent(): boolean {
		return true;
	}
}

function buildDecorations(
	view: EditorView,
	onOpen: (lineNumber: number) => void,
	isEnabled: (view: EditorView) => boolean
): DecorationSet {
	const builder = new RangeSetBuilder<Decoration>();
	if (!isEnabled(view)) return builder.finish();
	for (const range of view.visibleRanges) {
		let position = range.from;
		while (position <= range.to) {
			const line = view.state.doc.lineAt(position);
			if (TODO_LINE_RE.test(line.text)) {
				builder.add(
					line.to,
					line.to,
					Decoration.widget({ widget: new SpTodoActionWidget(line.number - 1, onOpen), side: 1 })
				);
			}
			if (line.to >= range.to) break;
			position = line.to + 1;
		}
	}
	return builder.finish();
}

/** Renders the edit button on todo lines, when `isEnabled` allows it. */
export function createSpTodoActionExtension(
	onOpen: (lineNumber: number) => void,
	isEnabled: (view: EditorView) => boolean
): Extension {
	return ViewPlugin.fromClass(
		class {
			decorations: DecorationSet;
			constructor(view: EditorView) {
				this.decorations = buildDecorations(view, onOpen, isEnabled);
			}
			update(update: ViewUpdate) {
				if (update.docChanged || update.viewportChanged) {
					this.decorations = buildDecorations(update.view, onOpen, isEnabled);
				}
			}
		},
		{
			decorations: (value: { decorations: DecorationSet }) => value.decorations,
		}
	);
}
