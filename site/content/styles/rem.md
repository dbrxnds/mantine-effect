---
title: rem, em and px units
description: How components use rem and em units, and functions to convert them
group: Styles
upstream: styles/rem
source: core/units.ts
---

## rem units

All components use `rem` units to apply size styles (`margin`, `padding`, `width`, etc.).
By default, `1rem` is considered to be `16px`, as it is the default setting in most browsers.
All components scale based on the user's browser font-size settings or the font-size of `html`/`:root`.

::Demo{id="rem-slider"}

:::Note{tone="port" title="Effect UI"}
The demo changes the font-size of `<html>` with a Subscription: it sets the value when it starts and restores
it when it stops, which is when the value changes or the demo leaves the page.
:::

## rem units scaling

If you want to change the font-size of the `:root`/`html` element and preserve component sizes,
set `scale` on the [theme](/theming/theme-object) to the value of `1 / htmlFontSize`.

For example, if you set the `html` font-size to `10px` and want to scale components accordingly, you need
to set `scale` to `1 / (10 / 16)` (16 is the default font-size) = `1 / 0.625` = `1.6`:

```css
:root {
  font-size: 10px;
}
```

```ts
import { createMantine } from "mantine-effect"

export const mantine = createMantine({
  scale: 1.6
})

// Once, near the root: MantineStyles(h, mantine.css), which sets --mantine-scale
```

## em units

`em` units are used in media queries the same way as `rem` units, but they aren't affected by the font-size specified on the `html`/`:root` element.
`1em` is considered to be `16px`.

## px conversions

You can use numbers in some component options. Numbers are treated as `px` and converted to `rem`, for example:

```ts
import { ColorSwatch } from "mantine-effect"

// Specify ColorSwatch size in px, it is converted to rem:
// width and height of ColorSwatch in this case are 32px / 16 = 2rem
const demoPx = (h) => ColorSwatch(h, { color: "#000", size: 32 })

// This demo has the same size as the previous one
const demoRem = (h) => ColorSwatch(h, { color: "#000", size: "2rem" })
```

The same conversion happens in [style props](/styles/style-props):

```ts
import { Box } from "mantine-effect"

// width: calc(2rem * var(--mantine-scale))
// height: calc(1rem * var(--mantine-scale))
const view = (h) => Box(h, { w: 32, h: 16 })
```

## rem and em function

`mantine-effect` exports the `rem` and `em` functions, which convert `px` into `rem`/`em`:

```ts
import { em, rem } from "mantine-effect"

// numbers and values in px are converted to rem
rem(32) // -> calc(2rem * var(--mantine-scale))
em(32) // -> 2em
rem("16px") // -> calc(1rem * var(--mantine-scale))
em("16px") // -> 1em

rem("2rem") // -> 2rem
em("2rem") // -> 2rem

rem("50%") // -> 50%
em("50%") // -> 50%

rem("5vh") // -> 5vh
em("5vh") // -> 5vh

// mixed values are converted to rem
rem("16px 2rem") // -> calc(1rem * var(--mantine-scale)) 2rem
```

## Convert rem to px

To convert `rem`/`em` to `px`, use the `px` function exported from `mantine-effect`:

```ts
import { px } from "mantine-effect"

px("2rem") // -> 32
px("10rem") // -> 160
```

## rem/em functions in css files

With [postcss-preset-mantine](https://mantine.dev/styles/postcss-preset/), Mantine's docs use `rem()` and `em()` functions in CSS files.

:::Note{tone="port" title="Effect UI"}
The port uses no PostCSS, so write what those functions compile to: `rem(16px)` is
`calc(1rem * var(--mantine-scale))`, and `em(320px)` is `20em`.

```css
.demo {
  font-size: calc(1rem * var(--mantine-scale));

  @media (min-width: 20em) {
    font-size: calc(2rem * var(--mantine-scale));
  }
}
```
:::

## Convert px to rem automatically in css files

The `autoRem` option of [postcss-preset-mantine](https://mantine.dev/styles/postcss-preset/) converts `px` to `rem` in CSS files.

:::Note{tone="port" title="Effect UI"}
Not available without PostCSS. You can still add `postcss-preset-mantine` to your own build for your CSS
files: it doesn't affect the port, whose CSS is Mantine's, already compiled.
:::
