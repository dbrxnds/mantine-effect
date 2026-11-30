---
title: Color functions
description: Functions to manipulate colors and read information about them
group: Styles
upstream: styles/color-functions
source: core/color.ts
---

`mantine-effect` exports Mantine's functions to manipulate colors
or extract information from them before using them as CSS values.

## darken and lighten

The `darken` and `lighten` functions manipulate color brightness.
They accept a color in any format as the first argument and the amount of lightness to add or remove as the second argument.

```ts
import { darken, lighten } from "mantine-effect"

lighten("#228BE6", 0.1) // lighten by 10%
// -> rgba(56, 151, 233, 1)

darken("rgb(245, 159, 0)", 0.5) // darken by 50%
// -> rgba(123, 80, 0, 1)

darken("rgba(245, 159, 0, .3)", 0.5) // darken by 50%
// -> rgba(123, 80, 0, 0.3)

lighten("var(--mantine-color-gray-4)", 0.74)
// -> color-mix(in srgb, var(--mantine-color-gray-4), white 74%)
```

## alpha

The `alpha` function converts a color to rgba format with a given alpha channel.
It is usually used to make colors more transparent. If the color can't be converted to rgba
format (for example, if the color is a CSS variable), the function uses [color-mix](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/color-mix).
Note that `color-mix` isn't supported in some older browsers. You can check [caniuse](https://caniuse.com/mdn-css_types_color_color-mix)
for more information. `rgba` is the same function under another name.

```ts
import { alpha } from "mantine-effect"

alpha("#4578FC", 0.45) // -> rgba(69, 120, 252, 0.45)
alpha("var(--mantine-color-gray-4)", 0.74)
// -> color-mix(in srgb, var(--mantine-color-gray-4), transparent 26%)
```

## parseThemeColor

The `parseThemeColor` function returns information about a given color in the following format:

```ts
interface ParsedThemeColor {
  /**
   * True if the given color is a theme color. For example,
   * `blue`, `orange.9`, `pink.3` are theme colors,
   * while `#fff`, `rgba(0, 0, 0, .5)` are not
   */
  isThemeColor: boolean

  /**
   * Key of `theme.colors` if the given color is a theme color. For example,
   * if the given color is `blue` it is `blue`,
   * if the given color is `orange.9` it is `orange`
   */
  color: string

  /**
   * Resolved color value. For example,
   * if the given color is `blue.7` it is the value of `theme.colors.blue[7]`,
   * if the given color is `#fff` it is `#fff`
   */
  value: string

  /**
   * If the given color is a theme color, the shade of that color.
   * For example, if the given color is `blue.7` it is `7`.
   * If the given color has no index or isn't a theme color, it is `undefined`
   */
  shade: number | undefined

  /** Whether the color is light, by `theme.luminanceThreshold` */
  isLight: boolean

  /**
   * Color CSS variable. For example:
   * `blue.7` – `--mantine-color-blue-7`,
   * `red` – `--mantine-color-red-filled`,
   * `white` – `--mantine-color-white`,
   * `#fff` – `undefined`
   */
  variable: string | undefined
}
```

The `parseThemeColor` function can be used anywhere the `theme` object is available,
for example in a [CSS variables resolver](/styles/css-variables), a [variant color resolver](/theming/colors#colors-variant-resolver),
or a view function:

```ts
import { parseThemeColor } from "mantine-effect"
import { mantine } from "./theme.ts"

const Demo = (h, color: string) => {
  const parsedColor = parseThemeColor({ color, theme: mantine.theme })
  return h.div.style({
    backgroundColor: parsedColor.isThemeColor ? `var(${parsedColor.variable})` : parsedColor.value
  })
}
```

:::Note{tone="port" title="Effect UI"}
Mantine reads the theme with `useMantineTheme()`. In the port the theme is `mantine.theme`, from
`createMantine`, or `DEFAULT_THEME` when you don't customize it.
:::

## getThemeColor

`getThemeColor` is a simpler version of the `parseThemeColor` function. It accepts a color string
as the first argument and a theme object as the second argument. It returns the parsed color value or CSS variable:

```ts
import { getThemeColor } from "mantine-effect"
import { mantine } from "./theme.ts"

getThemeColor("blue", mantine.theme) // -> var(--mantine-color-blue-filled)
getThemeColor("blue.7", mantine.theme) // -> var(--mantine-color-blue-7)
getThemeColor("white", mantine.theme) // -> var(--mantine-color-white)
getThemeColor("#DF78E4", mantine.theme) // -> #DF78E4
```

## getGradient

The `getGradient` function transforms a given `MantineGradient` object to a CSS gradient string:

```ts
import { getGradient } from "mantine-effect"
import { mantine } from "./theme.ts"

getGradient({ deg: 180, from: "blue", to: "cyan.7" }, mantine.theme)
// -> linear-gradient(180deg, var(--mantine-color-blue-filled) 0%, var(--mantine-color-cyan-7) 100%)
```

## isLightColor

The `isLightColor` function can be used to achieve better contrast between text and background:

```ts
import { Box, isLightColor } from "mantine-effect"

const Demo = (h, color: string) =>
  Box(h, { bg: color, c: isLightColor(color) ? "black" : "white" }).children("Box with contrast text")
```

## luminance

The `luminance` function returns the color luminance. It can be used to check color contrast:

```ts
import { luminance } from "mantine-effect"

luminance("#fff") // -> 1
luminance("#000") // -> 0
luminance("#4578FC") // -> 0.21726425554966
```
