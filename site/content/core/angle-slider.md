---
title: AngleSlider
description: Pick angle value between 0 and 360
group: Inputs
props: AngleSlider
styles: AngleSlider
upstream: core/angle-slider
source: components/AngleSlider.ts
---

## Usage

Use the `AngleSlider` component to pick an angle value between 0 and 360:

::Demo{id="usage"}

## Controlled

The `AngleSlider` value is a number between 0 and 360. The Model owns it, and
`onChange` maps each angle the user moves to onto a message:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { AngleSlider } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ TurnedSlider: { value: Schema.Number } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 180 }),
  update: { TurnedSlider: ($, { value }) => $.evolve({ value }) },
  view: (h, model) => AngleSlider(h, { value: model.value, onChange: (value) => Msg.TurnedSlider({ value }) })
})
```

## AngleSlider with uncontrolled forms

`AngleSlider` can be used with forms.
Set the `name` attribute to include slider value in `FormData` object on form submission.

Options for usage with forms:
- `name` – name attribute passed to the hidden input
- `hiddenInputProps` – additional attributes passed to the hidden input

:::Note{tone="port" title="Effect UI"}
`defaultValue` is not ported: the Model always owns the value, so the slider still
takes `value` and `onChange`. The hidden input carries it into the form.
:::

```ts
import { AngleSlider } from "mantine-effect"

const view = (h, model) =>
  h.form.children(
    AngleSlider(h, { name: "angle", value: model.angle, onChange: (angle) => Msg.TurnedSlider({ angle }) }),
    h.button.attr("type", "submit").children("Submit")
  )
```

## formatLabel

Use the `formatLabel` option to change the angle label format.
It accepts a function that takes the angle value and returns a string:

::Demo{id="format-label"}

## Marks

Set the `marks` option to display marks on the slider.
A mark is an object with a value (required, number between 0 and 360) and label (optional, string).
To restrict selection to marks only, set the `restrictToMarks` option:

::Demo{id="marks"}

## onChangeEnd

The `onChangeEnd` option fires when the user stops dragging the slider or changes its value with the keyboard.
Use it as a debounced callback to prevent frequent updates.

::Demo{id="on-change-end"}

## disabled

The `disabled` option disables the component and prevents user interaction:

::Demo{id="disabled"}

## Accessibility

To make the component accessible for screen readers, set the `aria-label` option:

```ts
import { AngleSlider } from "mantine-effect"

const view = (h, model) =>
  AngleSlider(h, { "aria-label": "Gradient angle", value: model.angle, onChange: (angle) => Msg.TurnedSlider({ angle }) })
```

Keyboard interactions when the component is focused:

| Key | Description |
| --- | --- |
| ArrowDown | Decreases value by step |
| ArrowLeft | Decreases value by step |
| ArrowUp | Increases value by step |
| ArrowRight | Increases value by step |
| Home | Sets value to 0 |
| End | Sets value to 359 |

## Based on use-radial-move

`AngleSlider` is based on the [use-radial-move](https://mantine.dev/hooks/use-radial-move/) hook.
You can build a custom radial slider using this hook if you need more control over the component's behavior.

:::Note{tone="port" title="Effect UI"}
`@mantine/hooks` is not ported. `TrackAngleSlider`, the mount `AngleSlider` uses for
`useRadialMove`, reports the pointer's angle around an element's centre: put it on the
element with `.onMount(...)` and map its reports to your messages.
:::

::Demo{id="use-radial-move"}
