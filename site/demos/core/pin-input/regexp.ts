import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { PinInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ UpdatedCode: { value: Schema.String } })

export const Demo = Html.component({
  name: "PinInputRegexpDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: ($, message) => Msg.match(message, { UpdatedCode: ({ value }) => $.evolve({ value }) }),
  // PinInput returns Mantine's fragment (the cells and the hidden input); a view returns one node.
  view: (h, model) =>
    h.div.children(
      ...PinInput(h, {
        type: /^[0-3]*$/,
        inputType: "tel",
        inputMode: "numeric",
        value: model.value,
        onChange: (value) => Msg.UpdatedCode({ value })
      })
    )
})

export const meta = { centered: true }
