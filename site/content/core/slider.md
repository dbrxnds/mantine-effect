---
title: Slider
description: Slider component
group: Inputs
props: Slider
styles: Slider
upstream: core/slider
source: components/Slider.ts
---

## Usage

::Demo{id="configurator"}

## Controlled

The Model owns the value, and `onChange` maps each value the user moves to onto a message:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Slider } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ MovedSlider: { value: Schema.Number } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 40 }),
  update: { MovedSlider: ($, { value }) => $.evolve({ value }) },
  view: (h, model) => Slider(h, { value: model.value, onChange: (value) => Msg.MovedSlider({ value }) })
})
```

## Uncontrolled

`Slider` can be used in forms the same way as a native input element.
Set the `name` attribute to include the slider value in the `FormData` object on form submission:
the slider renders a hidden input with its value.

:::Note{tone="port" title="Effect UI"}
`defaultValue` is not ported: the Model always owns the value, so the slider still
takes `value` and `onChange`. The hidden input carries it into the form.
:::

```ts
import { Slider } from "mantine-effect"

const view = (h, model) =>
  h.form.children(
    Slider(h, { name: "volume", min: 0, max: 100, value: model.volume, onChange: (volume) => Msg.MovedVolume({ volume }) }),
    h.button.attr("type", "submit").children("Submit")
  )
```

## Disabled

::Demo{id="disabled"}

## onChangeEnd

`onChangeEnd` is called when the user stops dragging the slider or when the value is changed with the keyboard.
You can use it as a debounced callback to avoid too frequent updates.

::Demo{id="change-end"}

## Control label

To change label behavior and appearance, set the following options:

- `label` – formatter function, accepts value as an argument, set null to disable label, defaults to `f => f`
- `labelAlwaysOn` – if true, the label will always be displayed; by default the label is visible only when the user is dragging
- `labelTransitionProps` – options passed down to the [Transition](/core/transition) component, can be used to customize label animation

::Demo{id="label"}

## Min, max and step

::Demo{id="step"}

## Domain

By default, the `min` and `max` options define both the visual range (track display) and
the selectable range (possible values). The `domain` option allows you to independently
control the selectable range. This is useful when you want to display a wider track
(for context) but restrict the actual selection to a subset.

In the example below, the track displays from 0 to 100 (`domain`), but the thumb
can only be dragged between 10 and 90 (`min`/`max`):

::Demo{id="domain"}

## Decimal values

To use `Slider` with decimal values, set `min`, `max` and `step` options:

::Demo{id="decimal"}

## Marks

Add any number of marks to the slider by setting the `marks` option to an array of objects:

```ts
const marks = [
  { value: 20 }, // -> displays mark on slider track
  { value: 40, label: "40%" } // -> adds mark label below slider track
]
```

Note that the mark value is relative to the slider value, not width:

::Demo{id="marks"}

## Restrict selection to marks

Set the `restrictToMarks` option to restrict the slider value to marks only. Note that in
this case the `step` option is ignored:

::Demo{id="restrict-to-marks"}

## Thumb size

::Demo{id="thumb-size"}

## Thumb children

::Demo{id="thumb-children"}

## Scale

You can use the `scale` option to represent the value on a different scale.

In the following demo, the value `x` represents the value `2^x`. Increasing `x` by one increases the represented value by 2 to the power of `x`.

::Demo{id="scale"}

## Start point

Use the `startPointValue` option to change the origin of the filled bar.
When set, the bar extends from the given value toward the current value –
to the left for values below the start point and to the right for values above it.
This option is ignored when `inverted` is set.

::Demo{id="start-point"}

## Inverted

You can invert the track with the `inverted` option:

::Demo{id="inverted"}

::StylesApiSelectors{component="Slider"}

::Demo{id="styles-api"}

Example of using [Styles API](/styles/styles-api/) to change `Slider` styles:

::Demo{id="customize"}

## Vertical slider

Set `orientation: "vertical"` to render the slider vertically. In vertical orientation,
the minimum value is at the bottom and the maximum value is at the top.

::Demo{id="vertical"}

## Hidden marks

Hidden marks allow you to snap to specific values without displaying them visually on the track.
This is useful when you want to create a "sticky" snapping behavior to certain values that
you don't want to show to the user. Use this feature together with `restrictToMarks` option:

::Demo{id="hidden-marks"}

## Build custom slider

If the `Slider` component does not meet your requirements, you can build a custom slider with the [use-move](https://mantine.dev/hooks/use-move/) hook:

:::Note{tone="port" title="Effect UI"}
`@mantine/hooks` is not ported. `TrackSliderPointer`, the mount `Slider` itself uses for
Mantine's `useMove`, reports the pointer on an element as `x` from 0 to 1: put it on the
track with `.onMount(...)` and map its reports to your messages.
:::

::Demo{id="custom-slider"}

## Accessibility

`Slider` component is accessible by default:

- Thumbs are focusable
- When the user uses the mouse to interact with the slider, focus is moved to the slider track; when the user presses arrows, focus is moved to the thumb
- The value can be changed with arrows with step increment/decrement

To label the component for screen readers, add labels to thumbs:

```ts
import { Slider } from "mantine-effect"

const view = (h, model) =>
  Slider(h, { thumbLabel: "Thumb aria-label", value: model.value, onChange: (value) => Msg.MovedSlider({ value }) })
```

When `scale` is used or the displayed value is formatted (for example as a currency or
percentage), set `thumbValueText` to provide a human-readable value for screen readers.
It is rendered as `aria-valuetext` on the thumb. When a function is provided, it receives
the scaled value:

```ts
import { Slider } from "mantine-effect"

const view = (h, model) =>
  Slider(h, {
    scale: (v) => v * 10,
    thumbValueText: (value) => `$${value}`,
    value: model.value,
    onChange: (value) => Msg.MovedSlider({ value })
  })
```

## Keyboard interactions

| Key | Description |
| --- | --- |
| ArrowRight/ArrowUp | Increases the slider value by one step |
| ArrowLeft/ArrowDown | Decreases the slider value by one step |
| Home | Sets the slider value to min value |
| End | Sets the slider value to max value |
