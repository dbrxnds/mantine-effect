import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Group, Toggle } from "mantine-effect"
import { TextBBoldIcon, TextItalicBoldIcon, TextUnderlineBoldIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({
  ToggledBold: { active: Schema.Boolean },
  ToggledItalic: { active: Schema.Boolean },
  ToggledUnderline: { active: Schema.Boolean }
})

export const Demo = Html.component({
  name: "ToggleUsageDemo",
  model: Schema.Struct({ bold: Schema.Boolean, italic: Schema.Boolean, underline: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ bold: false, italic: false, underline: false }),
  update: {
    ToggledBold: ($, { active }) => $.evolve({ bold: active }),
    ToggledItalic: ($, { active }) => $.evolve({ italic: active }),
    ToggledUnderline: ($, { active }) => $.evolve({ underline: active })
  },
  view: (h, model) =>
    Group(h).children(
      Toggle(h, {
        "aria-label": "Bold",
        active: model.bold,
        onChange: (active) => Msg.ToggledBold({ active })
      }).children(TextBBoldIcon(h, { size: "100%" })),
      Toggle(h, {
        "aria-label": "Italic",
        active: model.italic,
        onChange: (active) => Msg.ToggledItalic({ active })
      }).children(TextItalicBoldIcon(h, { size: "100%" })),
      Toggle(h, {
        "aria-label": "Underline",
        active: model.underline,
        onChange: (active) => Msg.ToggledUnderline({ active })
      }).children(TextUnderlineBoldIcon(h, { size: "100%" }))
    )
})

export const meta = { centered: true }
