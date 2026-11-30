---
title: RangeSlider
description: RangeSlider component
group: Inputs
props: RangeSlider
styles: RangeSlider
upstream: core/range-slider
source: components/Slider.ts
---

## Usage

::Demo{id="configurator"}

## Controlled

The Model owns the value, a `[from, to]` pair, and `onChange` maps each value the user
moves to onto a message:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { RangeSlider } from "mantine-effect"

const Range = Schema.Tuple([Schema.Number, Schema.Number])
const Msg = UiSchema.TaggedEnum({ MovedRange: { range: Range } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ range: Range }),
  message: Msg
}).make({
  init: () => ({ range: [20, 80] as const }),
  update: { MovedRange: ($, { range }) => $.evolve({ range }) },
  view: (h, model) => RangeSlider(h, { value: model.range, onChange: (range) => Msg.MovedRange({ range }) })
})
```

## Uncontrolled

`RangeSlider` can be used with forms the same way as a native input element.
Set the `name` attribute to include range slider value in `FormData` object on form submission.

:::Note{tone="port" title="Effect UI"}
`defaultValue` is not ported: the Model always owns the value, so the slider still
takes `value` and `onChange`. Its hidden inputs carry the value into the form.
:::

```ts
import { RangeSlider } from "mantine-effect"

const view = (h, model) =>
  h.form.children(
    RangeSlider(h, { name: "range", min: 0, max: 100, value: model.range, onChange: (range) => Msg.MovedRange({ range }) }),
    h.button.attr("type", "submit").children("Submit")
  )
```

## Disabled

::Demo{id="disabled"}

## Control label

To change the label behavior and appearance, set the following options:

- `label` – formatter function, accepts value as an argument, set to null to disable the label, defaults to `f => f`
- `labelAlwaysOn` – if true, the label will always be displayed; by default the label is visible only when the user is dragging
- `labelTransitionProps` – options passed down to the [Transition](/core/transition) component, can be used to customize the label animation

::Demo{id="label"}

## Min, max and step

::Demo{id="step"}

## Domain

By default, `min` and `max` values define the possible range of values.
The `domain` option allows setting the possible range of values independently of the
`min` and `max` values:

::Demo{id="domain"}

## Decimal values

To use `RangeSlider` with decimal values, set the `min`, `max`, and `step` options:

::Demo{id="decimal"}

## minRange

Use the `minRange` option to control the minimum range between `from` and `to` values
in `RangeSlider`. The default value is `10`. This ensures the thumbs must be at least
the specified distance apart:

::Demo{id="min-range"}

## maxRange

Use the `maxRange` option to control the maximum range between `from` and `to` values.
This limits how wide the selection can be. By default, `maxRange` is set to `Infinity`:

::Demo{id="max-range"}

## pushOnOverlap

The `pushOnOverlap` option controls whether the thumbs should push each other when they overlap.
By default, `pushOnOverlap` is `true`. If you want to disable this behavior, set it to `false`.

Example of `pushOnOverlap: false`:

::Demo{id="push-on-overlap"}

## Marks

Add any number of marks to the slider by setting the `marks` option to an array of objects:

```ts
const marks = [
  { value: 20 }, // -> displays mark on slider track
  { value: 40, label: "40%" } // -> adds mark label below slider track
]
```

Note that mark value is relative to slider value, not width:

::Demo{id="marks"}

## Restrict selection to marks

Set `restrictToMarks` option to restrict slider value to marks only. Note that in
this case `step` option is ignored:

::Demo{id="restrict-to-marks"}

## Inverted

You can invert the track with the `inverted` option:

::Demo{id="inverted"}

## Hidden marks

Hidden marks allow you to snap to specific values without displaying them visually on the track.
This is useful when you want to create a "sticky" snapping behavior to certain values that
you don't want to show to the user. Use this feature together with `restrictToMarks` option:

::Demo{id="hidden-marks"}

## Accessibility

`RangeSlider` component is accessible by default:

- Thumbs are focusable
- When the user uses mouse to interact with the slider, focus is moved to the slider track, when the user presses arrows focus is moved to the thumb
- Value can be changed with arrows with step increment/decrement

To label component for screen readers, add labels to thumbs:

```ts
import { RangeSlider } from "mantine-effect"

const view = (h, model) =>
  RangeSlider(h, {
    thumbFromLabel: "First thumb aria-label",
    thumbToLabel: "Second thumb aria-label",
    value: model.range,
    onChange: (range) => Msg.MovedRange({ range })
  })
```

When `scale` is used or the displayed value is formatted (for example as a currency or
percentage), set `thumbValueText` to provide a human-readable value for screen readers.
It is rendered as `aria-valuetext` on both thumbs. When a function is provided, it receives
the scaled value of the corresponding thumb:

```ts
import { RangeSlider } from "mantine-effect"

const view = (h, model) =>
  RangeSlider(h, {
    scale: (v) => v * 10,
    thumbValueText: (value) => `${value}%`,
    value: model.range,
    onChange: (range) => Msg.MovedRange({ range })
  })
```

## Keyboard interactions

| Key | Description |
| --- | --- |
| ArrowRight/ArrowUp | Increases slider value by one step |
| ArrowLeft/ArrowDown | Decreases slider value by one step |
