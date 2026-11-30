---
title: ColorPicker
description: Pick colors in hex(a), rgb(a), hsl(a) and hsv(a) formats
group: Inputs
props: ColorPicker
styles: ColorPicker
upstream: core/color-picker
source: components/ColorPicker.ts
---

## Usage

::Demo{id="usage"}

## Controlled

The `ColorPicker` value must be a string; other types are not supported.
The `onChange` function is called with a string value as a single argument and returns a message:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ColorPicker } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ PickedColor: { value: Schema.String } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "#ffffff" }),
  update: { PickedColor: ($, { value }) => $.evolve({ value }) },
  view: (h, model) => ColorPicker(h, { value: model.value, onChange: (value) => Msg.PickedColor({ value }) })
})
```

## Uncontrolled

`ColorPicker` can be used with forms the same way as a native `input` element.
Set the `name` attribute to include color picker value in `FormData` object on form submission.

:::Note{tone="port" title="Effect UI"}
`defaultValue` is not ported: the Model always owns the value, so the picker still
takes `value` and `onChange`. Its hidden input carries the value into the form.
:::

```ts
import { ColorPicker } from "mantine-effect"

const view = (h, model) =>
  h.form.children(
    ColorPicker(h, { name: "color", format: "hex", value: model.color, onChange: (color) => Msg.PickedColor({ color }) }),
    h.button.attr("type", "submit").children("Submit")
  )
```

## Color format

`ColorPicker` supports hex, hexa, rgb, rgba, hsl and hsla color formats.
The slider to change opacity and color preview are displayed only for hexa, rgba and hsla formats:

::Demo{id="formats-configurator"}

## With swatches

You can add predefined color swatches with the `swatches` option:

::Demo{id="swatches"}

By default, `ColorPicker` will display 7 swatches per row. You can configure it with the `swatchesPerRow` option:

::Demo{id="swatches-configurator"}

To display swatches without picker, set `withPicker: false` and `fullWidth` options:

::Demo{id="swatches-only"}

## Size

`ColorPicker` has 5 predefined sizes: `xs`, `sm`, `md`, `lg` and `xl`:

::Demo{id="size-configurator"}

## fullWidth

Set the `fullWidth` option to stretch the component to 100% of parent width. In this case the picker will not
have a fixed width, but you can still use the `size` option to control the sizes of sliders.

::Demo{id="full-width"}

::StylesApiSelectors{component="ColorPicker"}

::Demo{id="styles-api"}

## Accessibility

The ColorPicker component is accessible by default:

- Saturation, hue and alpha sliders are focusable
- When the mouse is used to interact with the slider, focus is moved to the slider
- All values can be changed with arrows

To make the component accessible for screen readers, set `saturationLabel`, `hueLabel` and `alphaLabel`:

```ts
import { ColorPicker } from "mantine-effect"

const view = (h, model) =>
  ColorPicker(h, {
    saturationLabel: "Saturation",
    hueLabel: "Hue",
    alphaLabel: "Alpha",
    value: model.value,
    onChange: (value) => Msg.PickedColor({ value })
  })
```
