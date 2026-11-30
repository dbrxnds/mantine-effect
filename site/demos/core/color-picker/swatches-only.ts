import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, ColorPicker, DEFAULT_THEME, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ PickedColor: { value: Schema.String } })

export const Demo = Html.component({
  name: "ColorPickerSwatchesOnlyDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "#fff" }),
  update: { PickedColor: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    Box(h).children(
      ColorPicker(h, {
        format: "hex",
        value: model.value,
        onChange: (value) => Msg.PickedColor({ value }),
        withPicker: false,
        fullWidth: true,
        swatches: [
          ...DEFAULT_THEME.colors.red!.slice(0, 7),
          ...DEFAULT_THEME.colors.green!.slice(0, 7),
          ...DEFAULT_THEME.colors.blue!.slice(0, 7)
        ]
      }),
      Text(h, { ta: "center", mt: 5 }).children(model.value)
    )
})

export const meta = { centered: true, maxWidth: 220 }
