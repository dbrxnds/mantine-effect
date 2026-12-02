---
title: Checkbox
description: Capture boolean input from user
group: Inputs
props: Checkbox, CheckboxGroup, CheckboxIndicator, CheckboxCard
styles: Checkbox, CheckboxGroup, CheckboxIndicator, CheckboxCard
upstream: core/checkbox
source: components/Checkbox.ts
---

## Usage

::Demo{id="configurator"}

## Controlled state

Use the `checked` and `onChange` options to control `Checkbox` state. The Model owns
the value, and `onChange` maps the new checked state to a message:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Checkbox } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ToggledChecked: { checked: Schema.Boolean } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ checked: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ checked: false }),
  update: { ToggledChecked: ($, { checked }) => $.evolve({ checked }) },
  view: (h, model) =>
    Checkbox(h, { checked: model.checked, onChange: (checked) => Msg.ToggledChecked({ checked }) })
})
```

## Read only

Set the `readOnly` option to prevent the checkbox value from being changed by user
interaction. The checkbox still displays its current value and reflects programmatic
updates to the `checked` option, but clicking it (or pressing Space) does not
toggle its state and does not send the `onChange` message:

```ts
const view = (h, model) => [
  Checkbox(h, { checked: model.checked, readOnly: true, label: "Read only checkbox" }),
  h.button.attr("type", "button").on("click", () => Msg.ClickedToggle()).children("Toggle from outside")
]
```

## Checkbox with @mantine/form

Example of using `Checkbox` with [@mantine/form](https://mantine.dev/form/use-form/):

:::Note{tone="port" title="Effect UI"}
`@mantine/form` is not ported. The form's values and errors are the Model, and the
validation runs in `update`, as in the demo below.
:::

::Demo{id="with-use-form"}

## Checkbox with uncontrolled forms

`Checkbox` can be used with uncontrolled forms the same way as native `input[type="checkbox"]`.
Set the `name` attribute to include checkbox value in `FormData` object on form submission.

:::Note{tone="port" title="Effect UI"}
`defaultChecked` is not ported: the Model owns the checked state. A checkbox without
`checked` is a plain native checkbox, which the browser toggles and a form submits.
:::

```ts
import { Checkbox } from "mantine-effect"

const view = (h) =>
  h.form.children(
    Checkbox(h, { label: "Accept terms and conditions", name: "terms" }),
    h.button.attr("type", "submit").children("Submit")
  )
```

## States

::Demo{id="states"}

## Light variant

`Checkbox` supports `filled` (default), `outline` and `light` variants. With `variant: "light"`, checked and indeterminate states have a light background and a contrasting icon. Colors of the `light` variant are resolved with [theme.variantColorResolver](/theming/colors#colors-variant-resolver), the same way as in [Button](/core/button/) – `color` can be a key of `theme.colors` or any valid CSS color:

::Demo{id="light-variant"}

## Error state

Use the `error` option to display error message below the checkbox label.
If you want to apply error styles to checkbox without error message, use boolean `error` option.
If you want to display error message without applying error styles, set `withErrorStyles: false`.

::Demo{id="error"}

## Change icons

::Demo{id="icon"}

## Change icon color

Use the `iconColor` option to change the icon color. You can reference colors from `theme.colors` or use any valid CSS color:

::Demo{id="icon-color"}

## Indeterminate state

`Checkbox` supports indeterminate state. When the `indeterminate` option is set,
the `checked` option is ignored (checkbox always has checked styles):

::Demo{id="indeterminate"}

## Label with link

::Demo{id="anchor"}

## Checkbox with tooltip

You can change the target element to which the tooltip is attached:

- If the tooltip's `target` is the `id` of the checkbox, the tooltip is attached to the checkbox input
- If the checkbox is the tooltip's `children`, the tooltip is attached to the root element (contains label, input and other elements)

:::Note{tone="port" title="Effect UI"}
There are no refs, so there is no `refProp`. A `Tooltip` either wraps its target
(`children`) or names it by `id` (`target`).
:::

::Demo{id="tooltip"}

## Pointer cursor

By default, checkbox input and label have `cursor: default` (same as native `input[type="checkbox"]`).
To change the cursor to pointer, set `cursorType` on [theme](/theming/theme-object/):

::Demo{id="cursor-type"}

::AutoContrast{component="Checkbox"}

::Demo{id="auto-contrast"}

## Add custom sizes

You can add any number of custom sizes with [data-size](/styles/data-attributes/) attribute:

::Demo{id="custom-size"}

::WrapperProps{component="Checkbox"}

## Checkbox.Group

`CheckboxGroup` manages the state of multiple checkboxes, it accepts `value` and `onChange`
options, which are used to control the state of checkboxes inside the group. The `value` option should be an array of strings, where each string is the value of a checkbox.
The `onChange` option is a function that receives the new value as an array of strings and returns a message.

:::Note{tone="port" title="Effect UI"}
Mantine's `Checkbox.Group` reaches its checkboxes through React context. Here the
group's `children` is a function of the group: `group.item(value)` gives a checkbox
its `value`, `checked`, `onChange`, `disabled` and the group's size.
:::

```ts
import { Checkbox, CheckboxGroup } from "mantine-effect"

const view = (h, model) =>
  CheckboxGroup(h, {
    value: model.value,
    onChange: (value) => Msg.ChangedValue({ value }),
    children: (group) => [
      Checkbox(h, { label: "React", ...group.item("react") }),
      Checkbox(h, { label: "Svelte", ...group.item("svelte") })
    ]
  })
```

`CheckboxGroup` component supports all [Input.Wrapper](/core/input/#inputwrapper-component)
options.

::Demo{id="group-configurator"}

## Checkbox.Group disabled

::Demo{id="group-disabled"}

## maxSelectedValues

Use `maxSelectedValues` option to limit the number of selected values in `CheckboxGroup`.
When the limit is reached, the remaining checkboxes are disabled and cannot be selected.

::Demo{id="max-selected-values"}

## Checkbox.Group with @mantine/form

Example of using `CheckboxGroup` with [@mantine/form](https://mantine.dev/form/use-form/):

:::Note{tone="port" title="Effect UI"}
`@mantine/form` is not ported: the Model holds the values and the error, and `update`
validates them.
:::

::Demo{id="group-with-use-form"}

## Checkbox.Group with uncontrolled forms

`CheckboxGroup` can be used with uncontrolled forms, it renders a hidden input
which joins all checked values into a single string using `hiddenInputValuesSeparator` option.

Options for usage with uncontrolled forms:
- `name` – name attribute passed to the hidden input
- `hiddenInputValuesSeparator` – string used to join checked values into a single string, `','` by default
- `hiddenInputProps` – additional attributes passed to the hidden input

:::Note{tone="port" title="Effect UI"}
The hidden input holds the group's `value`, which the Model owns, so the group still
takes `value` and `onChange`.
:::

```ts
const view = (h, model) =>
  h.form.children(
    CheckboxGroup(h, {
      label: "Frameworks",
      name: "frameworks",
      hiddenInputValuesSeparator: "|",
      value: model.frameworks,
      onChange: (frameworks) => Msg.PickedFrameworks({ frameworks }),
      children: (group) => [
        Checkbox(h, { label: "React", ...group.item("react") }),
        Checkbox(h, { label: "Angular", ...group.item("ng") })
      ]
    }),
    h.button.attr("type", "submit").children("Submit")
  )
```

## Checkbox.Indicator

`CheckboxIndicator` looks exactly the same as the `Checkbox` component, but it does not
have any semantic meaning, it's just a visual representation of checkbox state. You
can use it in any place where you need to display checkbox state without any interaction
related to the indicator. For example, it is useful in cards based on buttons, trees, etc.

Note that `CheckboxIndicator` cannot be focused or selected with keyboard. It is not
accessible and should not be used as a replacement for the `Checkbox` component.

`CheckboxIndicator` supports the same `variant` values as `Checkbox`: `filled`, `outline` and `light`.

::Demo{id="indicator"}

## Checkbox.Card component

`CheckboxCard` component can be used as a replacement for `Checkbox` to build custom
cards/buttons/other things that work as checkboxes. The root element of the component
has `role="checkbox"` attribute, it is accessible by default and supports the same
keyboard interactions as `input[type="checkbox"]`.

:::Note{tone="port" title="Effect UI"}
A card has no context for its indicator: give the `CheckboxIndicator` inside it the
same `checked` as the card.
:::

::Demo{id="card"}

You can use `CheckboxCard` with `CheckboxGroup` the same way as the `Checkbox` component:

::Demo{id="card-group"}

::GetElementRef{component="Checkbox" refType="input"}

The example above reaches the checkbox input element. The root element is the
builder `Checkbox` returns: chain `.onMount(...)` or `.on(...)` on it.

::StylesApiSelectors{component="Checkbox"}

::Demo{id="styles-api"}

## Example: Table with row selection

::Demo{id="row-selection"}

## Example: Customize with Styles API

::Demo{id="customize"}

## wrapperProps

Most of the `Checkbox` options are passed down to the `input` element.
If you want to pass attributes to the root element instead, use the `wrapperProps` option.

```ts
import { Checkbox } from "mantine-effect"

const view = (h) => Checkbox(h, { label: "My checkbox", wrapperProps: { "data-root-element": "true" } })
```

:::Note{tone="port" title="Effect UI"}
`wrapperProps` takes attributes. For an event on the root, call `.on(...)` on the
builder `Checkbox` returns, as the customize example above does.
:::

## id attribute

By default, `Checkbox` generates a random `id` attribute for the input element
to associate it with the label. You can supply your own `id` attribute with `id` option.
It will be used in `id` attribute of the input element and `for` attribute of the label element.

```ts
import { Checkbox } from "mantine-effect"

const view = (h) => Checkbox(h, { id: "my-checkbox", label: "My checkbox" })
```

## Accessibility

Checkbox component is based on the native `input[type="checkbox"]` element, so it is accessible by default.

Set `aria-label` or `label` option to make the checkbox accessible for screen readers:

```ts
import { Checkbox } from "mantine-effect"

// Not ok, input is not labeled
const bad = (h) => Checkbox(h)

// Ok, input is labelled by aria-label
const goodAriaLabel = (h) => Checkbox(h, { attributes: { input: { "aria-label": "My checkbox" } } })

// Ok, input is labelled by label element
const goodLabel = (h) => Checkbox(h, { label: "My checkbox" })
```
