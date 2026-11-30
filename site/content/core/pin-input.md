---
title: PinInput
description: Capture pin code or one time password from the user
group: Inputs
props: PinInput
styles: PinInput
upstream: core/pin-input
source: components/PinInput.ts
---

## Usage

::Demo{id="configurator"}

## Controlled

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { PinInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ UpdatedCode: { value: Schema.String } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: ($, message) => Msg.match(message, { UpdatedCode: ({ value }) => $.evolve({ value }) }),
  // PinInput returns Mantine's fragment (the cells and the hidden input); a view returns one node.
  view: (h, model) => h.div.children(...PinInput(h, { value: model.value, onChange: (value) => Msg.UpdatedCode({ value }) }))
})
```

:::Note{tone="port" title="Effect UI"}
Each cell always draws its character of `value` (`""` when left out), so the code has to live in
your Model for typing to stick, as in every demo on this page. `PinInput` returns Mantine's
fragment, the cells' group and the hidden input, as a pair: spread it into a parent. Mantine's `onComplete` is
`onChange`'s second argument: `{ completed }` is `true` for the edit that fills the last empty
cell.
:::

## Uncontrolled

`PinInput` can be used in forms the same way as a native input element.
Set the `name` attribute to include pin input value in the form's `submit` payload.

Example usage of `PinInput` in a form:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { PinInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ UpdatedCode: { value: Schema.String }, SubmittedForm: { pin: Schema.String } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.String, submitted: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: "", submitted: null }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedCode: ({ value }) => $.evolve({ value }),
      SubmittedForm: ({ pin }) => $.evolve({ submitted: pin })
    }),
  view: (h, model) =>
    h.form.on("submit", ({ fields }) => Msg.SubmittedForm({ pin: fields.pin ?? "" })).children(
      ...PinInput(h, {
        name: "pin",
        length: 4,
        oneTimeCode: true,
        value: model.value,
        onChange: (value) => Msg.UpdatedCode({ value })
      }),
      h.button.attr("type", "submit").children("Submit")
    )
})
```

:::Note{tone="port" title="Effect UI"}
There is no `defaultValue`: the initial code is the Model's (`init`). With `name`, the hidden
input after the cells carries the whole code into the form's `submit` payload.
:::

## Regex type

You can use a regular expression to validate user input. Characters that do not match the given expression
will be disregarded. For example, to create a `PinInput` that will accept only numbers from `0` to `3`,
set `type: /^[0-3]+/`:

::Demo{id="regexp"}

## One time code

Some operating systems expose the last received SMS code to be used by applications like your keyboard.
If the current form input asks for this code, your keyboard adapts and proposes the code as a keyboard suggestion.
The `oneTimeCode` option makes your input set `autocomplete="one-time-code"` which allows using that feature.

```ts
import { PinInput } from "mantine-effect"

const OneTimeCodeInput = (h, model) =>
  h.div.children(...PinInput(h, { oneTimeCode: true, value: model.code, onChange: (code) => Msg.UpdatedCode({ code }) }))
```

## Success state

::Demo{id="success"}

::StylesApiSelectors{component="PinInput"}

::Demo{id="styles-api"}

## Accessibility

Inputs do not have associated labels. Set `ariaLabel` to make the component visible to screen readers:

```ts
import { PinInput } from "mantine-effect"

const Accessibility = (h, model) =>
  h.div.children(...PinInput(h, { ariaLabel: "One time code", value: model.code, onChange: (code) => Msg.UpdatedCode({ code }) }))
```

:::Note{tone="port" title="Effect UI"}
Mantine's `aria-label` prop is the `ariaLabel` option here; each cell gets it.
:::
