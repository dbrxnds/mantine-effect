import type { Html } from "@effect/ui/html"
import { Toolbar, ToolbarDivider, ToolbarToggle } from "mantine-effect"
import { TextBBoldIcon, TextItalicBoldIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) =>
  Toolbar(h, {
    items: [{ value: "bold" }, { value: "italic" }, { value: "save" }, { value: "cancel" }],
    children: (toolbar) => [
      ToolbarToggle(h, { toolbar, value: "bold", "aria-label": "Bold" }).children(TextBBoldIcon(h, { size: "100%" })),
      ToolbarToggle(h, { toolbar, value: "italic", "aria-label": "Italic" }).children(
        TextItalicBoldIcon(h, { size: "100%" })
      ),
      ToolbarDivider(h, { toolbar }),
      ToolbarToggle(h, { toolbar, value: "save", autoWidth: true }).children("Save"),
      ToolbarToggle(h, { toolbar, value: "cancel", autoWidth: true }).children("Cancel")
    ]
  })
