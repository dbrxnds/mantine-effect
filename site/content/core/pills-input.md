---
title: PillsInput
description: Base component for custom tags inputs and multi selects
group: Combobox
props: PillsInput, PillsInputField
styles: PillsInput, PillsInputField
upstream: core/pills-input
source: components/PillsInput.ts
---

## Usage

`PillsInput` is a utility component that can be used to create custom tag inputs, multi-selects, and
other similar components. By itself it does not include any logic; it only renders given children.
Usually, `PillsInput` is used in combination with the [Pill](/core/pill) component.

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
Mantine's `PillsInput.Field` reads the field's id, size and disabled state from React context.
Here `PillsInput`'s `children` is a function that gets them as the `pillsInput` value, which you
pass on to `PillsInputField`. The field's text is controlled: `value` and `onChange`, mapped to
your messages.
:::

## Loading state

Set `loading` option to display a loading indicator. By default, the loader is displayed on the right side of the input.
You can change the position with the `loadingPosition` option to `'left'` or `'right'`. This is useful for async operations like API calls, searches, or validations:

::Demo{id="loading"}

## Input props

::InputFeatures{component="PillsInput" element="div"}

::Demo{id="configurator"}

## Searchable select example

Combine `PillsInput` with [Combobox](/core/combobox) to create a searchable multiselect:

::Demo{id="searchable-multiselect"}

## Accessibility

If `PillsInput` is used without the label option, it will not be announced properly by screen readers:

```ts
import { PillsInput, PillsInputField } from "mantine-effect"

// Inaccessible input – screen readers will not announce it properly
const view = (h) => PillsInput(h, { children: (pillsInput) => PillsInputField(h, { pillsInput }) })
```

Set `aria-label` on the `PillsInputField` to make the input accessible.
In this case the label will not be visible, but screen readers will announce it:

```ts
import { PillsInput, PillsInputField } from "mantine-effect"

// Accessible input – it has aria-label
const view = (h) =>
  PillsInput(h, {
    children: (pillsInput) => PillsInputField(h, { pillsInput, attrs: { "aria-label": "Enter tags" } })
  })
```

If the `label` option is set, the input will be accessible and it is not required to set `aria-label`:

```ts
import { PillsInput, PillsInputField } from "mantine-effect"

// Accessible input – it has associated label element
const view = (h) =>
  PillsInput(h, { label: "Enter tags", children: (pillsInput) => PillsInputField(h, { pillsInput }) })
```
