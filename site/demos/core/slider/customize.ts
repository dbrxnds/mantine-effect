import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, InlineStyles, Slider } from "mantine-effect"

// Demo.module.css
const css = `
.customize-track::before {
  background-color: light-dark(var(--mantine-color-blue-1), var(--mantine-color-dark-3));
}
.customize-mark {
  width: 6px;
  height: 6px;
  border-radius: 6px;
  transform: translateX(-3px) translateY(-2px);
  border-color: light-dark(var(--mantine-color-blue-1), var(--mantine-color-dark-3));
}
.customize-mark[data-filled] {
  border-color: var(--mantine-color-blue-6);
}
.customize-mark-label {
  font-size: var(--mantine-font-size-xs);
  margin-bottom: 5px;
  margin-top: 0;
}
.customize-thumb {
  height: 16px;
  width: 16px;
  background-color: var(--mantine-color-white);
  border-width: 1px;
  box-shadow: var(--mantine-shadow-sm);
}
`

const Msg = UiSchema.TaggedEnum({ MovedSlider: { value: Schema.Number } })

export const Demo = Html.component({
  name: "SliderCustomizeDemo",
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 40 }),
  update: { MovedSlider: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    Box(h, { maw: 400, pt: 15, pb: 20, mx: "auto" }).children(
      InlineStyles(h, css),
      Slider(h, {
        value: model.value,
        onChange: (value) => Msg.MovedSlider({ value }),
        size: 2,
        classNames: {
          track: "customize-track",
          mark: "customize-mark",
          markLabel: "customize-mark-label",
          thumb: "customize-thumb"
        },
        marks: [{ value: 20, label: "20%" }, { value: 50, label: "50%" }, { value: 80, label: "80%" }]
      })
    )
})
