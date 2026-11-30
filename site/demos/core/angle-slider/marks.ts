import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { AngleSlider, Group } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  TurnedRestricted: { value: Schema.Number },
  TurnedLabeled: { value: Schema.Number }
})

export const Demo = Html.component({
  name: "AngleSliderMarksDemo",
  model: Schema.Struct({ restricted: Schema.Number, labeled: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ restricted: 0, labeled: 0 }),
  update: {
    TurnedRestricted: ($, { value }) => $.evolve({ restricted: value }),
    TurnedLabeled: ($, { value }) => $.evolve({ labeled: value })
  },
  view: (h, model) =>
    Group(h, { p: "lg", gap: 50 }).children(
      AngleSlider(h, {
        "aria-label": "Angle slider",
        formatLabel: (value) => `${value}°`,
        size: 100,
        restrictToMarks: true,
        value: model.restricted,
        onChange: (value) => Msg.TurnedRestricted({ value }),
        marks: [
          { value: 0 },
          { value: 45 },
          { value: 90 },
          { value: 135 },
          { value: 180 },
          { value: 225 },
          { value: 270 },
          { value: 315 }
        ]
      }),
      AngleSlider(h, {
        "aria-label": "Angle slider",
        formatLabel: (value) => `${value}°`,
        size: 100,
        value: model.labeled,
        onChange: (value) => Msg.TurnedLabeled({ value }),
        marks: [
          { value: 0, label: "0°" },
          { value: 45, label: "45°" },
          { value: 90, label: "90°" },
          { value: 135, label: "135°" },
          { value: 180, label: "180°" },
          { value: 225, label: "225°" },
          { value: 270, label: "270°" },
          { value: 315, label: "315°" }
        ]
      })
    )
})

export const meta = { centered: true }
