---
title: SegmentedControl
description: A linear set of two or more segments
group: Inputs
props: SegmentedControl
styles: SegmentedControl
upstream: core/segmented-control
source: components/SegmentedControl.ts
---

## Usage

::Demo{id="usage"}

## Controlled

The Model owns the value, and `onChange` maps the picked segment's value to a message:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { SegmentedControl } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ PickedFramework: { value: Schema.String } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "react" }),
  update: { PickedFramework: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    SegmentedControl(h, {
      value: model.value,
      onChange: (value) => Msg.PickedFramework({ value }),
      data: [
        { label: "React", value: "react" },
        { label: "Angular", value: "ng" },
        { label: "Vue", value: "vue" },
        { label: "Svelte", value: "svelte" }
      ]
    })
})
```

## Uncontrolled

`SegmentedControl` can be used with forms the same way as a native input element.
Set the `name` attribute to include segmented control value in `FormData` object on form submission.

:::Note{tone="port" title="Effect UI"}
`defaultValue` is not ported: the Model owns the value. Without `value`, the first
enabled segment shows as active, as Mantine's uncontrolled fallback, and the segments
are native radios a form submits.
:::

```ts
import { SegmentedControl } from "mantine-effect"

const view = (h, model) =>
  h.form.children(
    SegmentedControl(h, {
      name: "framework",
      value: model.framework,
      onChange: (framework) => Msg.PickedFramework({ framework }),
      data: [
        { label: "React", value: "react" },
        { label: "Angular", value: "ng" },
        { label: "Vue", value: "vue" },
        { label: "Svelte", value: "svelte" }
      ]
    }),
    h.button.attr("type", "submit").children("Submit")
  )
```

## Data prop

`SegmentedControl` supports two different data formats:

1. An array of primitive values – used when `value` and `label` are the same
2. An array of objects – used when `value` and `label` are different

```ts
import { SegmentedControl } from "mantine-effect"

const arrayOfStrings = (h) => SegmentedControl(h, { data: ["React", "Angular", "Svelte", "Vue"] })

const arrayOfObjects = (h) =>
  SegmentedControl(h, {
    data: [
      { value: "React", label: "React" },
      { value: "Angular", label: "Angular" },
      { value: "Svelte", label: "Svelte" },
      { value: "Vue", label: "Vue" }
    ]
  })
```

## Generic value type

`SegmentedControl` supports generic value type. You can pass primitive values (numbers, strings, boolean, null)
as the type argument. The generic type is used for `value`, `defaultValue`, `onChange` and `data` props.

:::Note{tone="port" title="Effect UI"}
`SegmentedControl` is not generic: its `value`, `onChange` and the items' `value` are
strings (a number in `data` becomes its string). Map a string back to your own type in
`update`, or narrow it with a Schema.
:::

::Demo{id="generic"}

Example with strings union:

```ts
import { SegmentedControl } from "mantine-effect"

type Fruit = "orange" | "grape" | "apple"

const view = (h, model) =>
  SegmentedControl(h, {
    value: model.fruit,
    onChange: (value) => Msg.PickedFruit({ fruit: value as Fruit }),
    data: [
      { value: "orange", label: "Orange" },
      { value: "grape", label: "Grape" },
      { value: "apple", label: "Apple" }
    ]
  })
```

## Disabled

To disable a `SegmentedControl` item, use the array of objects `data` format and set `disabled: true`
on the item that you want to disable. To disable the entire component, use the `disabled` option.

::Demo{id="disabled"}

## React node as label

You can use any view as a label:

::Demo{id="labels"}

## Color

By default, `SegmentedControl` uses `theme.white` with shadow in the light color scheme and `var(--mantine-color-dark-6)` background color for the indicator.
Set the `color` option to change the indicator `background-color`:

::Demo{id="configurator"}

## Auto contrast

`SegmentedControl` supports `autoContrast` option. If set to `true`, the label text color will automatically adjust
to ensure optimal contrast against the indicator background color:

::Demo{id="auto-contrast"}

## Transitions

Change transition properties with:

- `transitionDuration` – all transitions duration in ms, `200` by default
- `transitionTimingFunction` – all transitions timing function, `ease` by default

::Demo{id="transitions"}

## readOnly

Set the `readOnly` option to prevent the value from being changed:

::Demo{id="read-only"}

::StylesApiSelectors{component="SegmentedControl"}

::Demo{id="styles-api"}

## Accessibility and usability

`SegmentedControl` uses radio inputs under the hood, so it is accessible by default with no extra steps required if you have text in labels.
The component supports the same keyboard events as a regular radio group.

If you do not have text in labels (for example, when you want to use `SegmentedControl` with icons only),
use [VisuallyHidden](/core/visually-hidden) to make the component accessible:

::Demo{id="icons-only"}
