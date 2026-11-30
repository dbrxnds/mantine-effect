---
title: PasswordInput
description: Capture password data from user
group: Inputs
props: PasswordInput
styles: PasswordInput
upstream: core/password-input
source: components/PasswordInput.ts
---

## Usage

::InputFeatures{component="PasswordInput" element="input"}

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
Whether the password shows is the caller's: pass `visible` and map `onVisibilityChange` to a
message, as the demos do. There is no uncontrolled `defaultVisible`: without `visible` the
password stays hidden and the toggle only sends `onVisibilityChange`.
:::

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
import { PasswordInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ UpdatedValue: { value: Schema.String } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: ($, message) => Msg.match(message, { UpdatedValue: ({ value }) => $.evolve({ value }) }),
  view: (h, model) => PasswordInput(h, { value: model.value, onChange: (value) => Msg.UpdatedValue({ value }) })
})
```

## Uncontrolled

`PasswordInput` can be used with uncontrolled forms the same way as a native `input[type="password"]`.
Set the `name` attribute to include password input value in the form's `submit` payload.

Example usage of uncontrolled `PasswordInput` in a form:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { PasswordInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ SubmittedForm: { password: Schema.String } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ submitted: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ submitted: null }),
  update: ($, message) => Msg.match(message, { SubmittedForm: ({ password }) => $.evolve({ submitted: password }) }),
  view: (h) =>
    h.form.on("submit", ({ fields }) => Msg.SubmittedForm({ password: fields.password ?? "" })).children(
      PasswordInput(h, { label: "Enter your password", name: "password" }),
      h.button.attr("type", "submit").children("Submit")
    )
})
```

:::Note{tone="port" title="Effect UI"}
There is no `defaultValue`. Leave out `value` and the field keeps what the user types, as a
native input does. A form's `submit` handler gets its named fields as plain data, so there is no
`FormData` to build.
:::

## Controlled visibility toggle

Control the visibility state with the `visible` and `onVisibilityChange` options.
For example, the options can be used to sync visibility state between two inputs:

::Demo{id="controlled-visibility"}

## Change visibility toggle icon

To change the visibility toggle icon, pass a function that gets `reveal` and returns the icon to `visibilityToggleIcon`:

::Demo{id="visibility-icon"}

## Strength meter example

Password strength meter example with the [Progress](/core/progress/) and [Popover](/core/popover/) components:

::Demo{id="strength-meter"}

## Usage without visibility toggle

If you do not need the visibility toggle button, use the [TextInput](/core/text-input/) component instead:

```ts
import { TextInput } from "mantine-effect"

const view = (h) => TextInput(h, { type: "password" })
```

::InputSections{component="PasswordInput"}

Note that when the `rightSection` option is used, the visibility toggle button is not rendered.

::Demo{id="sections"}

## Error state

::Demo{id="error"}

## Success state

::Demo{id="success"}

## Disabled

When the `disabled` option is set, the visibility toggle button is hidden:

::Demo{id="disabled"}

::StylesApiSelectors{component="PasswordInput"}

::Demo{id="styles-api"}

::GetElementRef{component="PasswordInput" refType="input"}

::InputAccessibility{component="PasswordInput"}

To set `aria-label` on the visibility toggle button, use the `visibilityToggleButtonProps` option:

```ts
import { PasswordInput } from "mantine-effect"

const view = (h) =>
  PasswordInput(h, {
    label: "Password",
    visibilityToggleButtonProps: {
      "aria-label": "Toggle password visibility"
    }
  })
```

### Visibility toggle focus

By default, the visibility toggle button is excluded from the tab order (`tabindex="-1"`).
This mimics the native browser password reveal control and keeps the form flow uninterrupted:
pressing `Tab` moves focus to the next field rather than to the toggle button.
The toggle remains operable with a mouse, touch and assistive technologies that navigate by element rather than by tab order.

If your users expect to reach the toggle with `Tab`, set the `visibilityToggleFocusable` option.
The button then receives `tabindex="0"` and can be activated with `Enter` or `Space`:

::Demo{id="visibility-toggle-focusable"}

To apply this behavior to every `PasswordInput` in your application, set the option in the [theme](/theming/theme-object/):

```ts
import { createMantine } from "mantine-effect"

export const mantine = createMantine({
  components: {
    PasswordInput: {
      defaultProps: {
        visibilityToggleFocusable: true
      }
    }
  }
})
```
