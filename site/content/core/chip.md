---
title: Chip
description: Pick one or multiple values with inline controls
group: Inputs
props: Chip
styles: Chip
upstream: core/chip
source: components/Chip.ts
---

## Usage

::Demo{id="configurator"}

## Controlled

The Model owns the checked state, and `onChange` maps it to a message. `Chip` returns
its label, so `.children(...)` is the chip's content:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Chip } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ToggledChecked: { checked: Schema.Boolean } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ checked: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ checked: false }),
  update: { ToggledChecked: ($, { checked }) => $.evolve({ checked }) },
  view: (h, model) =>
    Chip(h, { checked: model.checked, onChange: (checked) => Msg.ToggledChecked({ checked }) }).children("My chip")
})
```

## Read only

Set the `readOnly` option to prevent the chip from being changed by the user. The chip
still reflects `checked` option updates, but clicking it or pressing Space does not
change its state and does not send the `onChange` message:

```ts
const view = (h, model) => [
  Chip(h, { checked: model.checked, readOnly: true }).children("Read only chip"),
  h.button.attr("type", "button").on("click", () => Msg.ClickedToggle()).children("Toggle from outside")
]
```

## Change checked icon

::Demo{id="icon"}

## States

::Demo{id="states"}

## Chip with tooltip

To use `Chip` with [Tooltip](/core/tooltip/) and other similar components, give the chip's
root element an `id` with `wrapperProps` and set the tooltip's `target` to it:

:::Note{tone="port" title="Effect UI"}
There are no refs, so there is no `refProp="rootRef"`. The builder `Chip` returns is
its label, so the tooltip names the root by `id` instead of wrapping the chip.
:::

::Demo{id="tooltip"}

::WrapperProps{component="Chip"}

## Chip.Group

The `ChipGroup` component manages the state of child Chip components.
Set the `multiple` option to allow multiple chips to be selected at a time:

:::Note{tone="port" title="Effect UI"}
Mantine's `Chip.Group` reaches its chips through React context. Here the group's
`children` is a function of the group: `group.item(value)` gives a chip its `value`,
`checked`, `onChange` and input `type`. As in Mantine, the group draws no element of
its own.
:::

::Demo{id="group"}

## Controlled Chip.Group

```ts
import { Chip, ChipGroup } from "mantine-effect"

// string value when multiple is false (default)
const single = (h, model) =>
  ChipGroup(h, {
    multiple: false,
    value: model.value,
    onChange: (value) => Msg.PickedValue({ value }),
    children: (group) => [
      Chip(h, group.item("react")).children("React"),
      Chip(h, group.item("ng")).children("Angular"),
      Chip(h, group.item("svelte")).children("Svelte"),
      Chip(h, group.item("vue")).children("Vue")
    ]
  })

// array of strings value when multiple is true
const multiple = (h, model) =>
  ChipGroup(h, {
    multiple: true,
    value: model.values,
    onChange: (values) => Msg.PickedValues({ values }),
    children: (group) => [
      Chip(h, group.item("react")).children("React"),
      Chip(h, group.item("ng")).children("Angular"),
      Chip(h, group.item("svelte")).children("Svelte"),
      Chip(h, group.item("vue")).children("Vue")
    ]
  })
```

## Deselect radio chip

:::Note{tone="port" title="Effect UI"}
`Chip` has no `onClick` option for its input. The demo listens for clicks on an element
around each chip, and clears the value when the chip clicked is the checked one.
:::

::Demo{id="deselect"}

## Accessibility

`Chip` and `ChipGroup` components are accessible by default – they are built with native radio/checkbox inputs,
all keyboard events work the same as with native controls.
