import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Group, Rating, Stack, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ Rated: { value: Schema.Number } })

export const Demo = Html.component({
  name: "RatingAllowClearDemo",
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 3 }),
  update: { Rated: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    Stack(h, { gap: "md", align: "center" }).children(
      Text(h, { size: "sm" }).children("Click the same star to clear the rating"),
      Rating(h, { value: model.value, onChange: (value) => Msg.Rated({ value }), allowClear: true }),
      Group(h, { gap: "xs" }).children(
        Text(h, { size: "sm", c: "dimmed" }).children("Current rating:"),
        Text(h, { size: "sm", fw: 600 }).children(model.value === 0 ? "Not rated" : String(model.value))
      )
    )
})

export const meta = { centered: true }
