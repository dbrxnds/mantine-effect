---
title: Theme object
description: Colors, fonts, spacing, radius and other design tokens of your application
group: Theming
upstream: theming/theme-object
source: core/theme.ts
---

The Mantine theme is an object where your application's colors, fonts, spacing, border-radius, and other design tokens are stored.

```ts
interface MantineTheme {
  /** Controls focus ring styles. Supports the following options:
   *  - `auto` – focus ring is displayed only when the user navigates with keyboard (default value)
   *  - `always` – focus ring is displayed when the user navigates with keyboard and mouse
   *  - `never` – focus ring is always hidden (not recommended)
   */
  focusRing: "auto" | "always" | "never"

  /** rem units scale; change if you customize font-size of `<html />` element
   *  default value is `1` (for `100%`/`16px` font-size on `<html />`)
   */
  scale: number

  /** Determines whether `font-smoothing` property should be set on the body; `true` by default */
  fontSmoothing: boolean

  /** White color */
  white: string

  /** Black color */
  black: string

  /** Object of colors; key is color name, value is an array of 10 strings (colors) */
  colors: Record<string, MantineColorsTuple>

  /** Index of theme.colors[color], 0–9, or an object with different shades for light and dark color schemes.
   *  Default value `{ light: 6, dark: 8 }`
   */
  primaryShade: MantineColorShade | MantinePrimaryShade

  /** Key of `theme.colors`; hex/rgb/hsl values are not supported. Default value – `blue`. */
  primaryColor: string

  /** Function to resolve colors based on variant */
  variantColorResolver: VariantColorsResolver

  /** Determines whether text color must be changed based on the given `color` option in filled variant. Default value – `false` */
  autoContrast: boolean

  /** Luminance value used to determine if text color should be light or dark, with `autoContrast`. Default value is `0.3` */
  luminanceThreshold: number

  /** font-family used in all components; system fonts by default */
  fontFamily: string

  /** Monospace font-family; used in code and other similar components, system fonts by default */
  fontFamilyMonospace: string

  /** Controls various styles of h1-h6 elements; used in Typography and Title components */
  headings: {
    fontFamily: string
    fontWeight: string
    textWrap: "wrap" | "nowrap" | "balance" | "pretty" | "stable"
    sizes: Record<"h1" | "h2" | "h3" | "h4" | "h5" | "h6", HeadingStyle>
  }

  /** Values used to set `border-radius` in all components that support it */
  radius: Record<string, string>

  /** Key of `theme.radius` or any valid CSS value. Default `border-radius` used by most components */
  defaultRadius: string | number

  /** Values that control spacing between elements */
  spacing: Record<string, string>

  /** Values that control `font-size` in all components */
  fontSizes: Record<string, string>

  /** Values that control `line-height` in the `Text` component */
  lineHeights: Record<string, string>

  /** Values that control `font-weight` in components */
  fontWeights: Record<string, string>

  /** Breakpoints of all components; values are expected to be defined in em */
  breakpoints: Record<string, string>

  /** Values of `box-shadow` for components that support the `shadow` option */
  shadows: Record<string, string>

  /** Determines whether user OS settings to reduce motion should be respected; `false` by default */
  respectReducedMotion: boolean

  /** The cursor of interactive elements: `default` or `pointer` */
  cursorType: "default" | "pointer"

  /** Default gradient configuration for components that support `variant: "gradient"` */
  defaultGradient: MantineGradient

  /** Class added to the elements that have active styles, for example, `Button` and `ActionIcon` */
  activeClassName: string

  /** Class added to the elements that have focus styles, for example, `Button` or `ActionIcon`.
   *  Overrides `theme.focusRing` property.
   */
  focusClassName: string

  /** Allows adding `classNames`, `styles`, `vars` and `defaultProps` to any component */
  components: Record<string, MantineComponentTheme>

  /** Any other properties that you want to access with the theme object */
  other: Record<string, unknown>
}
```

## Usage

To customize the theme, pass a theme override object to `createMantine`.
The theme override is deeply merged with the default theme.

```ts
import { createMantine } from "mantine-effect"

export const mantine = createMantine({
  colors: {
    // Add your color
    deepBlue: ["#eef3ff", "#dce4f5", "#b9c7e2", "#94a8d0", "#748dc1", "#5f7cb8", "#5474b4", "#44639f", "#39588f", "#2d4b81"],
    // or replace default theme color
    blue: ["#eef3ff", "#dee2f2", "#bdc2de", "#98a0ca", "#7a84ba", "#6672b0", "#5c68ac", "#4c5897", "#424e88", "#364379"]
  },

  shadows: {
    md: "1px 1px 3px rgba(0, 0, 0, .25)",
    xl: "5px 5px 3px rgba(0, 0, 0, .25)"
  },

  headings: {
    fontFamily: "Roboto, sans-serif",
    sizes: {
      h1: { fontSize: "36px" }
    }
  }
})
```

:::Note{tone="port" title="Effect UI"}
Mantine's `<MantineProvider theme={…}>` becomes `createMantine(theme)`. It returns every view function
with the merged theme bound (`const { Button, Badge } = mantine`), the theme itself (`mantine.theme`), and
`mantine.css`, the CSS variables the theme changes. Render that CSS once, near the root, with
`MantineStyles(h, mantine.css)` (see [MantineProvider](/theming/mantine-provider)). Many tokens (fonts,
radius, spacing, colors, shadows) reach components only through those variables, as in Mantine.

Like Mantine, `createMantine` throws when `primaryColor` isn't a key of `theme.colors` or
`primaryShade` isn't an integer from 0 to 9.
:::

## Theme properties

### autoContrast

`autoContrast` controls whether text color should be changed based on the given `color` option
in the following components:

- [ActionIcon](/core/action-icon) with `variant: "filled"` only
- [Alert](/core/alert) with `variant: "filled"` only
- [Avatar](/core/avatar) with `variant: "filled"` only
- [Badge](/core/badge) with `variant: "filled"` only
- [Button](/core/button) with `variant: "filled"` only
- [Chip](/core/chip) with `variant: "filled"` only
- [NavLink](/core/nav-link) with `variant: "filled"` only
- [ThemeIcon](/core/theme-icon) with `variant: "filled"` only
- [Checkbox](/core/checkbox) with `variant: "filled"` only
- [Radio](/core/radio) with `variant: "filled"` only
- [Tabs](/core/tabs) with `variant: "pills"` only
- [SegmentedControl](/core/segmented-control)
- [Stepper](/core/stepper)
- [Pagination](/core/pagination)
- [Progress](/core/progress)
- [Indicator](/core/indicator)
- [Timeline](/core/timeline)

`autoContrast` checks whether the given color luminosity is above or below the `luminanceThreshold` value
and changes text color to either `theme.white` or `theme.black` accordingly.

`autoContrast` can be set globally on the theme level or individually for each component with the `autoContrast` option.

::Demo{id="auto-contrast"}

### luminanceThreshold

`luminanceThreshold` controls which luminance value is used to determine if text color should be light or dark.
It is used only if `theme.autoContrast` is set to `true`. The default value is `0.3`.

::Demo{id="luminance-threshold"}

### focusRing

`theme.focusRing` controls focus ring styles. It supports the following values:

- `auto` (default and recommended): the focus ring is visible only when the user navigates with a keyboard, the default browser behavior for native interactive elements
- `always`: the focus ring is visible when the user navigates with a keyboard and mouse, for example, the focus ring is visible when the user clicks on a button
- `never`: the focus ring is always hidden; not recommended, as users who navigate with a keyboard have no visual indication of the focused element

::Demo{id="focus-ring"}

### focusClassName

`theme.focusClassName` is a CSS class added to elements that have focus styles, for example, [Button](/core/button) or [ActionIcon](/core/action-icon).
It can be used to customize the focus ring styles of all interactive components except inputs. Note that when `theme.focusClassName` is set, `theme.focusRing` is ignored.

::Demo{id="focus-class-name"}

### activeClassName

`theme.activeClassName` is a CSS class added to elements that have active styles, for example, [Button](/core/button) or [ActionIcon](/core/action-icon).
It can be used to customize the active styles of all interactive components.

::Demo{id="active-class-name"}

To disable active styles for all components, set `theme.activeClassName` to an empty string:

::Demo{id="active-class-name-empty"}

### defaultRadius

`theme.defaultRadius` controls the default `border-radius` in most components, for example, [Button](/core/button) or [TextInput](/core/text-input).
You can set it to one of the keys of `theme.radius` or to a number or string to use an exact value. Numbers are treated as pixels and
converted to rem. For example, `defaultRadius: 4` is converted to `0.25rem`.
You can learn more about rem conversion in the [rem units guide](/styles/rem).

::Demo{id="default-radius-configurator"}

### cursorType

`theme.cursorType` controls the cursor of interactive elements such as Button and Checkbox.
By default, they use the `default` cursor. Set it to `pointer` to use the pointer cursor instead:

::Demo{id="cursor-type"}

`cursorType` is a CSS variable (`--mantine-cursor-type`), so the demo applies the theme's variables to one
element with `themeCss` and `cssVariablesSelector`. In an app, `MantineStyles(h, mantine.css)` applies them to the whole page.

### defaultGradient

`theme.defaultGradient` controls the default gradient configuration for components that support `variant: "gradient"`
([Button](/core/button), [ActionIcon](/core/action-icon), [Badge](/core/badge), etc.).

::Demo{id="default-gradient"}

### fontWeights

`theme.fontWeights` controls the `font-weight` values used in all components.
The default values are `regular: 400`, `medium: 600`, `bold: 700`.
Each value is mapped to a CSS variable: `--mantine-font-weight-regular`, `--mantine-font-weight-medium`, `--mantine-font-weight-bold`.

For example, to revert the medium font weight from `600` back to `500` (the default in Mantine 8):

```ts
import { createMantine } from "mantine-effect"

export const mantine = createMantine({
  fontWeights: {
    medium: "500"
  }
})
```

### components

`theme.components` overrides components' [default props](/theming/default-props) and styles with the `classNames`, `styles`
and `vars` properties. You can learn more about these features in the [default props](/theming/default-props) and [Styles API](/styles/styles-api) guides.

### other

`theme.other` is an object that can store any other properties that you want to access with the theme object.

```ts
import { createMantine } from "mantine-effect"

export const mantine = createMantine({
  other: {
    charcoal: "#333333",
    primaryHeadingSize: 45,
    fontWeights: {
      bold: 700,
      extraBold: 900
    }
  }
})
```

## Store theme override object in a variable

To store a theme override object in a variable, use the `createTheme` function. It returns its argument, typed
as `MantineThemeOverride`:

```ts
import { createMantine, createTheme } from "mantine-effect"

const myTheme = createTheme({
  primaryColor: "orange",
  defaultRadius: 0
})

export const mantine = createMantine(myTheme)
```

## Merge multiple theme overrides

Mantine's `mergeThemeOverrides` merges multiple theme overrides into one.

:::Note{tone="port" title="Effect UI"}
There is no `mergeThemeOverrides`. `deepMerge` is Mantine's merge, with the same rules (objects merge key
by key, everything else replaces):

```ts
import { createMantine, createTheme, deepMerge } from "mantine-effect"

const theme1 = createTheme({ primaryColor: "orange", defaultRadius: 0 })
const theme2 = createTheme({ cursorType: "pointer" })

export const mantine = createMantine(deepMerge(theme1, theme2))
```
:::

## use-mantine-theme hook

Mantine's `useMantineTheme` hook returns the theme object from [MantineProvider](/theming/mantine-provider) context.

:::Note{tone="port" title="Effect UI"}
There is no hook: the merged theme is `mantine.theme`, the `theme` field of what `createMantine` returns.
Import it where you need it:

```ts
import { mantine } from "./theme.ts"

const view = (h) => h.div.style({ background: mantine.theme.colors.blue![5]! })
```
:::

## Default theme

You can import the default theme object from `mantine-effect`. It includes
all theme properties with their default values. When you pass a theme override to
`createMantine`, it is deeply merged with the default theme. Components called without
`createMantine` use it.

```ts
import { DEFAULT_THEME } from "mantine-effect"
```

## Access theme outside of components

To access the theme outside of components, create a full theme object
(your theme override merged with the default theme) with `mergeMantineTheme`:

```ts
// theme.ts
import { createTheme, DEFAULT_THEME, mergeMantineTheme } from "mantine-effect"

const themeOverride = createTheme({
  primaryColor: "orange",
  defaultRadius: 0
})

export const theme = mergeMantineTheme(DEFAULT_THEME, themeOverride)
```

Then you can import it anywhere in your application. `createMantine(themeOverride).theme` holds the same theme.
