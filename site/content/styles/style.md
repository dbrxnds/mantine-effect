---
title: Style option
description: Inline styles with the style option
group: Styles
upstream: styles/style
---

All Mantine components that have a root element support the `style` option. It works like an element's
`style` attribute, written as an object.

## Style object

Pass a style object with camelCase property names. You can use Mantine [CSS variables](/styles/css-variables)
in it the same way as in `.css` files:

```ts
import { Box, rem } from "mantine-effect"

const view = (h) =>
  Box(h, {
    style: {
      color: "var(--mantine-color-red-5)",
      fontSize: rem(12)
    }
  })
```

## Define CSS variables in style

You can define CSS variables in `style`:

```ts
import { Box } from "mantine-effect"

const view = (h) => Box(h, { style: { "--radius": "0.5rem", borderRadius: "var(--radius)" } })
```

## Theme values

Mantine's `style` also takes a function of the theme.

:::Note{tone="port" title="Effect UI"}
The port's `style` is an object only. Theme values that aren't CSS variables, such as `theme.other`,
come from the theme you made with `createMantine`:

```ts
import { Box, createMantine } from "mantine-effect"

const mantine = createMantine({ other: { accent: "#ff6b6b" } })

const view = (h) =>
  Box(h, {
    style: { color: mantine.theme.colors.red[5], fontSize: mantine.theme.fontSizes.xs }
  })
```
:::

## Styles array

Mantine's `style` also takes an array of styles to merge.

:::Note{tone="port" title="Effect UI"}
Merge objects with a spread instead. A wrapper that takes a `style` of its own:

```ts
import type { Html } from "@effect/ui/html"
import { Box } from "mantine-effect"

const RedBox = <Msg>(h: Html.H<Msg>, options: { readonly style?: Html.Style } = {}) =>
  Box(h, { style: { color: "red", ...options.style } })
```
:::
