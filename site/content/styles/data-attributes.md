---
title: data-* attributes
description: Style components by their state with data-* attributes
group: Styles
upstream: styles/data-attributes
source: core/styles.ts
---

Mantine components use `data-*` attributes to apply styles. These attributes are used as
modifiers to apply styles based on component state. The general rule of Mantine component
styles: one class with shared styles and any number of `data-*` attributes as modifiers.
The port renders the same attributes, so Mantine's CSS and yours both work on them.

Example of applying styles with `data-*` attributes:

::Demo{id="data-attributes"}

:::Note{tone="port" title="Effect UI"}
The demo writes Mantine's `@mixin light` and `@mixin dark` as selectors on `data-mantine-color-scheme`,
with native CSS nesting: the port needs no PostCSS.
:::

## data attributes values

Most `data-*` attributes have no meaningful value. They represent a boolean
state or a feature. For example, when the `disabled` option of [Button](/core/button) is set,
the `data-disabled` attribute is added to the `<button />` element:

```ts
import { Button } from "mantine-effect"

const view = (h) => Button(h, { disabled: true, className: "my-button" }).children("Disabled button")
```

Outputs the following HTML (Mantine's classes left out):

```html
<button class="my-button" disabled data-disabled="true">Disabled button</button>
```

You can then use this attribute to apply styles to the disabled button:

```css
.my-button {
  color: var(--mantine-color-black);

  &[data-disabled] {
    color: var(--mantine-color-gray-5);
  }
}
```

When the `disabled` option isn't set, the `data-disabled` attribute isn't added to the
button:

```html
<button class="my-button">Not disabled button</button>
```

In some cases, `data-*` attributes have associated values. For example, a [Button](/core/button)
component's `section` element has a `data-position` attribute which can be
`left` or `right`. The following example renders two `section` elements, one with
`data-position="left"` and another with `data-position="right"`:

```ts
import { Button } from "mantine-effect"

const view = (h) => Button(h, { leftSection: "L", rightSection: "R" }).children("Label")
```

Outputs the following HTML:

```html
<button>
  <span class="section" data-position="left">L</span>
  Label
  <span class="section" data-position="right">R</span>
</button>
```

You can then use this attribute to apply styles to the left and right sections:

```css
.section {
  /* Styles applied to both sections */
  width: 2rem;

  /* Styles applied only to the left section */
  &[data-position="left"] {
    background-color: red;
  }

  /* Styles applied only to the right section */
  &[data-position="right"] {
    background-color: blue;
  }
}
```

## Components data attributes documentation

Every component that uses `data-*` attributes has a dedicated section under the `Styles API` tab.

The [Button](/core/button) component's `data-*` attributes:

| Selector | Attribute | Condition | Value |
| --- | --- | --- | --- |
| root | data-disabled | `disabled` option is set | – |
| root, label | data-loading | `loading` option is set | – |
| root | data-block | `fullWidth` option is set | – |
| root | data-with-left-section | `leftSection` is set | – |
| root | data-with-right-section | `rightSection` is set | – |
| section | data-position | – | Section position: left or right |

How to read the table:

- `selector` column: the [Styles API](/styles/styles-api) selector (or selectors) to which the data attribute is added
- `attribute` column: the data attribute name
- `condition` column: the condition under which the data attribute is added to the element
- `value` column: the value of the data attribute

## mod prop

All components support the `mod` option, which adds data attributes to
the root element. camelCase keys are converted to kebab-case. If a key starts with `data-`,
the prefix isn't duplicated.

Examples of the `mod` option:

```ts
import { Box } from "mantine-effect"

Box(h, { mod: "data-button" })
// -> <div data-button="true" />

Box(h, { mod: { opened: true } })
// -> <div data-opened="true" />

Box(h, { mod: { someValue: "hello" } })
// -> <div data-some-value="hello" />

Box(h, { mod: { opened: false } })
// -> <div />

Box(h, { mod: ["button", { opened: true }] })
// -> <div data-button="true" data-opened="true" />

Box(h, { mod: { orientation: "horizontal" } })
// -> <div data-orientation="horizontal" />
```
