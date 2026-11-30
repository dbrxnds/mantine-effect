import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Stack, Toolbar, ToolbarDivider, ToolbarToggleGroup, ToolbarToggleItem } from "mantine-effect"
import {
  TextAlignCenterBoldIcon,
  TextAlignLeftBoldIcon,
  TextAlignRightBoldIcon,
  TextBBoldIcon,
  TextItalicBoldIcon,
  TextUnderlineBoldIcon
} from "#icons"

// The kit needs the toggles up front: every toggle's value, in order.
// The two toolbars share the Model's values, as one document would
const items = [
  { value: "bold" },
  { value: "italic" },
  { value: "underline" },
  { value: "left" },
  { value: "center" },
  { value: "right" }
]

const Msg = UiSchema.TaggedEnum({
  ToggledFormatting: { formatting: Schema.Array(Schema.String) },
  PickedAlignment: { alignment: Schema.NullOr(Schema.String) }
})

export const Demo = Html.component({
  name: "ToolbarAutoContrastDemo",
  model: Schema.Struct({ formatting: Schema.Array(Schema.String), alignment: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ formatting: ["bold"], alignment: "left" }),
  update: {
    ToggledFormatting: ($, { formatting }) => $.evolve({ formatting }),
    PickedAlignment: ($, { alignment }) => $.evolve({ alignment })
  },
  view: (h, model) => {
    const formatting = {
      type: "multiple" as const,
      value: model.formatting,
      onChange: (formatting: ReadonlyArray<string>) => Msg.ToggledFormatting({ formatting })
    }
    const alignment = {
      type: "single" as const,
      value: model.alignment,
      onChange: (alignment: string | null) => Msg.PickedAlignment({ alignment })
    }
    const formattingToolbar = (key: string, autoContrast: boolean) =>
      Toolbar(h, {
        key,
        autoContrast,
        variant: "filled",
        color: "lime.4",
        items,
        children: (toolbar) => [
          ToolbarToggleGroup(h, { toolbar, group: formatting }).children(
            ToolbarToggleItem(h, { toolbar, group: formatting, value: "bold", "aria-label": "Bold" }).children(
              TextBBoldIcon(h, { size: "100%" })
            ),
            ToolbarToggleItem(h, { toolbar, group: formatting, value: "italic", "aria-label": "Italic" }).children(
              TextItalicBoldIcon(h, { size: "100%" })
            ),
            ToolbarToggleItem(h, { toolbar, group: formatting, value: "underline", "aria-label": "Underline" }).children(
              TextUnderlineBoldIcon(h, { size: "100%" })
            )
          ),
          ToolbarDivider(h, { toolbar }),
          ToolbarToggleGroup(h, { toolbar, group: alignment }).children(
            ToolbarToggleItem(h, { toolbar, group: alignment, value: "left", "aria-label": "Align left" }).children(
              TextAlignLeftBoldIcon(h, { size: "100%" })
            ),
            ToolbarToggleItem(h, { toolbar, group: alignment, value: "center", "aria-label": "Align center" }).children(
              TextAlignCenterBoldIcon(h, { size: "100%" })
            ),
            ToolbarToggleItem(h, { toolbar, group: alignment, value: "right", "aria-label": "Align right" }).children(
              TextAlignRightBoldIcon(h, { size: "100%" })
            )
          )
        ]
      })
    return Stack(h).children(formattingToolbar("default", false), formattingToolbar("auto-contrast", true))
  }
})

export const meta = { centered: true }
