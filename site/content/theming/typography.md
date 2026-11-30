---
title: Typography
description: Fonts, font sizes, line heights and headings of the theme
group: Theming
upstream: theming/typography
source: core/theme.ts
---

## Change fonts

You can change fonts and other text styles for headings, code, and all other components with the following theme properties:

- `theme.fontFamily`: controls the font-family in all components except [Title](/core/title), [Code](/core/code), and [Kbd](/core/kbd)
- `theme.fontFamilyMonospace`: controls the font-family of components that require a monospace font: [Code](/core/code) and [Kbd](/core/kbd)
- `theme.headings.fontFamily`: controls the font-family of h1-h6 tags in the [Title](/core/title) and [Typography](/core/typography) components; falls back to `theme.fontFamily` if not defined

::Demo{id="fonts"}

Fonts reach components through CSS variables (`--mantine-font-family`, `--mantine-font-family-monospace`,
`--mantine-font-family-headings`), so render the theme's CSS with `MantineStyles(h, mantine.css)` once, near
the root of your app.

## System fonts

By default, Mantine uses system fonts. This means that different devices display components based on the available font.
For example, macOS and iOS users see the [San Francisco font](https://developer.apple.com/fonts/),
Windows users see the [Segoe UI font](https://docs.microsoft.com/en-us/typography/font-list/segoe-ui),
Android users see the [Roboto font](https://fonts.google.com/specimen/Roboto), and so on.
This approach provides a familiar experience to users and avoids common problems
related to custom fonts loading (layout shift, invisible text, etc.). If you don't have strict
requirements, use system fonts for better performance.

Default values for theme properties:

- The default value of `theme.fontFamily` and `theme.headings.fontFamily` is `-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif, Apple Color Emoji, Segoe UI Emoji`
- The default value of `theme.fontFamilyMonospace` is `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, Courier New, monospace`

## Font sizes

::Demo{id="font-size-configurator"}

The `theme.fontSizes` property defines font-size values for all components:

```ts
import { createMantine } from "mantine-effect"

export const mantine = createMantine({
  fontSizes: {
    xs: "10px",
    sm: "11px",
    md: "14px",
    lg: "16px",
    xl: "20px"
  }
})
```

:::Note{tone="port" title="Effect UI"}
The port types `theme.fontSizes` as strings, so write CSS values (`"14px"`, `rem(14)`) where Mantine also
takes numbers. The same holds for `spacing`, `radius`, `lineHeights` and the other size scales.
:::

Default `theme.fontSizes` values:

| Key | Value | Value in px |
| --- | --- | --- |
| xs | calc(0.75rem * var(--mantine-scale)) | 12px |
| sm | calc(0.875rem * var(--mantine-scale)) | 14px |
| md | calc(1rem * var(--mantine-scale)) | 16px |
| lg | calc(1.125rem * var(--mantine-scale)) | 18px |
| xl | calc(1.25rem * var(--mantine-scale)) | 20px |

## Line heights

The `theme.lineHeights` property defines line-height values for the [Text](/core/text) component;
most other components use `theme.lineHeights.md` by default:

```ts
import { createMantine } from "mantine-effect"

export const mantine = createMantine({
  lineHeights: {
    xs: "1.4",
    sm: "1.45",
    md: "1.55",
    lg: "1.6",
    xl: "1.65"
  }
})
```

Default `theme.lineHeights` values:

| Key | Value |
| --- | --- |
| xs | 1.4 |
| sm | 1.45 |
| md | 1.55 |
| lg | 1.6 |
| xl | 1.65 |

## h1-h6 styles

To customize headings styles in the [Title](/core/title) and [Typography](/core/typography) components,
set `theme.headings`:

```ts
import { createMantine } from "mantine-effect"

export const mantine = createMantine({
  headings: {
    // properties for all headings
    fontWeight: "400",
    fontFamily: "Roboto",

    // properties for individual headings, all of them are optional
    sizes: {
      h1: { fontWeight: "100", fontSize: "36px", lineHeight: "1.4" },
      h2: { fontSize: "30px", lineHeight: "1.5" },
      // ...up to h6
      h6: { fontWeight: "900" }
    }
  }
})
```

With `theme.headings` you can customize font-size, font-weight, and line-height per heading level.
If you need more control over styles, use the [:is selector](https://developer.mozilla.org/en-US/docs/Web/CSS/:is)
with the [Styles API](/styles/styles-api) to target a specific heading level:

::Demo{id="headings-styles"}
