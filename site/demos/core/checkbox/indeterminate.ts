import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, Checkbox } from "mantine-effect"

const Item = Schema.Struct({ label: Schema.String, checked: Schema.Boolean })

const Msg = UiSchema.TaggedEnum({
  ToggledAll: {},
  ToggledItem: { index: Schema.Number, checked: Schema.Boolean }
})

export const Demo = Html.component({
  name: "CheckboxIndeterminateDemo",
  model: Schema.Struct({ values: Schema.Array(Item) }),
  message: Msg
}).make({
  init: () => ({
    values: [
      { label: "Receive email notifications", checked: false },
      { label: "Receive sms notifications", checked: false },
      { label: "Receive push notifications", checked: false }
    ]
  }),
  update: {
    ToggledAll: ($) => {
      const allChecked = $.model.values.every((value) => value.checked)
      return $.evolve({ values: (values) => values.map((value) => ({ ...value, checked: !allChecked })) })
    },
    ToggledItem: ($, { index, checked }) =>
      $.evolve({ values: (values) => values.map((value, i) => (i === index ? { ...value, checked } : value)) })
  },
  view: (h, model) => {
    const allChecked = model.values.every((value) => value.checked)
    const indeterminate = model.values.some((value) => value.checked) && !allChecked
    const items = model.values.map((value, index) =>
      Checkbox(h, {
        mt: "xs",
        ml: 33,
        label: value.label,
        checked: value.checked,
        onChange: (checked) => Msg.ToggledItem({ index, checked })
      })
    )
    return Box(h, { maw: 400, mx: "auto" }).children(
      Checkbox(h, {
        checked: allChecked,
        indeterminate,
        label: "Receive all notifications",
        onChange: () => Msg.ToggledAll()
      }),
      ...items
    )
  }
})
