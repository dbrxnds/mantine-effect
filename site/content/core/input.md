---
title: Input
description: Base component to create custom inputs
group: Inputs
props: Input, InputWrapper, InputLabel, InputPlaceholder, InputClearButton, InputBase
styles: Input, InputWrapper
upstream: core/input
source: components/Input.ts
---

## Disclaimer

**!important:** In most cases, you should not use `Input` in your application.
`Input` is a base for other inputs and was not designed to be used directly.
Use `Input` to create custom inputs. For other cases, prefer [TextInput](/core/text-input/)
or another component.

```ts
import { Input, InputWrapper, TextInput } from "mantine-effect"

// Incorrect usage, input is not accessible
const Incorrect = (h) => InputWrapper(h, { label: "Input label", children: Input(h) })

// Use TextInput instead of Input everywhere you want to use Input,
// it is accessible by default and includes InputWrapper
const Correct = (h) => TextInput(h, { label: "Input label", description: "Input description" })
```

## Usage

The `Input` component is used as a base for some other inputs ([NativeSelect](/core/native-select/), [TextInput](/core/text-input/), [Textarea](/core/textarea/), etc.).
The purpose of the `Input` is to provide shared styles and features to other inputs.

::Demo{id="usage"}

## Loading state

Set the `loading` option to display a loading indicator. By default, the loader is displayed on the right side of the input.
You can change the position with the `loadingPosition` option to `'left'` or `'right'`. This is useful for async operations like API calls, searches, or validations:

::Demo{id="loading"}

::InputSections{component="Input"}

::Demo{id="sections"}

## Change input element

Input is a [polymorphic component](https://mantine.dev/guides/polymorphic/), the default root element is `input`,
but it can be changed to any other element or component.

Example of using `Input` as `button` and `select`:

::Demo{id="component"}

:::Note{tone="port" title="Effect UI"}
The `component` option takes `"input"`, `"textarea"`, `"select"`, any other tag name or an
element builder. Content of a container element (a `button`'s label, a `select`'s options) is
the `children` option.
:::

## InputWrapper component

The `InputWrapper` component (Mantine's `Input.Wrapper`) is used in all other inputs
([TextInput](/core/text-input/), [NativeSelect](/core/native-select/), [Textarea](/core/textarea/), etc.)
under the hood. You _do not need to wrap your inputs with it, as it is already included in all of them_.
Use `InputWrapper` only when you want to create custom inputs.

::Demo{id="wrapper"}

:::Note{tone="port" title="Effect UI"}
Mantine's compound components are separate view functions here: `Input.Wrapper` is
`InputWrapper`, `Input.Label` is `InputLabel`, `Input.Description` is `InputDescription`,
`Input.Error` is `InputError`, `Input.Placeholder` is `InputPlaceholder` and
`Input.ClearButton` is `InputClearButton`. `InputWrapper` takes the control it wraps as its
`children` option.
:::

## inputWrapperOrder

`inputWrapperOrder` allows configuring the order of `InputWrapper` parts.
It accepts an array of four elements: `label`, `input`, `error` and `description`.
Note that it is not required to include all of them – you can use only those that you need.
Parts that are not included will not be rendered.

::Demo{id="input-wrapper-order"}

## inputContainer

With the `inputContainer` option, you can enhance inputs that use `InputWrapper` under the hood.
For example, you can add a [Tooltip](/core/tooltip/) to the [TextInput](/core/text-input/) when
the input is focused:

::Demo{id="input-container"}

:::Note{tone="port" title="Effect UI"}
`inputContainer` is a function that gets the field as a view node and returns what is drawn in
its place. Whether the input is focused lives in the demo's Model, set by the `onFocus` and
`onBlur` messages.
:::

## required and withAsterisk options

All components that are based on `InputWrapper` support `required` and `withAsterisk` options.
When set to true, both of these options will add a red asterisk to the end of the label.
The only difference is whether the input element will have the `required` attribute. Example with
the [TextInput](/core/text-input/) component:

```ts
import { TextInput } from "mantine-effect"

// Will display required asterisk and add `required` attribute to the input element
const RequiredDemo = (h) => TextInput(h, { label: "test-label", required: true })

// Will only display the asterisk, `required` attribute is not added to the input element
const AsteriskDemo = (h) => TextInput(h, { label: "test-label", withAsterisk: true })
```

## error option

All inputs that use `InputWrapper` under the hood support the `error` option.
When set to `true`, it will add a red border to the input. You can also pass content to display
an error message below the input. To only display an error message without a red border, set the `error` option
to content and `withErrorStyles: false`:

::Demo{id="error"}

## success option

All inputs that use `InputWrapper` under the hood support the `success` option.
When set to `true`, it will add a green border to the input. You can also pass content to display
a success message below the input. If both `error` and `success` options are set, `error` takes precedence:

::Demo{id="success"}

## InputLabel, InputDescription and InputError components

`InputLabel`, `InputError` and `InputDescription` components can be used to create custom
form layouts if the default `InputWrapper` layout does not meet your requirements.

::Demo{id="compound"}

## InputPlaceholder component

`InputPlaceholder` component can be used to add a placeholder to `Input` and `InputBase` components that are based on the `button` element
or do not support the placeholder property natively:

::Demo{id="placeholder"}

## InputClearButton component

Use the `InputClearButton` component to add a clear button to custom inputs
based on the `Input` component:

::Demo{id="clear-button"}

:::Note{tone="port" title="Effect UI"}
Mantine's `Input.ClearButton` reads the input's `size` from React context. `InputClearButton`
is a view function with no context to read, so pass it the input's `size`. A press sends its
`onPress` message.
:::

## Default options on theme

You can add [default props](/theming/default-props/) on the [theme](/theming/theme-object/)
to `Input` and `InputWrapper` components. These default options will be inherited by all inputs
that use `Input` and `InputWrapper` under the hood ([TextInput](/core/text-input/), [NativeSelect](/core/native-select/), [Textarea](/core/textarea/), etc.):

::Demo{id="default-props"}

## Shared default options for all inputs

Default options on `Input` and `InputWrapper` cascade to every component that is built on top of
them ([TextInput](/core/text-input/), [Textarea](/core/textarea/), [NumberInput](/core/number-input/),
[Select](/core/select/), [DateInput](https://mantine.dev/dates/date-input/), and others). This is the easiest way to apply
the same `size`, `radius`, `variant`, `withAsterisk` or any other shared option to all inputs at once.
Per-component default options always win over the shared ones, so you can still override individual
components when needed:

::Demo{id="shared-default-props"}

## Styles on theme

Same as with default options, you can use `Input` and `InputWrapper` [Styles API](/styles/styles-api/)
on the [theme](/theming/theme-object/) to add styles to all inputs:

::Demo{id="shared-styles"}

:::Note{tone="port" title="Effect UI"}
Mantine's demos import a CSS module. Here the stylesheet is a string rendered with
`InlineStyles`, and `classNames` names its classes. Any stylesheet your app loads works the same
way.
:::

## Change focus styles

Use `&:focus-within` selector to change inputs focus styles. You can apply these styles to
one component with `classNames` option or to all inputs with [Styles API](/styles/styles-api/)
on [theme](/theming/theme-object/).

::Demo{id="focus-styles"}

## InputBase component

`InputBase` component combines `Input` and `InputWrapper` components and supports `component` option:

::Demo{id="input-base"}

## Styles API

`Input` and `InputWrapper` components support [Styles API](/styles/styles-api) –
you can customize styles of any inner element with `classNames` and `styles` options.

`Input` Styles API selectors:

::Demo{id="styles-api"}

`InputWrapper` Styles API selectors:

::Demo{id="wrapper-styles-api"}

::GetElementRef{component="Input" refType="input"}

## Accessibility

If you use `Input` component without associated label element, set `aria-label`:

```ts
import { Input } from "mantine-effect"

// ok – the input is labelled by the aria-label
const WithAriaLabel = (h) => Input(h, { "aria-label": "Your email" })

// ok – the input is labelled by the label element
const WithLabel = (h) =>
  h.div.children(
    h.label.attr("for", "my-email").children("Your email"),
    Input(h, { id: "my-email" })
  )
```

When you use `Input` with `InputWrapper` it is required to set `id` on both components
to connect label and other elements with the input:

```ts
import { Input, InputWrapper } from "mantine-effect"

const Demo = (h) =>
  InputWrapper(h, { label: "Your email", id: "your-email", children: Input(h, { id: "your-email" }) })
```

You can use `h.id` to generate unique ids:

```ts
import { Input, InputWrapper } from "mantine-effect"

const Demo = (h) => {
  const id = h.id("your-email")
  return InputWrapper(h, { label: "Your email", id, children: Input(h, { id }) })
}
```
