---
title: MaskInput
description: Input with mask pattern for formatted text entry
group: Inputs
props: MaskInput
styles: MaskInput
upstream: core/mask-input
source: components/MaskInput.ts
---

## Usage

`MaskInput` is a wrapper around [useMask](https://mantine.dev/hooks/use-mask/) hook. It supports all mask options
and standard input options (label, description, error, etc.). The `mask` string defines the expected
format, see [mask pattern syntax](#mask-pattern-syntax).

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
There are no hooks: `useMask`'s options are `MaskInput`'s, and its helpers (`formatMask`,
`unformatMask`, `isMaskComplete`, `generatePattern`) are exported from `mantine-effect`. Leave
out `value` and the field keeps what the user types; with `value`, `onChange(value, details)`
reports each change, and `details` carries Mantine's `onChangeRaw` (`rawValue`) and
`onComplete` (`completed`).
:::

## Dynamic mask

Use the `modify` option to change the mask based on the current input value.
This example switches between standard and American Express credit card formats:

::Demo{id="dynamic"}

## Custom tokens

Override or extend the built-in token map with the `tokens` option:

::Demo{id="custom-tokens"}

## Regex array format

For complex masks where built-in tokens are not enough, pass an array of
string literals and `RegExp` objects:

::Demo{id="regex"}

## Transform

Use the `transform` option to convert each character before validation.
This example auto-uppercases input so the `A` token accepts lowercase letters:

::Demo{id="transform"}

## Disabled state

::Demo{id="disabled"}

## Error state

::Demo{id="error"}

## Success state

::Demo{id="success"}

## Reset value

Mantine's `MaskInput` is uncontrolled internally – setting `value` from a parent will not clear it,
so Mantine hands out a function that clears the input value imperatively through the `resetRef` prop.

::Demo{id="reset-ref"}

:::Note{tone="port" title="Effect UI"}
There is no `resetRef`: `value` is controlled, so keep it in your Model and set it to `""` to
clear the input.
:::

## With use-form

Mantine's example passes the initial value to [use-form](https://mantine.dev/form/use-form/) with `defaultValue`
and writes the raw (unmasked) value to the form state in `onChangeRaw`:

::Demo{id="with-use-form"}

:::Note{tone="port" title="Effect UI"}
`@mantine/form` isn't ported: a form's values live in your Model (validate them with
`Validation` from `@effect/ui`). `onChange` reports the masked text for the field and the raw
value in `details.rawValue`, so the Model keeps both, and the form's `submit` handler reads them
from the Model.
:::

## Mask pattern syntax

Each character of the mask string is either a **token** (editable slot)
or a **literal** (fixed character inserted automatically).

### Built-in tokens

- `9` – any single digit (`[0-9]`)
- `a` – any single letter (`[A-Za-z]`)
- `A` – any uppercase letter (`[A-Z]`)
- `*` – any alphanumeric character (`[A-Za-z0-9]`)
- `#` – digit or sign (`[-+0-9]`)

### Optional segments

Append `?` after the last required character to mark remaining slots as optional:

```ts
MaskInput(h, { mask: "(999) 999-9999? x9999" }) // Extension is optional
```

### Escaping

Prefix a token character with `\` to treat it as a literal:

```ts
MaskInput(h, { mask: "\\A999" }) // "A" is literal, not a token
```
