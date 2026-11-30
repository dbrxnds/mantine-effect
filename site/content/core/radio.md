---
title: Radio
description: Wrapper for input type radio
group: Inputs
props: Radio, RadioGroup, RadioIndicator, RadioCard
styles: Radio, RadioGroup, RadioIndicator, RadioCard
upstream: core/radio
source: components/Radio.ts
---

## Usage

::Demo{id="configurator"}

## Controlled

The Model owns the checked state, and `onChange` maps it to a message. The browser
only sends `change` when a radio becomes checked:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Radio } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ToggledChecked: { checked: Schema.Boolean } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ checked: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ checked: false }),
  update: { ToggledChecked: ($, { checked }) => $.evolve({ checked }) },
  view: (h, model) => Radio(h, { checked: model.checked, onChange: (checked) => Msg.ToggledChecked({ checked }) })
})
```

## Uncontrolled

`Radio` can be used with uncontrolled forms the same way as a native `input[type="radio"]`.
Set the `name` and `value` attributes to include radio value in `FormData` object on form submission.

:::Note{tone="port" title="Effect UI"}
`defaultChecked` is not ported: the Model owns the checked state. A radio without
`checked` is a plain native radio, which the browser checks and a form submits.
:::

```ts
import { Radio } from "mantine-effect"

const view = (h) =>
  h.form.children(
    Radio(h, { name: "option", value: "option1", label: "Option 1" }),
    Radio(h, { name: "option", value: "option2", label: "Option 2" }),
    h.button.attr("type", "submit").children("Submit")
  )
```

## Read only

Set the `readOnly` option to prevent the radio from being changed by the user. The radio
still reflects `checked` option updates, but clicking it or pressing Space does not
change its state and does not send the `onChange` message:

```ts
const view = (h, model) => [
  Radio(h, { checked: model.checked, readOnly: true, value: "react", label: "Read only radio" }),
  h.button.attr("type", "button").on("click", () => Msg.ClickedToggle()).children("Toggle from outside")
]
```

## States

::Demo{id="states"}

## Light variant

`Radio` supports `filled` (default), `outline` and `light` variants. With `variant: "light"`, the checked state has a light background and a contrasting icon. Colors of the `light` variant are resolved with [theme.variantColorResolver](/theming/colors#colors-variant-resolver), the same way as in [Button](/core/button/) – `color` can be a key of `theme.colors` or any valid CSS color:

::Demo{id="light-variant"}

## Change icon

::Demo{id="icon"}

## Change icon color

::Demo{id="icon-color"}

## Disabled state

::Demo{id="disabled"}

## Pointer cursor

By default, the radio input and label have `cursor: default` (same as native `input[type="radio"]`).
To change the cursor to pointer, set `cursorType` on the [theme](/theming/theme-object/):

```ts
import { createMantine } from "mantine-effect"

const { Radio } = createMantine({ cursorType: "pointer" })

const view = (h) => Radio(h, { label: "Pointer cursor" })
```

## Radio with tooltip

You can change the target element to which the tooltip is attached:

- If the tooltip's `target` is the `id` of the radio, the tooltip is attached to the radio input
- If the radio is the tooltip's `children`, the tooltip is attached to the root element (contains label, input, and other elements)

:::Note{tone="port" title="Effect UI"}
There are no refs, so there is no `refProp`. A `Tooltip` either wraps its target
(`children`) or names it by `id` (`target`).
:::

::Demo{id="tooltip"}

::WrapperProps{component="Radio"}

## Radio.Group component

:::Note{tone="port" title="Effect UI"}
Mantine's `Radio.Group` reaches its radios through React context. Here the group's
`children` is a function of the group: `group.item(value)` gives a radio its `value`,
`name`, `checked`, `onChange`, `disabled` and the group's size.
:::

::Demo{id="group-configurator"}

## Radio.Group disabled state

::Demo{id="group-disabled"}

## Controlled Radio.Group

```ts
import { Radio, RadioGroup } from "mantine-effect"

const view = (h, model) =>
  RadioGroup(h, {
    value: model.value,
    onChange: (value) => Msg.PickedFramework({ value }),
    name: "favoriteFramework",
    label: "Select your favorite framework/library",
    description: "This is anonymous",
    withAsterisk: true,
    children: (group) => [
      Radio(h, { label: "React", ...group.item("react") }),
      Radio(h, { label: "Svelte", ...group.item("svelte") }),
      Radio(h, { label: "Angular", ...group.item("ng") }),
      Radio(h, { label: "Vue", ...group.item("vue") })
    ]
  })
```

## Radio.Indicator

`RadioIndicator` looks exactly the same as the `Radio` component, but it does not
have any semantic meaning; it's just a visual representation of the radio state. You
can use it in any place where you need to display the radio state without any interaction
related to the indicator. For example, it is useful in cards based on buttons, trees, etc.

Note that `RadioIndicator` cannot be focused or selected with the keyboard. It is not
accessible and should not be used as a replacement for the `Radio` component.

`RadioIndicator` supports the same `variant` values as `Radio`: `filled`, `outline` and `light`.

::Demo{id="indicator"}

## Radio.Card component

`RadioCard` component can be used as a replacement for `Radio` to build custom
cards/buttons/other things that work as radios. The root element of the component
has the `role="radio"` attribute; it is accessible by default and supports the same
keyboard interactions as `input[type="radio"]`.

:::Note{tone="port" title="Effect UI"}
A card has no context for its indicator: give the `RadioIndicator` inside it the same
`checked` as the card. `onChange` sends `true` when the card is clicked; for another
click behavior, chain `.on("click", …)` on the card, as below.
:::

::Demo{id="card"}

You can use `RadioCard` with `RadioGroup` the same way as the `Radio` component:

::Demo{id="card-group"}

::GetElementRef{component="Radio" refType="input"}

::StylesApiSelectors{component="Radio"}

::Demo{id="styles-api"}

## Accessibility

Set the `aria-label` or `label` option to make the radio accessible:

```ts
import { Radio } from "mantine-effect"

// Not ok, input is not labeled
const bad = (h) => Radio(h)

// Ok, input is labeled by aria-label
const goodAriaLabel = (h) => Radio(h, { attributes: { radio: { "aria-label": "My radio" } } })

// Ok, input is labeled by label element
const goodLabel = (h) => Radio(h, { label: "My radio" })
```
