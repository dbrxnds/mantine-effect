---
title: Textarea
description: Autosize or regular textarea
group: Inputs
props: Textarea
styles: Textarea
upstream: core/textarea
source: components/Textarea.ts
---

## Usage

::InputFeatures{component="Textarea" element="textarea"}

::Demo{id="configurator"}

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
import { Textarea } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ UpdatedValue: { value: Schema.String } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: ($, message) => Msg.match(message, { UpdatedValue: ({ value }) => $.evolve({ value }) }),
  view: (h, model) => Textarea(h, { value: model.value, onChange: (value) => Msg.UpdatedValue({ value }) })
})
```

## Uncontrolled

`Textarea` can be used with uncontrolled forms the same way as a native `textarea` element.
Set the `name` attribute to include textarea value in the form's `submit` payload.

Example usage of uncontrolled `Textarea` in a form:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Textarea } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ SubmittedForm: { text: Schema.String } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ submitted: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ submitted: null }),
  update: ($, message) => Msg.match(message, { SubmittedForm: ({ text }) => $.evolve({ submitted: text }) }),
  view: (h) =>
    h.form.on("submit", ({ fields }) => Msg.SubmittedForm({ text: fields.message ?? "" })).children(
      Textarea(h, { label: "Enter your message", name: "message" }),
      h.button.attr("type", "submit").children("Submit")
    )
})
```

:::Note{tone="port" title="Effect UI"}
There is no `defaultValue`. Leave out `value` and the field keeps what the user types, as a
native textarea does. A form's `submit` handler gets its named fields as plain data, so there is no
`FormData` to build.
:::

## Bottom section

Use the `bottomSection` option to render content inside the input border at the bottom.
This is useful for displaying character counters, hints, or other supplementary information:

::Demo{id="bottom-section"}

## Autosize

The autosize textarea height grows until maxRows are reached or indefinitely if maxRows is not set:

::Demo{id="autosize"}

## Enable resize

By default, [resize](https://developer.mozilla.org/en-US/docs/Web/CSS/resize) is `none`;
to enable it, set the `resize` option to `vertical` or `both`:

::Demo{id="resize"}

## Error state

::Demo{id="error"}

## Success state

::Demo{id="success"}

## Disabled state

::Demo{id="disabled"}

::StylesApiSelectors{component="Textarea"}

::Demo{id="styles-api"}

::GetElementRef{component="Textarea" refType="textarea"}

::InputAccessibility{component="Textarea"}
