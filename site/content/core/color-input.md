---
title: ColorInput
description: Capture color from user
group: Inputs
props: ColorInput
styles: ColorInput
upstream: core/color-input
source: components/ColorInput.ts
---

## Usage

::InputFeatures{component="ColorInput" element="input"}

::Demo{id="usage"}

## Loading state

Set `loading` option to display a loading indicator. By default, the loader is displayed on the right side of the input.
You can change the position with the `loadingPosition` option to `'left'` or `'right'`. This is useful for async operations like API calls, searches, or validations:

::Demo{id="loading"}

## Controlled

The Model owns the value, and `onChange` maps every new text (typed, picked, dropped
by the eye dropper or fixed on blur) to a message:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ColorInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ChangedColor: { value: Schema.String } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: { ChangedColor: ($, { value }) => $.evolve({ value }) },
  view: (h, model) => ColorInput(h, { value: model.value, onChange: (value) => Msg.ChangedColor({ value }) })
})
```

## Formats

The component supports hex, hexa, rgb, rgba, hsl and hsla color formats.
The slider to change opacity is displayed only for hexa, rgba and hsla formats:

::Demo{id="formats-configurator"}

## Preserve invalid input

By default, `ColorInput` will revert the value on blur to the last known valid value.
To change this behavior and keep the invalid value, set `fixOnBlur: false`:

::Demo{id="fix-on-blur"}

## onChangeEnd

`onChangeEnd` is called when the user stops dragging the slider or changes the input value.
It is useful when you need to update the color only when the user has finished interacting with the component:

::Demo{id="on-change-end"}

## Disable free input

To disable free input, set the `disallowInput` option:

::Demo{id="disallow-input"}

## With swatches

You can add any amount of predefined color swatches:

::Demo{id="swatches"}

By default, there will be 7 swatches per row. You can change this with the `swatchesPerRow` option,
like in the [ColorPicker](/core/color-picker/) component:

::Demo{id="swatches-configurator"}

If you need to restrict color picking to certain colors – disable the color picker, disallow free input
and hide the eye dropper:

::Demo{id="swatches-only"}

## Close dropdown on color swatch click

To close the dropdown when one of the color swatches is clicked, set the `closeOnColorSwatchClick` option:

::Demo{id="close-on-color-swatch-click"}

## Hide dropdown

To hide the dropdown, set `withPicker: false`:

:::Note{tone="port" title="Effect UI"}
Mantine's demo also sets `pointer`, the input's pointer cursor. `ColorInputOptions`
leaves `pointer` out, so the port's demo doesn't set it.
:::

::Demo{id="with-picker"}

## Eye dropper

By default, if the [EyeDropper API](https://developer.mozilla.org/en-US/docs/Web/API/EyeDropper_API)
is available, the eye dropper icon will be displayed at the right section of the input.
To disable it, set `withEyeDropper: false`:

::Demo{id="no-eye-dropper"}

## Change eye dropper icon

You can replace the eye dropper icon with any view using the `eyeDropperIcon` option:

::Demo{id="eye-dropper-icon"}

::InputSections{component="ColorInput"}

Note that by default, `ColorInput` has a color preview in the left section and an eye dropper button
in the right section. You can replace these elements with any view using the `leftSection`
and `rightSection` options:

::Demo{id="sections"}

## Error state

::Demo{id="error"}

## Success state

::Demo{id="success"}

## Disabled state

::Demo{id="disabled"}

## Read only

::Demo{id="read-only"}

::StylesApiSelectors{component="ColorInput"}

::Demo{id="styles-api"}

::GetElementRef{component="ColorInput" refType="input"}

::InputAccessibility{component="ColorInput"}
