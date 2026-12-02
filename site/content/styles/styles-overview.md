---
title: Styles overview
description: Overview of the ways to apply styles
group: Styles
upstream: styles/styles-overview
source: core/styles.ts
---

This guide will help you understand how to apply styles to mantine-effect components and your own view functions.

## Component specific props

Most components have options that customize their styles. For example,
the [Button](/core/button) component has `color`, `variant`, `size` and `radius` options that control its
appearance:

::Demo{id="configurator"}

These options usually control multiple CSS properties. For example, the `color` and `variant` options control `color`,
`background-color` and `border` properties. In most cases, changing component options is the best way to customize components.

## Style props

[Style props](/styles/style-props) work similarly to component-specific options, but with several differences:

- Style props aren't component-specific; they can be used with any component.
- Style props always control a single CSS property. For example, `c` controls the CSS `color` property, while the `color` option controls a set of properties: `color`, `background-color` and `border-color`.
- Style props are set in the `style` attribute. It isn't possible to override them with CSS without using `!important`.

[Style props](/styles/style-props) are useful when you need to change a single CSS property without creating a separate file for styles.
Some of the most common use cases are:

- Changing text color and font-size

```ts
import { Text } from "mantine-effect"

const view = (h) =>
  h.div.children(
    Text(h, { c: "blue.8", fz: "lg" }).children("Card title"),
    Text(h, { c: "dimmed", fz: "sm" }).children("Card description")
  )
```

- Applying margins to inputs inside a form:

```ts
import { TextInput } from "mantine-effect"

const view = (h, model) =>
  h.form.children(
    TextInput(h, { label: "First name", value: model.firstName, onChange: (value) => Msg.UpdatedFirstName({ value }) }),
    TextInput(h, { label: "Last name", mt: "md", value: model.lastName, onChange: (value) => Msg.UpdatedLastName({ value }) }),
    TextInput(h, { label: "Email", mt: "md", value: model.email, onChange: (value) => Msg.UpdatedEmail({ value }) })
  )
```

- Adding padding to various elements:

```ts
import { Paper } from "mantine-effect"

const view = (h) => Paper(h, { p: "xl" }).children("My custom card")
```

Note that [style props](/styles/style-props) were never intended to be used
as the primary way of styling components. In most cases, limit
the number of style props per component to 3-4. If you find yourself using
more than 4 style props, consider creating a separate file with styles: it
is easier to maintain.

## Style prop

The `style` option is supported by all components and sets CSS properties as well as CSS variables on the
root element. It is useful in the following cases:

- You want to apply a single CSS property to a component:

```ts
import { Button, Flex } from "mantine-effect"

const view = (h) =>
  Flex(h).children(
    Button(h, { style: { flex: "1" } }).children("Large button"),
    Button(h).children("Small button")
  )
```

- You want to set a CSS variable based on an option:

```ts
import { Box } from "mantine-effect"

// Later you can use var(--my-color) in any nested element
const view = (h, color: string) => Box(h, { style: { "--my-color": color } }).children("My box")
```

The `style` option takes an Effect UI style object (`Html.Style`), as an element's `.style(…)` does.
It isn't recommended as the primary way of styling components. In most cases, it is
better to create a separate file with styles: it is easier to maintain.

## CSS files

In Mantine, [CSS modules](https://mantine.dev/styles/css-modules/) are the recommended way of applying most of the styles to components.

:::Note{tone="port" title="Effect UI"}
The port needs no CSS modules or PostCSS: write plain CSS files (CSS modules work too, if your bundler
supports them) and pass the class names with `className` and `classNames`. Mantine's PostCSS mixins have
plain CSS equivalents: `@mixin hover` is `@media (hover: hover) { &:hover { … } }`, `@mixin dark` is
`[data-mantine-color-scheme="dark"] &`, and `$mantine-breakpoint-sm` is its value, `48em`.
:::

```css
/* Demo.css */
.demo-root {
  padding-right: 100px;

  &[data-collapsed] {
    padding-right: 40px;

    & .demo-control {
      max-width: 200px;
    }
  }
}

.demo-control {
  background-color: var(--mantine-color-blue-1);
  color: var(--mantine-color-blue-filled);
  padding: var(--mantine-spacing-xl);
  margin-left: 40px;

  @media (max-width: 48em) {
    margin-left: 0;
    margin-top: var(--mantine-spacing-md);
  }

  @media (hover: hover) {
    &:hover {
      background-color: var(--mantine-color-blue-1);

      [data-mantine-color-scheme="dark"] & {
        background-color: var(--mantine-color-blue-9);
      }
    }
  }
}
```

```ts
// Demo.ts
import "./Demo.css"

const Demo = (h, collapsed: boolean) =>
  h.div
    .class("demo-root")
    .attr("data-collapsed", collapsed ? "true" : undefined)
    .children(h.button.attr("type", "button").class("demo-control").children("Control"))
```

## Theme tokens

You can reference [theme](/theming/theme-object) values in any styles with
[CSS variables](/styles/css-variables):

- In CSS files:

```css
.root {
  /* references theme.colors.red[5] */
  background: var(--mantine-color-red-5);

  /* references theme.spacing.md */
  margin-top: var(--mantine-spacing-md);

  /* references theme.headings.fontFamily */
  font-family: var(--mantine-font-family-headings);
}
```

- In [style props](/styles/style-props):

```ts
import { Box } from "mantine-effect"

// bg: "red.5" references theme.colors.red[5]
// "red.5" is a shorthand for var(--mantine-color-red-5)

// mt: "xl" references theme.spacing.xl
// "xl" is a shorthand for var(--mantine-spacing-xl)
const view = (h) => Box(h, { bg: "red.5", mt: "xl" }).children("My box")
```

- In the `style` option:

```ts
import { Box } from "mantine-effect"
import { mantine } from "./theme.ts"

const view = (h) => [
  Box(h, { style: { margin: "var(--mantine-spacing-xl)", color: "var(--mantine-color-orange-5)" } })
    .children("With CSS variables"),

  Box(h, { style: { margin: mantine.theme.spacing.xl, color: mantine.theme.colors.orange![5] } })
    .children("With theme object")
]
```

:::Note{tone="port" title="Effect UI"}
Mantine's `style` also takes a function of the theme, `style={(theme) => ({ … })}`. The port's `style`
option is a style object: read the theme from `createMantine`'s result instead, as above.
:::
