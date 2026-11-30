---
title: Colors
description: Add, replace and use the colors of the theme
group: Theming
upstream: theming/colors
source: core/color.ts
---

Mantine uses [open-color](https://yeun.github.io/open-color/) in the default theme with some additions.
Each color has 10 shades.

Colors are exposed on the [theme object](/theming/theme-object) as an array of strings.
You can access a color shade by color name and index (0-9); colors with a larger index are darker:

```ts
import { mantine } from "./theme.ts"

const view = (h) =>
  h.div
    .style({ backgroundColor: mantine.theme.colors.blue![1]!, color: mantine.theme.colors.blue![9]! })
    .children("This is a blue theme")
```

Colors are also exposed as [CSS variables](/styles/css-variables):

```css
.demo {
  color: var(--mantine-color-red-5);
  background: var(--mantine-color-grape-9);
  border: 1px solid var(--mantine-color-blue-1);
}
```

## Adding extra colors

You can add any number of extra colors to the `theme.colors` object.
You can then use them in all components that support the `color` option, for example
[Button](/core/button), [Badge](/core/badge), and [Switch](/core/switch).

::Demo{id="colors-override"}

Components read a theme color through its CSS variables (`--mantine-color-ocean-blue-filled` and the rest), so
render the theme's CSS with `MantineStyles(h, mantine.css)`, once, near the root of your app.

> **10 shades per color**
>
> A colors override must include **at least 10 shades per color**. Otherwise, you get a TypeScript error
> and some variants don't have proper colors. If you only have one color value, you can either
> pick the remaining colors manually or use the [colors generator tool](https://mantine.dev/colors-generator).
>
> You can add more than 10 shades per color: these values aren't used by components with the default colors resolver,
> but you can still reference them by index, for example, `color: "blue.11"`.

## Virtual colors

A virtual color is a special color whose values are different for light and dark color schemes.
To define a virtual color, use the `virtualColor` function, which accepts an object with the following
properties as a single argument:

- `name`: color name, must be the same as the key in the `theme.colors` object
- `light`: a key of the `theme.colors` object for the light color scheme
- `dark`: a key of the `theme.colors` object for the dark color scheme

To see the demo in action, switch between light and dark color schemes:

::Demo{id="virtual-colors"}

Virtual colors support [autoContrast](/theming/theme-object#autocontrast): the text color of `filled`
components is calculated separately for each color scheme based on the resolved background color. Enable
`autoContrast` on the theme or component and switch between light and dark color schemes
to see the text color adjust to the underlying virtual color:

::Demo{id="virtual-colors-auto-contrast"}

## colorsTuple

Use the `colorsTuple` function to:

- Use a single color as the same color for all shades
- Transform dynamic string arrays to a Mantine color tuple (the array should still have 10 values)

```ts
import { colorsTuple, createMantine } from "mantine-effect"

export const mantine = createMantine({
  colors: {
    custom: colorsTuple("#FFC0CB"),
    dynamic: colorsTuple(Array.from({ length: 10 }, (_, index) => "#FFC0CB"))
  }
})
```

## Supported color formats

You can use the following color formats in `theme.colors`:

- HEX: `#fff`, `#ffffff`
- RGB: `rgb(255, 255, 255)`, `rgba(255, 255, 255, 0.5)`
- HSL: `hsl(0, 0%, 100%)`, `hsla(0, 0%, 100%, 0.5)`
- OKLCH: `oklch(96.27% 0.0217 238.66)`, `oklch(96.27% 0.0217 238.66 / 0.5)`

Example of adding an oklch color to the theme:

::Demo{id="oklch"}

## primaryColor

`theme.primaryColor` is a key of `theme.colors`. It is used:

- As the default value of the `color` option of most components
- To set the default focus ring outline color

::Demo{id="primary-color"}

> **CSS color values at `theme.primaryColor`**
>
> The value of `theme.primaryColor` must be a key of the `theme.colors` object. For example, `blue`, `orange`, or `green`.
> You can't assign CSS color values; for example, the following code throws an error during theme merging:
>
> ```ts
> createMantine({
>   primaryColor: "#CEFEDC" // This will throw an error
> })
> ```

## primaryShade

`theme.primaryShade` is a number from 0 to 9. It determines which shade is used for components that have a `color` option.

::Demo{id="primary-shade-configurator"}

You can also customize the primary shade for dark and light color schemes separately:

```ts
import { createMantine } from "mantine-effect"

export const mantine = createMantine({ primaryShade: { light: 6, dark: 8 } })
```

## Color prop

Components that support changing their color have a `color` option. It supports the following values:

- Key of `theme.colors`, for example, `blue` or `green`
- Key of `theme.colors` with color index, for example, `blue.5` or `green.9`
- CSS color value, for example, `#fff` or `rgba(0, 0, 0, 0.5)`

::Demo{id="color-prop"}

## Colors index reference

You can reference colors by index in the `color` option and [style props](/styles/style-props), for example the `c` style prop:

::Demo{id="colors-index-configurator"}

## Difference between color and c props

The `color` option controls multiple CSS properties of the component. These properties can vary across different components,
but usually `color` controls the `background`, `color`, and `border-color` CSS properties. For example,
when you set `color: "#C3FF36"` on the [Button](/core/button) component (with `variant: "filled"`), it sets the following CSS properties:

- `background-color` to `#C3FF36`
- `background-color` when the button is hovered to `#B0E631` (`#C3FF36` darkened by 10%)
- `color` to `var(--mantine-color-white)`
- `border-color` to `transparent`

`c` is a [style prop](/styles/style-props): it sets a single CSS property, `color` (the color of the text).
You can combine both options to achieve better contrast between text and background. In the following example:

- The `color` option sets `background: #C3FF36` and `color: var(--mantine-color-white)`
- The `c` style prop overrides the text color to `color: var(--mantine-color-black)`

::Demo{id="color-and-c-props"}

## Colors variant resolver

`theme.variantColorResolver` is a function that determines which colors are used
in different variants in the following components: [Alert](/core/alert), [Avatar](/core/avatar), [Button](/core/button), [Badge](/core/badge), and [ActionIcon](/core/action-icon).

It accepts an object argument with the following properties:

```ts
interface VariantColorsResolverInput {
  /** `color` option passed to component */
  color: string

  /** `variant` option passed to component */
  variant: string

  /** `gradient` option passed to component, used only for gradient variant by default */
  gradient?: Partial<MantineGradient>

  /** `autoContrast` option passed to component */
  autoContrast?: boolean

  /** Theme object */
  theme: MantineTheme
}
```

`theme.variantColorResolver` must return an object with the following properties:

```ts
interface VariantColorResolverResult {
  background?: string
  hover?: string
  color?: string
  border?: string
  hoverColor?: string
}
```

You can use `theme.variantColorResolver` to customize how default variants handle colors
or to add support for new variants:

::Demo{id="variant-colors-resolver"}

## Colors generation

You can use the [colors generator](https://mantine.dev/colors-generator) to generate 10 shades of a color based on a single value,
or install the `@mantine/colors-generator` package to generate dynamic colors in your application:

```sh
pnpm add chroma-js @mantine/colors-generator
```

The package exports a `generateColors` function that accepts a color value and returns an array of 10 shades.
Note that `generateColors` works best with darker colors (blue, violet, red) and may produce
colors with poor contrast for lighter colors (yellow, teal, orange). Usually, it's better to generate
colors in advance to avoid contrast issues.

```ts
import { generateColors } from "@mantine/colors-generator"
import { colorsTuple, createMantine } from "mantine-effect"

export const mantine = createMantine({
  colors: {
    "pale-blue": colorsTuple(generateColors("#375EAC"))
  }
})
```

## Default colors

::Demo{id="theme-colors"}

## Add custom colors types

In Mantine, TypeScript autocompletes only the default colors, and you add your own to the `MantineColor` type with a module declaration.

:::Note{tone="port" title="Effect UI"}
Not needed: `theme.colors` is a `Record<string, MantineColorsTuple>` and the `color` option takes any
string, so custom colors type-check as they are. There is no `MantineThemeColorsOverride` to augment.
:::
