---
title: Switch
description: Capture boolean input from user
group: Inputs
props: Switch, SwitchGroup
styles: Switch
upstream: core/switch
source: components/Switch.ts
---

## Usage

::Demo{id="configurator"}

## Controlled

The Model owns the checked state, and `onChange` maps it to a message:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Switch } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ToggledChecked: { checked: Schema.Boolean } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ checked: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ checked: false }),
  update: { ToggledChecked: ($, { checked }) => $.evolve({ checked }) },
  view: (h, model) => Switch(h, { checked: model.checked, onChange: (checked) => Msg.ToggledChecked({ checked }) })
})
```

## Uncontrolled

`Switch` can be used with uncontrolled forms the same way as a native `input[type="checkbox"]`.
Set the `name` attribute to include switch value in `FormData` object on form submission.

:::Note{tone="port" title="Effect UI"}
`defaultChecked` is not ported: the Model owns the checked state. A switch without
`checked` is a plain native checkbox, which the browser toggles and a form submits.
:::

```ts
import { Switch } from "mantine-effect"

const view = (h) =>
  h.form.children(
    Switch(h, { label: "Enable notifications", name: "notifications" }),
    h.button.attr("type", "submit").children("Submit")
  )
```

## Read only

Set the `readOnly` option to prevent the user from changing the value. The switch still
follows the `checked` option, but clicking it or pressing Space does not toggle
it and does not send the `onChange` message:

```ts
const view = (h, model) => [
  Switch(h, { checked: model.checked, readOnly: true, label: "Read only switch" }),
  h.button.attr("type", "button").on("click", () => Msg.ClickedToggle()).children("Toggle from outside")
]
```

## States

::Demo{id="states"}

## Inner Labels

::Demo{id="labels"}

## Icon labels

::Demo{id="icon-labels"}

## Thumb icon

::Demo{id="thumb-icon"}

## With tooltip

Make `Switch` the `children` of [Tooltip](/core/tooltip/) and other similar components: they attach to its root element.

:::Note{tone="port" title="Effect UI"}
There are no refs, so there is no `refProp="rootRef"`: a `Tooltip` wraps the builder
`Switch` returns, which is its root.
:::

::Demo{id="tooltip"}

## Pointer cursor

By default, the switch input and label have `cursor: default` (same as native `input[type="checkbox"]`).
To change the cursor to pointer, set `cursorType` on the [theme](/theming/theme-object/):

```ts
import { createMantine } from "mantine-effect"

const { Switch } = createMantine({ cursorType: "pointer" })

const view = (h) => Switch(h, { label: "Pointer cursor" })
```

::WrapperProps{component="Switch"}

## Switch.Group

:::Note{tone="port" title="Effect UI"}
Mantine's `Switch.Group` reaches its switches through React context. Here the group's
`children` is a function of the group: `group.item(value)` gives a switch its `value`,
`checked`, `onChange`, `disabled` and the group's size.
:::

::Demo{id="group-configurator"}

## Switch.Group with uncontrolled forms

`SwitchGroup` can be used with uncontrolled forms, it renders a hidden input
which joins all checked values into a single string using `hiddenInputValuesSeparator` option.

Options for usage with uncontrolled forms:
- `name` – name attribute passed to the hidden input
- `hiddenInputValuesSeparator` – string used to join checked values into a single string, `','` by default
- `hiddenInputProps` – additional attributes passed to the hidden input

```ts
const view = (h, model) =>
  h.form.children(
    SwitchGroup(h, {
      label: "Frameworks",
      name: "frameworks",
      hiddenInputValuesSeparator: "|",
      value: model.frameworks,
      onChange: (frameworks) => Msg.PickedFrameworks({ frameworks }),
      children: (group) => [
        Switch(h, { label: "React", ...group.item("react") }),
        Switch(h, { label: "Angular", ...group.item("ng") })
      ]
    }),
    h.button.attr("type", "submit").children("Submit")
  )
```

## maxSelectedValues

Use `maxSelectedValues` option to limit the number of selected values in `SwitchGroup`.
When the limit is reached, the remaining switches are disabled and cannot be selected.

::Demo{id="max-selected-values"}

## Switch.Group disabled

::Demo{id="group-disabled"}

## Controlled Switch.Group

```ts
import { Switch, SwitchGroup } from "mantine-effect"

const view = (h, model) =>
  SwitchGroup(h, {
    value: model.value,
    onChange: (value) => Msg.ChangedValue({ value }),
    children: (group) => [
      Switch(h, { label: "React", ...group.item("react") }),
      Switch(h, { label: "Svelte", ...group.item("svelte") })
    ]
  })
```

## Change styles based on checked state

::Demo{id="styles"}

::StylesApiSelectors{component="Switch"}

::Demo{id="styles-api"}

## Get input ref

There are no refs. To reach the input element, give it attributes with
`attributes: { input: { … } }`, or find it by its `id`:

```ts
import { Switch } from "mantine-effect"

const view = (h) => Switch(h, { id: "my-switch", attributes: { input: { "data-autofocus": "true" } } })
```

## Accessibility

`Switch` is a regular `input[type="checkbox"]`. Set `aria-label` if the `Switch` is used without the `label` option:

```ts
import { Switch } from "mantine-effect"

// -> not ok, input is not labeled
const bad = (h) => Switch(h)

// -> ok, input has aria-label
const good = (h) => Switch(h, { attributes: { input: { "aria-label": "I agree to everything" } } })

// -> ok, input has associated label
const alsoGood = (h) => Switch(h, { label: "I agree to everything" })
```
