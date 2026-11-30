import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, MaskInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ UpdatedPhone: { value: Schema.String }, ClickedReset: {} })

export const Demo = Html.component({
  name: "MaskInputResetRefDemo",
  model: Schema.Struct({ phone: Schema.String }),
  message: Msg
}).make({
  init: () => ({ phone: "" }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedPhone: ({ value }) => $.evolve({ phone: value }),
      ClickedReset: () => $.evolve({ phone: "" })
    }),
  view: (h, model) =>
    h.div.children(
      MaskInput(h, {
        label: "Phone number",
        placeholder: "(___) ___-____",
        mask: "(999) 999-9999",
        value: model.phone,
        onChange: (value) => Msg.UpdatedPhone({ value })
      }),
      Group(h, { mt: "md" }).children(Button(h, { onPress: Msg.ClickedReset() }).children("Reset"))
    )
})

export const meta = { centered: true, maxWidth: 340 }
