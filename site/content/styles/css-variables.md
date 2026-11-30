---
title: CSS variables
description: The CSS variables of the theme and how to use and extend them
group: Styles
upstream: styles/css-variables
source: core/cssVariables.ts
---

Mantine's stylesheet (`@mantine/core/styles.css`, imported by `mantine-effect/styles.css`) declares every CSS
variable of the default theme, and `createMantine(theme).css` adds those your [theme](/theming/theme-object)
changes. You can use these variables in CSS files, the `style` option or any other styles.

:::Note{tone="port" title="Effect UI"}
In Mantine, `MantineProvider` renders the theme's variables. In the port, render
`MantineStyles(h, mantine.css)` once, near the root of your app (see [MantineProvider](/theming/mantine-provider)).
For the default theme it renders nothing: `styles.css` already has every variable.
:::

## Typography variables

Typography variables control the font family, font size, line height, font weight, and other text-related properties
of all components.

### Font family

The following CSS variables assign font families to all components:

| Variable | Description | Default value |
| --- | --- | --- |
| --mantine-font-family | Controls the font-family property of most components | system sans-serif fonts |
| --mantine-font-family-monospace | Controls the font-family property of code blocks | system monospace fonts |
| --mantine-font-family-headings | Controls the font-family property of headings | system sans-serif fonts |

You can control these variables in the [theme](/theming/theme-object). Note that if
`theme.headings.fontFamily` isn't set, the `--mantine-font-family-headings` value
is the same as `--mantine-font-family`.

```ts
import { createMantine } from "mantine-effect"

export const mantine = createMantine({
  // Controls --mantine-font-family
  fontFamily: "Arial, sans-serif",

  // Controls --mantine-font-family-monospace
  fontFamilyMonospace: "Courier New, monospace",

  headings: {
    // Controls --mantine-font-family-headings
    fontFamily: "Georgia, serif"
  }
})
```

If you want to use system fonts as a fallback for custom fonts, reference the `DEFAULT_THEME`
value instead of defining it manually:

```ts
import { createMantine, DEFAULT_THEME } from "mantine-effect"

export const mantine = createMantine({
  fontFamily: `Roboto, ${DEFAULT_THEME.fontFamily}`
})
```

You can reference font family variables in your CSS:

```css
.text {
  font-family: var(--mantine-font-family);
}

.code {
  font-family: var(--mantine-font-family-monospace);
}

.heading {
  font-family: var(--mantine-font-family-headings);
}
```

And in the [ff style prop](/styles/style-props):

- `ff: "text"` uses the `--mantine-font-family` variable
- `ff: "monospace"` uses the `--mantine-font-family-monospace` variable
- `ff: "heading"` uses the `--mantine-font-family-headings` variable

```ts
import { Text } from "mantine-effect"

const view = (h) => Text(h, { ff: "monospace" }).children("This text uses the --mantine-font-family-monospace variable")
```

### Font size

Font size variables are used in most components to control text size. The
variable that is chosen depends on the component and its `size` option.

| Variable | Default value |
| --- | --- |
| --mantine-font-size-xs | 0.75rem (12px) |
| --mantine-font-size-sm | 0.875rem (14px) |
| --mantine-font-size-md | 1rem (16px) |
| --mantine-font-size-lg | 1.125rem (18px) |
| --mantine-font-size-xl | 1.25rem (20px) |

You can reference font size variables in CSS:

```css
.demo {
  font-size: var(--mantine-font-size-md);
}
```

And in the [fz style prop](/styles/style-props):

```ts
import { Text } from "mantine-effect"

const view = (h) => Text(h, { fz: "xl" }).children("This text uses --mantine-font-size-xl variable")
```

To define custom font sizes, use the `theme.fontSizes` property:

```ts
import { createMantine } from "mantine-effect"

export const mantine = createMantine({
  fontSizes: {
    xs: "0.5rem",
    sm: "0.75rem",
    md: "1rem",
    lg: "1.25rem",
    xl: "1.5rem"
  }
})
```

Note that the `theme.fontSizes` object is merged with `DEFAULT_THEME.fontSizes`:
you don't have to define all values, only those you want to change.

```ts
// Changes only xs font size,
// other values are taken from the DEFAULT_THEME
export const mantine = createMantine({
  fontSizes: {
    xs: "0.5rem"
  }
})
```

You can add any number of additional font sizes to the `theme.fontSizes` object.
These values are defined as CSS variables in the `--mantine-font-size-{size}` format:

```ts
export const mantine = createMantine({
  fontSizes: {
    xxs: "0.125rem",
    xxl: "2rem"
  }
})
```

After defining `theme.fontSizes`, you can reference these variables in your CSS:

```css
.demo {
  font-size: var(--mantine-font-size-xxs);
}
```

> **Case conversion**
>
> Case conversion (camelCase to kebab-case) isn't applied to custom font sizes.
> If you define `theme.fontSizes` with camelCase keys, reference them in camelCase.
> For example, if you define `{ customSize: "1rem" }`, reference it as `--mantine-font-size-customSize`.

### Line height

Line height variables are used in the [Text](/core/text) component. In other components,
line-height is either calculated based on font size or set to `--mantine-line-height`,
which is an alias for `--mantine-line-height-md`.

| Variable | Default value |
| --- | --- |
| --mantine-line-height | 1.55 |
| --mantine-line-height-xs | 1.4 |
| --mantine-line-height-sm | 1.45 |
| --mantine-line-height-md | 1.55 |
| --mantine-line-height-lg | 1.6 |
| --mantine-line-height-xl | 1.65 |

You can reference line height variables in your CSS:

```css
.demo {
  line-height: var(--mantine-line-height-md);
}
```

And in the [lh style prop](/styles/style-props):

```ts
import { Text } from "mantine-effect"

const view = (h) => Text(h, { lh: "xl" }).children("This text uses --mantine-line-height-xl variable")
```

To define custom line heights, use the `theme.lineHeights` property:

```ts
export const mantine = createMantine({
  lineHeights: {
    xs: "1.2",
    sm: "1.3",
    md: "1.4",
    lg: "1.5",
    xl: "1.6"
  }
})
```

### Headings

`theme.headings` controls the font-size, line-height, font-weight and text-wrap CSS properties
of headings in the [Title](/core/title) and [Typography](/core/typography) components.

| Variable | Description | Default value |
| --- | --- | --- |
| --mantine-heading-font-weight | Controls font-weight of all headings if not overridden | 700 |
| --mantine-heading-text-wrap | Controls text-wrap of all headings | wrap |
| --mantine-h1-font-size | h1 font-size | 2.125rem (34px) |
| --mantine-h1-line-height | h1 line-height | 1.3 |
| --mantine-h1-font-weight | h1 font-weight | 700 |
| --mantine-h2-font-size | h2 font-size | 1.625rem (26px) |
| --mantine-h2-line-height | h2 line-height | 1.35 |
| --mantine-h2-font-weight | h2 font-weight | 700 |
| --mantine-h3-font-size | h3 font-size | 1.375rem (22px) |
| --mantine-h3-line-height | h3 line-height | 1.4 |
| --mantine-h3-font-weight | h3 font-weight | 700 |
| --mantine-h4-font-size | h4 font-size | 1.125rem (18px) |
| --mantine-h4-line-height | h4 line-height | 1.45 |
| --mantine-h4-font-weight | h4 font-weight | 700 |
| --mantine-h5-font-size | h5 font-size | 1rem (16px) |
| --mantine-h5-line-height | h5 line-height | 1.5 |
| --mantine-h5-font-weight | h5 font-weight | 700 |
| --mantine-h6-font-size | h6 font-size | 0.875rem (14px) |
| --mantine-h6-line-height | h6 line-height | 1.5 |
| --mantine-h6-font-weight | h6 font-weight | 700 |

These variables are used in the [Title](/core/title) component; the `order` option
controls which heading level to use. For example, `order: 3` Title uses:

- `--mantine-h3-font-size`
- `--mantine-h3-line-height`
- `--mantine-h3-font-weight`

::Demo{id="usage"}

You can reference heading variables in your CSS:

```css
.h1 {
  font-size: var(--mantine-h1-font-size);
  line-height: var(--mantine-h1-line-height);
  font-weight: var(--mantine-h1-font-weight);
}
```

And in the [fz and lh style props](/styles/style-props):

```ts
import { Box } from "mantine-effect"

const view = (h) => Box(h, { fz: "h1", lh: "h1" }).children("This text uses --mantine-h1-* variables")
```

To change heading styles, use the `theme.headings` property:

```ts
export const mantine = createMantine({
  headings: {
    sizes: {
      h1: { fontSize: "2rem", lineHeight: "1.5", fontWeight: "500" },
      h2: { fontSize: "1.5rem", lineHeight: "1.6", fontWeight: "500" }
      // ...
    }
  }
})
```

The `theme.headings` object is deeply merged with the `DEFAULT_THEME.headings` object:
you don't have to define all values, only those you want to change.

```ts
// Changes only font-size of h1,
// other values are taken from the DEFAULT_THEME
export const mantine = createMantine({
  headings: {
    sizes: {
      h1: { fontSize: "2rem" }
    }
  }
})
```

### Font smoothing

Font smoothing variables control the [-webkit-font-smoothing and -moz-osx-font-smoothing](https://developer.mozilla.org/en-US/docs/Web/CSS/font-smooth)
CSS properties. They make text look better on screens with high pixel density.

Font smoothing variables are controlled by the `theme.fontSmoothing` [theme](/theming/theme-object) property, `true` by default.
If `theme.fontSmoothing` is `false`, both variables are set to `unset`.

| Variable | Description | Default value |
| --- | --- | --- |
| --mantine-webkit-font-smoothing | Controls -webkit-font-smoothing CSS property | antialiased |
| --mantine-moz-font-smoothing | Controls -moz-osx-font-smoothing CSS property | grayscale |

If you need to override font smoothing values, the best way is to disable `theme.fontSmoothing` and set [global styles](/styles/global-styles#add-global-styles-in-your-application)
on the body element:

```ts
// Disable font smoothing in your theme
export const mantine = createMantine({
  fontSmoothing: false
})
```

```css
/* Add global styles to your project with the font smoothing values you want */
body {
  -webkit-font-smoothing: subpixel-antialiased;
  -moz-osx-font-smoothing: auto;
}
```

## Colors variables

Colors variables are controlled by `theme.colors` and `theme.primaryColor`. Each color
defined in the `theme.colors` object has 10 shades. A theme color can be
referenced by its name and shade index, for example, `--mantine-color-red-6`.

You can define new colors on the theme object or override existing colors:

```ts
export const mantine = createMantine({
  colors: {
    demo: ["#FF0000", "#FF3333", "#FF6666", "#FF9999", "#FFCCCC", "#FFEEEE", "#FFFAFA", "#FFF5F5", "#FFF0F0", "#FFEBEB"]
  }
})
```

The code above defines the CSS variables `--mantine-color-demo-0` (`#FF0000`) to `--mantine-color-demo-9` (`#FFEBEB`).

### Variant colors

Some components like [Button](/core/button) or [Badge](/core/badge) have a `variant` option
that, in combination with the `color` option, controls the component's text, background and border colors.
For each variant and color, Mantine defines a set of CSS variables that control these colors.
For example, for the default `blue` color the following CSS variables are defined (light color scheme values):

| Variable | Description | Default value |
| --- | --- | --- |
| --mantine-color-blue-filled | Background color of filled variant | var(--mantine-color-blue-6) |
| --mantine-color-blue-filled-hover | Background color of filled variant on hover | var(--mantine-color-blue-7) |
| --mantine-color-blue-light | Background color of light variant | var(--mantine-color-blue-1) |
| --mantine-color-blue-light-hover | Background color of light variant on hover | var(--mantine-color-blue-2) |
| --mantine-color-blue-light-color | Text color of light variant | var(--mantine-color-blue-9) |
| --mantine-color-blue-outline | Border color of outline variant | var(--mantine-color-blue-6) |
| --mantine-color-blue-outline-hover | Background color of outline variant on hover | rgba(34, 139, 230, 0.05) |

For example, if you use the [Button](/core/button) component this way:

```ts
import { Button } from "mantine-effect"

const view = (h) => Button(h, { color: "pink", variant: "filled" }).children("Filled pink button")
```

The component has the following styles:

- Background color is `var(--mantine-color-pink-filled)`
- Background color on hover is `var(--mantine-color-pink-filled-hover)`
- Text color is `var(--mantine-color-white)`
- Border color is `transparent`

Note that the variables above aren't static: they are generated from the values of
`theme.colors` and `theme.primaryShade`, and their values differ between
dark and light color schemes. To keep Mantine 8's translucent light variants, pass
`v8CssVariablesResolver` to `createMantine` (see below).

Variant colors variables are used in all components that support the `color` option, for example,
[Button](/core/button), [Badge](/core/badge), [Avatar](/core/avatar) and [Pagination](/core/pagination).
The colors these components use are determined by the `cssVariablesResolver` described below
and [variantColorResolver](/styles/variants-sizes#variantcolorresolver).

### Primary color variables

Primary color variables are defined by `theme.primaryColor` (which must be a key of `theme.colors`).
The following CSS variables are defined for the primary color:

| Variable | Description | Default value |
| --- | --- | --- |
| --mantine-primary-color-{shade} | Shade is 0-9 to reference a specific primary color shade | var(--mantine-color-{primaryColor}-{shade}) |
| --mantine-primary-color-filled | Background color of filled variant | var(--mantine-color-{primaryColor}-filled) |
| --mantine-primary-color-filled-hover | Background color of filled variant on hover | var(--mantine-color-{primaryColor}-filled-hover) |
| --mantine-primary-color-light | Background color of light variant | var(--mantine-color-{primaryColor}-light) |
| --mantine-primary-color-light-hover | Background color of light variant on hover | var(--mantine-color-{primaryColor}-light-hover) |
| --mantine-primary-color-light-color | Text color of light variant | var(--mantine-color-{primaryColor}-light-color) |

You can reference primary color variables in CSS:

```css
.demo {
  color: var(--mantine-primary-color-0);
  background-color: var(--mantine-primary-color-filled);
}
```

### Other color variables

The following colors are used in various components. Note that default values
are given for the light color scheme; dark color scheme values are different.

| Variable | Description | Default value |
| --- | --- | --- |
| --mantine-color-white | Value of theme.white | #fff |
| --mantine-color-black | Value of theme.black | #000 |
| --mantine-color-text | Color used for text in the body element | #000 |
| --mantine-color-body | Body background color | #fff |
| --mantine-color-error | Color used for error messages and states | var(--mantine-color-red-6) |
| --mantine-color-success | Color used for success messages and states | var(--mantine-color-teal-8) |
| --mantine-color-placeholder | Color used for input placeholders | var(--mantine-color-gray-5) |
| --mantine-color-dimmed | Color used for dimmed text | var(--mantine-color-gray-6) |
| --mantine-color-bright | Color used for bright text | var(--mantine-color-black) |
| --mantine-color-anchor | Color used for links | var(--mantine-color-blue-6) |
| --mantine-color-default | Background color of default variant | var(--mantine-color-white) |
| --mantine-color-default-hover | Background color of default variant on hover | var(--mantine-color-gray-0) |
| --mantine-color-default-color | Text color of default variant | var(--mantine-color-black) |
| --mantine-color-default-border | Border color of default variant | var(--mantine-color-gray-4) |
| --mantine-color-disabled | Background color of disabled elements | var(--mantine-color-gray-2) |
| --mantine-color-disabled-color | Text color of disabled elements | var(--mantine-color-gray-5) |
| --mantine-color-disabled-border | Border color of disabled elements | var(--mantine-color-gray-3) |

## Spacing variables

`theme.spacing` values are used in most components to control paddings, margins, and other
spacing-related properties. The following CSS variables are defined based on `theme.spacing`:

| Variable | Default value |
| --- | --- |
| --mantine-spacing-xs | 0.625rem (10px) |
| --mantine-spacing-sm | 0.75rem (12px) |
| --mantine-spacing-md | 1rem (16px) |
| --mantine-spacing-lg | 1.25rem (20px) |
| --mantine-spacing-xl | 2rem (32px) |

To define custom spacing values, use the `theme.spacing` property:

```ts
export const mantine = createMantine({
  spacing: {
    xs: "0.5rem",
    sm: "0.75rem",
    md: "1rem",
    lg: "1.5rem",
    xl: "2rem"
  }
})
```

## Border radius variables

Components that support the `radius` option use border radius variables.
The following CSS variables are defined based on `theme.radius`:

| Variable | Default value |
| --- | --- |
| --mantine-radius-xs | 0.125rem (2px) |
| --mantine-radius-sm | 0.25rem (4px) |
| --mantine-radius-md | 0.5rem (8px) |
| --mantine-radius-lg | 1rem (16px) |
| --mantine-radius-xl | 2rem (32px) |

Additionally, the `--mantine-radius-default` variable is defined based on the `theme.defaultRadius`
value. If the `radius` option of a component isn't set, `--mantine-radius-default` is used instead.

To define custom border radius values, use the `theme.radius` and `theme.defaultRadius` properties:

```ts
export const mantine = createMantine({
  defaultRadius: "sm",
  radius: {
    xs: "0.25rem",
    sm: "0.5rem",
    md: "1rem",
    lg: "2rem",
    xl: "3rem"
  }
})
```

## Shadow variables

Shadow variables are used in all components that support the `shadow` option. The following CSS
variables are defined based on `theme.shadows`:

| Variable | Default value |
| --- | --- |
| --mantine-shadow-xs | 0 1px 3px rgba(0, 0, 0, 0.05), 0 1px 2px rgba(0, 0, 0, 0.1) |
| --mantine-shadow-sm | 0 1px 3px rgba(0, 0, 0, 0.05), rgba(0, 0, 0, 0.05) 0 10px 15px -5px, rgba(0, 0, 0, 0.04) 0 7px 7px -5px |
| --mantine-shadow-md | 0 1px 3px rgba(0, 0, 0, 0.05), rgba(0, 0, 0, 0.05) 0 20px 25px -5px, rgba(0, 0, 0, 0.04) 0 10px 10px -5px |
| --mantine-shadow-lg | 0 1px 3px rgba(0, 0, 0, 0.05), rgba(0, 0, 0, 0.05) 0 28px 23px -7px, rgba(0, 0, 0, 0.04) 0 12px 12px -7px |
| --mantine-shadow-xl | 0 1px 3px rgba(0, 0, 0, 0.05), rgba(0, 0, 0, 0.05) 0 36px 28px -7px, rgba(0, 0, 0, 0.04) 0 17px 17px -7px |

To define custom shadow values, use the `theme.shadows` property:

```ts
export const mantine = createMantine({
  shadows: {
    xs: "0 1px 2px rgba(0, 0, 0, 0.1)",
    sm: "0 1px 3px rgba(0, 0, 0, 0.1)",
    md: "0 2px 4px rgba(0, 0, 0, 0.1)",
    lg: "0 4px 8px rgba(0, 0, 0, 0.1)",
    xl: "0 8px 16px rgba(0, 0, 0, 0.1)"
  }
})
```

## z-index variables

z-index variables are defined in `@mantine/core/styles.css`. Unlike other variables,
z-index variables aren't controlled by the theme and aren't exposed in the theme object.

| Variable | Default value |
| --- | --- |
| --mantine-z-index-app | 100 |
| --mantine-z-index-modal | 200 |
| --mantine-z-index-popover | 300 |
| --mantine-z-index-overlay | 400 |
| --mantine-z-index-max | 9999 |

You can reference z-index variables in CSS:

```css
/* Display content above the modal */
.my-content {
  z-index: calc(var(--mantine-z-index-modal) + 1);
}
```

And in components, by referencing the CSS variable:

```ts
import { Modal } from "mantine-effect"

const view = (h, model) =>
  Modal(h, {
    zIndex: "var(--mantine-z-index-max)",
    opened: model.opened,
    onClose: Msg.RequestedCloseModal(),
    children: "Modal content"
  })
```

:::Note{tone="port" title="Effect UI"}
Popups, modals and drawers open in the browser's top layer, which sits above every z-index on the page,
so you rarely need to raise theirs. The option still writes Mantine's variables (`--overlay-z-index`…).
:::

## CSS variables resolver

The `cssVariablesResolver` option of `createMantine` (Mantine's `MantineProvider` prop) modifies the values of
Mantine CSS variables or adds your own. `cssVariablesResolver` is a function that accepts the [theme](/theming/theme-object)
as its single argument and returns an object with CSS variables divided into three groups:

- `variables`: variables that don't depend on the color scheme
- `light`: variables for the light color scheme only
- `dark`: variables for the dark color scheme only

Example of adding new CSS variables based on `theme.other`:

```ts
import { createMantine, type CSSVariablesResolver } from "mantine-effect"

const resolver: CSSVariablesResolver = (theme) => ({
  variables: {
    "--mantine-hero-height": String(theme.other.heroHeight)
  },
  light: {
    "--mantine-color-deep-orange": String(theme.other.deepOrangeLight)
  },
  dark: {
    "--mantine-color-deep-orange": String(theme.other.deepOrangeDark)
  }
})

export const mantine = createMantine(
  {
    other: {
      deepOrangeLight: "#E17900",
      deepOrangeDark: "#FC8C0C",
      heroHeight: "400px"
    }
  },
  { cssVariablesResolver: resolver }
)

// Once, near the root of your app: MantineStyles(h, mantine.css)
```

Then you can use the `--mantine-hero-height` and `--mantine-color-deep-orange` variables
in any part of your application:

```css
.hero {
  height: var(--mantine-hero-height);

  /* background color changes based on color scheme */
  background-color: var(--mantine-color-deep-orange);
}
```

The variables your resolver returns are merged over Mantine's own, so it can also override them.
`v8CssVariablesResolver` is a complete resolver that keeps Mantine 8's translucent light variants:

```ts
import { createMantine, v8CssVariablesResolver } from "mantine-effect"

export const mantine = createMantine({}, { cssVariablesResolver: v8CssVariablesResolver })
```
