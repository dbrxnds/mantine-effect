---
title: Style props
description: Add inline styles to any component with style props
group: Styles
upstream: styles/style-props
source: core/styleProps.ts
---

With style props, you can add inline styles to any component.
Style props add styles to the **root** element. If you need to style nested elements,
use the [Styles API](/styles/styles-api) instead.

```ts
import { Box } from "mantine-effect"

const view = (h) => Box(h, { mx: "auto", maw: 400, c: "blue.6", bg: "#fff" }).children("Your component")
```

## Supported props

All components that have a root element support the following style props:

| Prop | CSS Property | Theme key |
| --- | --- | --- |
| m | margin | theme.spacing |
| mt | margin-top | theme.spacing |
| mb | margin-bottom | theme.spacing |
| ml | margin-left | theme.spacing |
| mr | margin-right | theme.spacing |
| ms | margin-inline-start | theme.spacing |
| me | margin-inline-end | theme.spacing |
| mis | margin-inline-start | theme.spacing |
| mie | margin-inline-end | theme.spacing |
| mx | margin-inline | theme.spacing |
| my | margin-block | theme.spacing |
| p | padding | theme.spacing |
| pt | padding-top | theme.spacing |
| pb | padding-bottom | theme.spacing |
| pl | padding-left | theme.spacing |
| pr | padding-right | theme.spacing |
| ps | padding-inline-start | theme.spacing |
| pe | padding-inline-end | theme.spacing |
| pis | padding-inline-start | theme.spacing |
| pie | padding-inline-end | theme.spacing |
| px | padding-inline | theme.spacing |
| py | padding-block | theme.spacing |
| bd | border | theme.colors (color part) |
| bdrs | border-radius | theme.radius |
| bg | background | theme.colors |
| c | color | theme.colors |
| opacity | opacity | – |
| ff | font-family | – |
| fz | font-size | theme.fontSizes |
| fw | font-weight | – |
| lts | letter-spacing | – |
| ta | text-align | – |
| lh | line-height | theme.lineHeights |
| fs | font-style | – |
| tt | text-transform | – |
| td | text-decoration | – |
| w | width | theme.spacing |
| miw | min-width | theme.spacing |
| maw | max-width | theme.spacing |
| h | height | theme.spacing |
| mih | min-height | theme.spacing |
| mah | max-height | theme.spacing |
| bgsz | background-size | – |
| bgp | background-position | – |
| bgr | background-repeat | – |
| bga | background-attachment | – |
| pos | position | – |
| top | top | – |
| left | left | – |
| bottom | bottom | – |
| right | right | – |
| inset | inset | – |
| display | display | – |
| flex | flex | – |

`ff` also takes the shorthands `text`, `mono`/`monospace` and `heading`/`headings`, and `fz` and `lh` take
`h1`–`h6` for the theme's heading sizes.

## Theme values

Some style props can reference values from the theme. For example, `mt` uses the `theme.spacing` value
if you set `xs`, `sm`, `md`, `lg`, `xl`:

```ts
import { Box } from "mantine-effect"

const view = (h) => [
  // margin-top: theme.spacing.xs
  Box(h, { mt: "xs" }),

  // margin-top: theme.spacing.md * -1
  Box(h, { mt: "-md" }),

  // margin-top: auto
  Box(h, { mt: "auto" }),

  // margin-top: 1rem
  Box(h, { mt: 16 }),

  // margin-top: 5rem
  Box(h, { mt: "5rem" })
]
```

In the `c`, `bd` and `bg` props you can reference colors from `theme.colors`:

```ts
import { Box } from "mantine-effect"

const view = (h) => [
  // color: theme.colors.blue[theme.primaryShade]
  Box(h, { c: "blue" }),

  // background: theme.colors.orange[1]
  Box(h, { bg: "orange.1" }),

  // border: 1px solid theme.colors.red[6]
  Box(h, { bd: "1px solid red.6" }),

  // color: if colorScheme is dark `var(--mantine-color-dark-2)`,
  // if color scheme is light `var(--mantine-color-gray-6)`
  Box(h, { c: "dimmed" }),

  // color: if colorScheme is dark `var(--mantine-color-white)`,
  // if color scheme is light `var(--mantine-color-black)`
  Box(h, { c: "bright" }),

  // background: #EDFEFF
  Box(h, { bg: "#EDFEFF" }),

  // background: rgba(0, 34, 45, 0.6)
  Box(h, { bg: "rgba(0, 34, 45, 0.6)" })
]
```

## Responsive styles

You can use object syntax to add responsive styles with style props:

::Demo{id="responsive-style-props"}

Responsive values are calculated the following way:

- the `base` value is used when none of the breakpoint values apply
- `xs`, `sm`, `md`, `lg`, `xl` values are used when the viewport width is larger than the value of the corresponding breakpoint in [theme.breakpoints](/styles/responsive)

```ts
import { Box } from "mantine-effect"

const view = (h) => Box(h, { w: { base: 320, sm: 480, lg: 640 } })
```

In this case the element has the following styles:

```css
/* Base styles added to the element and then overwritten with responsive values */
.element {
  width: 20rem;
}

/* 48em is theme.breakpoints.sm by default */
@media (min-width: 48em) {
  .element {
    width: 30rem;
  }
}

/* 75em is theme.breakpoints.lg by default */
@media (min-width: 75em) {
  .element {
    width: 40rem;
  }
}
```

:::Note{tone="port" title="Effect UI"}
The effect is the same, but the delivery differs: Mantine writes a `<style />` element per element. The port
generates no CSS at runtime. `mantine-effect/styles.css` ships one rule per property and breakpoint, and the
element turns the rules on with classes and holds its values in custom properties, inline:

```html
<div
  class="mantine-r-base-width mantine-r-sm-width mantine-r-lg-width"
  style="--mantine-r-base-width: calc(20rem * var(--mantine-scale)); --mantine-r-sm-width: calc(30rem * var(--mantine-scale)); --mantine-r-lg-width: calc(40rem * var(--mantine-scale))"
></div>
```

So server HTML is final, and responsive style props are cheap enough for long lists. See
[responsive styles](/styles/responsive) for how it works with custom breakpoints.
:::
