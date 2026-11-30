---
title: TextInput
description: Capture string input from user
group: Inputs
props: TextInput
styles: TextInput
upstream: core/text-input
source: components/TextInput.ts
---

## Usage

::InputFeatures{component="TextInput" element="input"}

::Demo{id="usage"}

## Loading state

Set the `loading` option to display a loading indicator. By default, the loader is displayed on the right side of the input.
You can change the position with the `loadingPosition` option to `'left'` or `'right'`. This is useful for async operations like API calls, searches, or validations:

::Demo{id="loading"}

## Controlled

The value lives in your component's Model: `value` comes in, and `onChange` maps what the user
typed to a message.

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { TextInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ UpdatedValue: { value: Schema.String } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: ($, message) => Msg.match(message, { UpdatedValue: ({ value }) => $.evolve({ value }) }),
  view: (h, model) => TextInput(h, { value: model.value, onChange: (value) => Msg.UpdatedValue({ value }) })
})
```

## Uncontrolled

`TextInput` can be used with uncontrolled forms the same way as a native `input[type="text"]`.
Set the `name` attribute to include text input value in the form's `submit` payload.

Example usage of uncontrolled `TextInput` in a form:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { TextInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ SubmittedForm: { name: Schema.String } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ submitted: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ submitted: null }),
  update: ($, message) => Msg.match(message, { SubmittedForm: ({ name }) => $.evolve({ submitted: name }) }),
  view: (h) =>
    h.form.on("submit", ({ fields }) => Msg.SubmittedForm({ name: fields.name ?? "" })).children(
      TextInput(h, { label: "Enter your name", name: "name" }),
      h.button.attr("type", "submit").children("Submit")
    )
})
```

:::Note{tone="port" title="Effect UI"}
There is no `defaultValue`. Leave out `value` and the field keeps what the user types, as a
native input does. A form's `submit` handler gets its named fields as plain data, so there is no
`FormData` to build.
:::

::InputSections{component="TextInput"}

::Demo{id="sections"}

## Error state

::Demo{id="error"}

## Success state

::Demo{id="success"}

## Disabled state

::Demo{id="disabled"}

::StylesApiSelectors{component="TextInput"}

::Demo{id="styles-api"}

::GetElementRef{component="TextInput" refType="input"}

::InputAccessibility{component="TextInput"}
