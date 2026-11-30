---
title: JsonInput
description: Capture json data from user
group: Inputs
props: JsonInput
styles: JsonInput
upstream: core/json-input
source: components/JsonInput.ts
---

## Usage

`JsonInput` is based on the [Textarea](/core/textarea/) component.
It includes JSON validation logic and an option to format the input value on blur:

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
import { JsonInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ UpdatedValue: { value: Schema.String } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: ($, message) => Msg.match(message, { UpdatedValue: ({ value }) => $.evolve({ value }) }),
  view: (h, model) => JsonInput(h, { value: model.value, onChange: (value) => Msg.UpdatedValue({ value }) })
})
```

:::Note{tone="port" title="Effect UI"}
`JsonInput` always draws its `value` (`""` when left out), since it validates and formats that
text: keep the value in your Model, as every demo on this page does. `formatOnBlur` sends the
formatted text through `onChange`.
:::

## Uncontrolled

`JsonInput` can be used in forms the same way as a native `textarea` element.
Set the `name` attribute to include json input value in the form's `submit` payload.

Example usage of `JsonInput` in a form:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { JsonInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ UpdatedValue: { value: Schema.String }, SubmittedForm: { data: Schema.String } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.String, submitted: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: "{}", submitted: null }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedValue: ({ value }) => $.evolve({ value }),
      SubmittedForm: ({ data }) => $.evolve({ submitted: data })
    }),
  view: (h, model) =>
    h.form.on("submit", ({ fields }) => Msg.SubmittedForm({ data: fields.data ?? "" })).children(
      JsonInput(h, {
        label: "Enter JSON",
        name: "data",
        formatOnBlur: true,
        value: model.value,
        onChange: (value) => Msg.UpdatedValue({ value })
      }),
      h.button.attr("type", "submit").children("Submit")
    )
})
```

:::Note{tone="port" title="Effect UI"}
There is no `defaultValue`: the initial value is the Model's (`init`). The form's `submit`
handler gets its named fields as plain data.
:::

## Custom serialization

You can provide custom `serialize` and `deserialize` functions to support data formats beyond standard JSON.
This is useful when you need to handle types like `Date`, `Map`, `Set`, `undefined`, or other non-JSON-serializable values.

The example below shows how to use [superjson](https://github.com/blitz-js/superjson) library to handle extended data types:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { JsonInput } from "mantine-effect"
import superjson from "superjson"

const Msg = UiSchema.TaggedEnum({ UpdatedValue: { value: Schema.String } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({
    value: superjson.stringify(
      {
        name: "John Doe",
        createdAt: new Date(),
        tags: new Set(["admin", "user"]),
        metadata: new Map([["role", "developer"]])
      },
      null,
      2
    )
  }),
  update: ($, message) => Msg.match(message, { UpdatedValue: ({ value }) => $.evolve({ value }) }),
  view: (h, model) =>
    JsonInput(h, {
      label: "Extended JSON with superjson",
      description: "Supports Date, Map, Set, BigInt, RegExp, and more",
      placeholder: "Enter extended JSON",
      value: model.value,
      onChange: (value) => Msg.UpdatedValue({ value }),
      serialize: (value) => superjson.stringify(value, null, 2),
      deserialize: superjson.parse,
      validationError: "Invalid extended JSON format",
      formatOnBlur: true,
      autosize: true,
      minRows: 6
    })
})
```

The `deserialize` function must throw an error when the input is invalid. Both `serialize` and `deserialize`
functions are used for formatting when `formatOnBlur` is enabled.

## Input props

::InputFeatures{component="JsonInput" element="textarea"}

::Demo{id="configurator"}

## Success state

::Demo{id="success"}

## Disabled state

::Demo{id="disabled"}

::StylesApiSelectors{component="JsonInput"}

::Demo{id="styles-api"}

::GetElementRef{component="JsonInput" refType="textarea"}

::InputAccessibility{component="JsonInput"}
