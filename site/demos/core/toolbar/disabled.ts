import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Toolbar, ToolbarDivider, ToolbarToggleGroup, ToolbarToggleItem } from "mantine-effect"
import {
  TextAlignCenterBoldIcon,
  TextAlignLeftBoldIcon,
  TextAlignRightBoldIcon,
  TextBBoldIcon,
  TextItalicBoldIcon,
  TextUnderlineBoldIcon
} from "#icons"

// The kit needs the toggles up front. A toggle's `disabled`, and its group's
// (Mantine's `disabled` on a ToggleGroup), go in these entries
const items = [
  { value: "bold" },
  { value: "italic", disabled: true },
  { value: "underline" },
  { value: "left", group: "alignment" },
  { value: "center", group: "alignment" },
  { value: "right", group: "alignment" }
]

const groups = [{ value: "alignment", disabled: true }]

const Msg = UiSchema.TaggedEnum({
  ToggledFormatting: { formatting: Schema.Array(Schema.String) },
  PickedAlignment: { alignment: Schema.NullOr(Schema.String) }
})

export const Demo = Html.component({
  name: "ToolbarDisabledDemo",
  model: Schema.Struct({ formatting: Schema.Array(Schema.String), alignment: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ formatting: [], alignment: "left" }),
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
    return Toolbar(h, {
      items,
      groups,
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
  }
})
