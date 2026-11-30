import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, RangeSlider, Slider } from "mantine-effect"
import { HeartBreakIcon, HeartIcon } from "#icons"

const Range = Schema.Tuple([Schema.Number, Schema.Number])

const Msg = UiSchema.TaggedEnum({
  MovedSlider: { value: Schema.Number },
  MovedRange: { range: Range }
})

export const Demo = Html.component({
  name: "SliderThumbChildrenDemo",
  model: Schema.Struct({ value: Schema.Number, range: Range }),
  message: Msg
}).make({
  init: () => ({ value: 40, range: [20, 60] as const }),
  update: {
    MovedSlider: ($, { value }) => $.evolve({ value }),
    MovedRange: ($, { range }) => $.evolve({ range })
  },
  view: (h, model) =>
    Box(h).children(
      Slider(h, {
        key: "slider",
        thumbChildren: HeartIcon(h, { size: 16 }),
        color: "red",
        label: null,
        value: model.value,
        onChange: (value) => Msg.MovedSlider({ value }),
        thumbSize: 26,
        styles: { thumb: { borderWidth: "2px", padding: "3px" } }
      }),
      RangeSlider(h, {
        key: "range",
        mt: "xl",
        styles: { thumb: { borderWidth: "2px", padding: "3px" } },
        color: "red",
        label: null,
        value: model.range,
        onChange: (range) => Msg.MovedRange({ range }),
        thumbSize: 26,
        thumbChildren: [HeartIcon(h, { size: 16 }), HeartBreakIcon(h, { size: 16 })]
      })
    )
})

export const meta = { maxWidth: 400, centered: true }
