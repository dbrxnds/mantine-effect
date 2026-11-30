import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Rating } from "mantine-effect"
import { MoonIcon, SunIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({ Rated: { value: Schema.Number } })

export const Demo = Html.component({
  name: "RatingSymbolDemo",
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 0 }),
  update: { Rated: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    Rating(h, {
      emptySymbol: SunIcon(h, { size: 16 }),
      fullSymbol: MoonIcon(h, { size: 16 }),
      value: model.value,
      onChange: (value) => Msg.Rated({ value })
    })
})

export const meta = { centered: true }
