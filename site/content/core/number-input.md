---
title: NumberInput
description: Capture number from user
group: Inputs
props: NumberInput
styles: NumberInput
upstream: core/number-input
source: components/NumberInput.ts
---

## Usage

`NumberInput` is based on [react-number-format](https://www.npmjs.com/package/react-number-format).
It supports most of the props from the `NumericFormat` component in the original package.

:::Note{tone="port" title="Effect UI"}
react-number-format's formatting is ported line by line into `NumberInput`, with no dependency:
`prefix`, `suffix`, `thousandSeparator`, `thousandsGroupStyle`, `decimalSeparator`,
`allowedDecimalSeparators`, `decimalScale`, `fixedDecimalScale`, `allowNegative`,
`allowDecimal`, `allowLeadingZeros` and `isAllowed`.
:::

::InputFeatures{component="NumberInput" element="input"}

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
import { NumberInput } from "mantine-effect"

const NumberValue = Schema.Union([Schema.Number, Schema.String, Schema.BigInt])

const Msg = UiSchema.TaggedEnum({ UpdatedValue: { value: NumberValue } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: NumberValue }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: ($, message) => Msg.match(message, { UpdatedValue: ({ value }) => $.evolve({ value }) }),
  view: (h, model) => NumberInput(h, { value: model.value, onChange: (value) => Msg.UpdatedValue({ value }) })
})
```

:::Note{tone="port" title="Effect UI"}
`NumberInput` always draws its formatted `value` (`""` when left out), so the value has to live
in your Model for typing to stick: every demo on this page keeps it there. `onChange` is typed
`number | string | bigint`, so the Model's Schema includes `Schema.BigInt` even when bigint mode
isn't used.
:::

## Uncontrolled

`NumberInput` can be used in forms the same way as a native `input[type="number"]`.
Set the `name` attribute to include number input value in the form's `submit` payload.

Example usage of `NumberInput` in a form:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { NumberInput } from "mantine-effect"

const NumberValue = Schema.Union([Schema.Number, Schema.String, Schema.BigInt])

const Msg = UiSchema.TaggedEnum({ UpdatedQuantity: { value: NumberValue }, SubmittedForm: { quantity: Schema.String } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ quantity: NumberValue, submitted: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ quantity: 1, submitted: null }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedQuantity: ({ value }) => $.evolve({ quantity: value }),
      SubmittedForm: ({ quantity }) => $.evolve({ submitted: quantity })
    }),
  view: (h, model) =>
    h.form.on("submit", ({ fields }) => Msg.SubmittedForm({ quantity: fields.quantity ?? "" })).children(
      NumberInput(h, {
        label: "Enter quantity",
        name: "quantity",
        min: 1,
        max: 100,
        value: model.quantity,
        onChange: (value) => Msg.UpdatedQuantity({ value })
      }),
      h.button.attr("type", "submit").children("Submit")
    )
})
```

:::Note{tone="port" title="Effect UI"}
There is no `defaultValue`: the initial value is the Model's (`init`). The form's `submit`
handler gets the field's text as plain data.
:::

## Value type

The `value` option and the value `onChange` gets can be either string or number. In all cases
when the `NumberInput` value can be represented as a number, the `onChange` function is called
with a number (for example `55`, `1.28`, `-100`, etc.). But there are several cases when
it is not possible to represent the value as a number:

- Empty state is represented as an empty string – `''`
- A standalone minus sign is represented as a string – `'-'`
- Numbers that are larger than `Number.MAX_SAFE_INTEGER - 1` or smaller than `Number.MIN_SAFE_INTEGER + 1` are represented as strings – `'90071992547409910'`
- Numbers with trailing decimal separators or trailing decimal zeros are represented as strings – `'0.'`, `'0.0'`, `'-0.00'`, etc.

## BigInt values

`NumberInput` also supports `bigint` values. BigInt mode is inferred from `value`:

- `value` can be `bigint | string`
- `onChange` receives `bigint | string`
- `min`, `max`, `step`, and `startValue` support `bigint`
- BigInt mode is integer-only (`allowDecimal`/decimal formatting options do not enable decimal parsing)

`string` is still used as a fallback for intermediate states (for example `''` or `'-'`).

::Demo{id="big-int"}

:::Note{tone="port" title="Effect UI"}
Mantine infers bigint mode from the first value and remembers it. Here the type of `value`, or
of `min`, `max`, `step` or `startValue`, decides on every render.
:::

## onChange vs onValueChange

Mantine's `NumberInput` provides two callback props for handling value changes:

- **`onChange`**: Receives a simplified value (`number | string` in default mode, `bigint | string` in BigInt mode). This is the recommended callback for most use cases. The value is a number/bigint when possible, and a string in edge cases (empty input, very large numbers, trailing decimals, intermediate BigInt input states).

- **`onValueChange`**: Receives the full payload from `react-number-format`, which includes:
  - `floatValue`: The numeric value (or `undefined`)
  - `formattedValue`: The formatted string value (with prefix/suffix/separators)
  - `value`: The raw unformatted string value
  - Additional metadata about the change source

Use `onValueChange` when you need access to the formatted value or metadata about the change (e.g., whether it came from user typing, increment/decrement buttons, or programmatic changes). For simple form handling, `onChange` is sufficient.

:::Note{tone="port" title="Effect UI"}
One event sends one message, so there is no `onValueChange`: its payload is `onChange`'s second
argument, with `formattedValue`, `value`, `floatValue` and `source` (`"event"`, `"increment"`,
`"decrement"`, `"blur"` or `"paste"`).
:::

```ts
import { NumberInput } from "mantine-effect"

const view = (h, model) =>
  NumberInput(h, {
    prefix: "$",
    thousandSeparator: ",",
    value: model.price,
    // value: 1234
    // details: { floatValue: 1234, formattedValue: "$1,234", value: "1234", source: "event" }
    onChange: (value, details) => Msg.UpdatedPrice({ value, formattedValue: details.formattedValue })
  })
```

## min and max

Set the `min` and `max` options to limit the input value:

::Demo{id="min-max"}

## Clamp behavior

By default, the value is clamped when the input is blurred. If you set `clampBehavior: "strict"`,
it will not be possible to enter a value outside of the min/max range. Note that this option
may cause issues if you have tight `min` and `max`, for example `min: 10` and `max: 20`.
If you need to disable value clamping entirely, set `clampBehavior: "none"`.

::Demo{id="strict-clamp"}

## Boundary callbacks

Mantine's `onMinReached` and `onMaxReached` call a function when the value hits the `min` or `max` boundary.
These callbacks are triggered when the user attempts to increment beyond `max` or decrement below `min`
using the controls or keyboard arrows.

:::Note{tone="port" title="Effect UI"}
The step that hits a bound sends `onChange` with `details.reached` set to `"min"` or `"max"`:
map it to a message of its own.
:::

```ts
import { NumberInput } from "mantine-effect"

const view = (h, model) =>
  NumberInput(h, {
    min: 0,
    max: 100,
    value: model.value,
    onChange: (value, { reached }) =>
      reached === "min"
        ? Msg.ReachedMinimum({ value })
        : reached === "max"
        ? Msg.ReachedMaximum({ value })
        : Msg.UpdatedValue({ value })
  })
```

## Select all on focus

Set `selectAllOnFocus` to automatically select the entire input value when the field receives focus.
This is useful when you expect users to replace the value rather than edit it:

```ts
import { NumberInput } from "mantine-effect"

const view = (h, model) =>
  NumberInput(h, { selectAllOnFocus: true, value: model.value, onChange: (value) => Msg.UpdatedValue({ value }) })
```

## Prefix and suffix

Set the `prefix` and `suffix` options to add a given string to the start or end of the input value:

::Demo{id="prefix-suffix"}

## Negative numbers

By default, negative numbers are allowed. Set `allowNegative: false` to allow only positive numbers.

::Demo{id="allow-negative"}

## Decimal numbers

By default, decimal numbers are allowed. Set `allowDecimal: false` to allow only integers.

::Demo{id="allow-decimal"}

## Decimal scale

The `decimalScale` controls how many decimal places are allowed:

::Demo{id="decimal-scale"}

## Fixed decimal scale

Set `fixedDecimalScale` to always display a fixed number of decimal places:

::Demo{id="fixed-decimal-scale"}

## Decimal separator

Set `decimalSeparator` to change the decimal separator character:

::Demo{id="decimal-separator"}

## Thousand separator

Set the `thousandSeparator` option to separate thousands with a character. You can control
the grouping logic with `thousandsGroupStyle`, which accepts: `thousand`, `lakh`, `wan`, `none` values.

::Demo{id="thousands-separator"}

## Trim leading zeros on blur

By default, leading zeros are removed when the input loses focus (e.g., `00100` becomes `100`).
You can disable this behavior by setting `trimLeadingZeroesOnBlur: false`:

::Demo{id="trim-leading-zeroes"}

::InputSections{component="NumberInput"}

::Demo{id="sections"}

## Increment/decrement controls

By default, the right section is occupied by increment and decrement buttons.
To hide them, set the `hideControls` option. You can also use the `rightSection` option to render anything
in the right section to replace the default controls.

::Demo{id="right-section"}

## Increment/decrement on hold

Set the `stepHoldDelay` and `stepHoldInterval` options to define behavior when increment/decrement controls are clicked and held:

::Demo{id="hold"}

## Custom increment and decrement controls

Mantine hands out `increment` and `decrement` functions through a ref (`handlersRef`) to create custom controls:

::Demo{id="handlers"}

:::Note{tone="port" title="Effect UI"}
There is no `handlersRef`: the value is the Model's, so your own controls send messages, and
`update` steps the value with `incrementNumber` and `decrementNumber`, the same functions the
input's controls use (with the same `step`, `min` and `max`).
:::

## Error state

::Demo{id="error"}

## Success state

::Demo{id="success"}

## Disabled state

::Demo{id="disabled"}

::StylesApiSelectors{component="NumberInput"}

::Demo{id="styles-api"}

::GetElementRef{component="NumberInput" refType="input"}

::InputAccessibility{component="NumberInput"}
