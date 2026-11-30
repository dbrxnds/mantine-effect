---
title: NativeSelect
description: Native select element based on Input
group: Inputs
props: NativeSelect
styles: NativeSelect
upstream: core/native-select
source: components/NativeSelect.ts
---

## Usage

::InputFeatures{component="NativeSelect" element="select"}

::Demo{id="usage"}

## Loading state

Set the `loading` option to display a loading indicator. By default, the loader is displayed on the right side of the input.
You can change the position with the `loadingPosition` option to `'left'` or `'right'`. This is useful for async operations like API calls, searches, or validations:

::Demo{id="loading"}

## Controlled

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { NativeSelect } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ PickedFramework: { value: Schema.String } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: ($, message) => Msg.match(message, { PickedFramework: ({ value }) => $.evolve({ value }) }),
  view: (h, model) =>
    NativeSelect(h, {
      value: model.value,
      onChange: (value) => Msg.PickedFramework({ value }),
      data: ["React", "Angular", "Svelte", "Vue"]
    })
})
```

## Uncontrolled

`NativeSelect` can be used with uncontrolled forms the same way as a native `select` element.
Set the `name` attribute to include native select value in the form's `submit` payload.

Example usage of uncontrolled `NativeSelect` in a form:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { NativeSelect } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ SubmittedForm: { framework: Schema.String } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ submitted: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ submitted: null }),
  update: ($, message) => Msg.match(message, { SubmittedForm: ({ framework }) => $.evolve({ submitted: framework }) }),
  view: (h) =>
    h.form.on("submit", ({ fields }) => Msg.SubmittedForm({ framework: fields.framework ?? "" })).children(
      NativeSelect(h, { label: "Select a framework", name: "framework", data: ["React", "Angular", "Svelte", "Vue"] }),
      h.button.attr("type", "submit").children("Submit")
    )
})
```

:::Note{tone="port" title="Effect UI"}
There is no `defaultValue`. Leave out `value` and the select keeps what the user picks, starting
from its first option, as a native select does. A form's `submit` handler gets its named fields
as plain data.
:::

## Adding options

`NativeSelect` allows passing options in two ways:

- `data` option array
- `children` option with `option` elements

Note that if `children` is used, the `data` will be ignored.

### data option

The `data` option accepts values in one of the following formats:

1. Array of strings:

```ts
import { NativeSelect } from "mantine-effect"

const view = (h) => NativeSelect(h, { data: ["React", "Angular", "Svelte", "Vue"] })
```

2. Array of objects with `label`, `value` and `disabled` keys:

```ts
import { NativeSelect } from "mantine-effect"

const view = (h) =>
  NativeSelect(h, {
    data: [
      { label: "React", value: "react" },
      { label: "Angular", value: "angular" },
      { label: "Svelte", value: "svelte", disabled: true },
      { label: "Vue", value: "vue" }
    ]
  })
```

3. Array of grouped options (string format):

```ts
import { NativeSelect } from "mantine-effect"

const view = (h) =>
  NativeSelect(h, {
    data: [
      { group: "Frontend libraries", items: ["React", "Angular", "Svelte", "Vue"] },
      { group: "Backend libraries", items: ["Express", "Koa", "Django"] }
    ]
  })
```

4. Array of grouped options (object format):

```ts
import { NativeSelect } from "mantine-effect"

const view = (h) =>
  NativeSelect(h, {
    data: [
      {
        group: "Frontend libraries",
        items: [
          { label: "React", value: "react" },
          { label: "Angular", value: "angular" },
          { label: "Vue", value: "vue", disabled: true }
        ]
      },
      {
        group: "Backend libraries",
        items: [
          { label: "Express", value: "express" },
          { label: "Koa", value: "koa" },
          { label: "Django", value: "django" }
        ]
      }
    ]
  })
```

Example of the `data` option with an array of grouped options:

::Demo{id="data"}

### children options

To add options with the `children` option, use `option` elements to add options and `optgroup`
elements to group them:

::Demo{id="options"}

## With dividers

Use `hr` elements to add dividers between options:

::Demo{id="dividers"}

::InputSections{component="NativeSelect"}

::Demo{id="sections"}

## Disabled state

::Demo{id="disabled"}

## Error state

::Demo{id="error"}

## Success state

::Demo{id="success"}

::StylesApiSelectors{component="NativeSelect"}

::Demo{id="styles-api"}

::InputAccessibility{component="NativeSelect"}
