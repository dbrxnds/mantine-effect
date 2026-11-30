import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, Button, Checkbox } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ToggledTerms: { terms: Schema.Boolean },
  ClickedSubmit: {}
})

export const Demo = Html.component({
  name: "CheckboxWithUseFormDemo",
  model: Schema.Struct({ terms: Schema.Boolean, error: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ terms: false, error: null }),
  update: {
    // As `validateInputOnChange`: a change clears the error once the box is checked.
    ToggledTerms: ($, { terms }) => $.evolve({ terms, error: terms ? null : $.model.error }),
    ClickedSubmit: ($) => $.evolve({ error: $.model.terms ? null : "You must accept terms and conditions" })
  },
  view: (h, model) =>
    Box(h).children(
      Checkbox(h, {
        label: "I accept the terms and conditions",
        checked: model.terms,
        error: model.error ?? undefined,
        onChange: (terms) => Msg.ToggledTerms({ terms })
      }),
      Button(h, { mt: "md", onPress: Msg.ClickedSubmit() }).children("Submit")
    )
})

export const meta = { maxWidth: 340, centered: true }
