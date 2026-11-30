import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, MaskInput, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  UpdatedPhone: { value: Schema.String, rawValue: Schema.String },
  SubmittedForm: {}
})

export const Demo = Html.component({
  name: "MaskInputWithUseFormDemo",
  model: Schema.Struct({
    phone: Schema.String,
    values: Schema.Struct({ phone: Schema.String }),
    submitted: Schema.NullOr(Schema.Struct({ phone: Schema.String }))
  }),
  message: Msg
}).make({
  init: () => ({ phone: "", values: { phone: "" }, submitted: null }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedPhone: ({ value, rawValue }) => $.evolve({ phone: value, values: { phone: rawValue } }),
      SubmittedForm: () => $.evolve({ submitted: $.model.values })
    }),
  view: (h, model) =>
    h.form.on("submit", Msg.SubmittedForm()).children(
      MaskInput(h, {
        mask: "(999) 999-9999",
        placeholder: "(___) ___-____",
        label: "Phone",
        value: model.phone,
        onChange: (value, { rawValue }) => Msg.UpdatedPhone({ value, rawValue })
      }),
      Button(h, { type: "submit", mt: "md" }).children("Submit"),
      model.submitted === null
        ? null
        : Text(h, { size: "sm", mt: "sm" }).children(JSON.stringify(model.submitted))
    )
})

export const meta = { centered: true, maxWidth: 340 }
