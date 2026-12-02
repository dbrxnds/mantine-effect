---
title: MantineProvider
description: Theme, color scheme and CSS variables of your application
group: Theming
upstream: theming/mantine-provider
source: MantineProvider.ts
---

In Mantine, `MantineProvider` provides a [theme object](/theming/theme-object) context value, manages color scheme
changes, and injects [CSS variables](/styles/css-variables). It must be rendered at the root of your
application and should be used only once.

:::Note{tone="port" title="Effect UI"}
The port splits those three jobs, because there is no React context and a shared value can't hold the
theme's functions:

- **The theme** is bound to the view functions by `createMantine(theme)`, which returns every
  component with the theme as its `theme` option.
- **The CSS variables** the theme changes are `createMantine(theme).css`, which you render once with
  `MantineStyles(h, css)`.
- **The color scheme** is owned by `MantineProvider`, a headless Effect UI component that sets
  `data-mantine-color-scheme` on `<html>` and shares `{ colorScheme, computedColorScheme }` with the
  components below it.
:::

## Usage

```ts
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { createMantine, MantineProvider, MantineStyles } from "mantine-effect"

export const mantine = createMantine({
  // Your theme override here
})

export const Root = Html.component({ name: "Root", model: Schema.Struct({}), message: Schema.Never }).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    MantineProvider(h, {
      props: { defaultColorScheme: "light" },
      view: () => h.div.children(MantineStyles(h, mantine.css), App(h, {}))
    })
})
```

Components of your app take the bound view functions from `mantine`:

```ts
import { mantine } from "./theme.ts"

const { Button, Group } = mantine
```

## MantineProvider props

`MantineProvider` takes these props, in its `props` field:

```ts
interface MantineProviderProps {
  /** Default color scheme value; `light` by default */
  defaultColorScheme?: "light" | "dark" | "auto"

  /** Forces color scheme value; if set, MantineProvider ignores `defaultColorScheme` and color scheme requests */
  forceColorScheme?: "light" | "dark"
}
```

and a `view` closure with the rest of your app. Mantine's other props map to the port as follows.

### theme

Pass a [theme object](/theming/theme-object) override to `createMantine`. It is merged with the default
theme and bound to every component `createMantine` returns.

```ts
import { createMantine } from "mantine-effect"

export const mantine = createMantine({
  fontFamily: "Open Sans, sans-serif",
  primaryColor: "cyan"
})
```

A component called without `createMantine` (imported straight from `mantine-effect`) uses the default theme.

### colorSchemeManager

Mantine's `colorSchemeManager` retrieves and stores the color scheme value in external storage, `window.localStorage` by default.

:::Note{tone="port" title="Effect UI"}
There is no color scheme manager, and the preference isn't persisted. To keep a user's choice, store the
provider's shared `colorScheme` in your app and pass it back as `defaultColorScheme`. See the
[color schemes guide](/theming/color-schemes).
:::

### defaultColorScheme

The `defaultColorScheme` value is used when the user hasn't selected a color scheme.
Possible values are `light`, `dark`, and `auto`. By default, the color scheme value is `light`.
You can learn more about color scheme management in the [color schemes guide](/theming/color-schemes).

```ts
MantineProvider(h, {
  props: { defaultColorScheme: "dark" },
  view: () => App(h, {})
})
```

### cssVariablesSelector

`cssVariablesSelector` is a CSS selector to which [CSS variables](/styles/css-variables) are added.
By default, variables are applied to `:root` and `:host`.

:::Note{tone="port" title="Effect UI"}
`createMantine(theme).css` uses `:root` and `:host`. For another selector, build the CSS with `themeCss`,
which takes Mantine's `cssVariablesSelector`, and render it with `MantineStyles`:

```ts
import { MantineStyles, themeCss } from "mantine-effect"

MantineStyles(h, themeCss(mantine.theme, { cssVariablesSelector: "html" }))
```
:::

### withCssVariables

`withCssVariables` determines whether theme CSS variables are added to the given `cssVariablesSelector`.

:::Note{tone="port" title="Effect UI"}
The variables are only added where you render `MantineStyles(h, mantine.css)`. Leave it out to manage the
variables in a `.css` file of your own (you then have to write every token that isn't part of the
default theme).
:::

### deduplicateCssVariables

`deduplicateCssVariables` determines whether CSS variables are deduplicated: if a CSS variable has the same value
as in the default theme, it isn't added at runtime. By default, it is `true`.

:::Note{tone="port" title="Effect UI"}
`createMantine(theme).css` is always deduplicated: it has only what differs from `@mantine/core/styles.css`,
and nothing for the default theme. For every variable, call `themeCss(mantine.theme, { deduplicateCssVariables: false })`.
:::

### deduplicateInlineStyles

`deduplicateInlineStyles` enables React 19 style tag deduplication for responsive
[style props](/styles/style-props).

:::Note{tone="port" title="Effect UI"}
Not needed: responsive style props don't render `<style />` tags. The rules ship once in
`mantine-effect/styles.css`, and each element sets custom properties inline. See [responsive styles](/styles/responsive).
:::

### getRootElement

`getRootElement` returns the element that gets the `data-mantine-color-scheme` attribute, `<html />` by default.

:::Note{tone="port" title="Effect UI"}
Not supported: the attribute is always on `<html>`, where the provider writes it through the document head.
:::

### classNamesPrefix

`classNamesPrefix` is a prefix for components' static classes (for example `{selector}-Text-root`).
The default value is `mantine`: all components have a `mantine-` prefix in their **static classes**.

With the default prefix, the [Text](/core/text) component has the following classes:

- `mantine-focus-auto`: global utility class
- `m_b6d8b162`: component class; library styles are applied with this class
- `mantine-Text-root`: component static class, part of the [Styles API](/styles/styles-api)

:::Note{tone="port" title="Effect UI"}
Not supported: static classes always have the `mantine-` prefix.
:::

### withStaticClasses

`withStaticClasses` determines whether components have static classes, for example, `mantine-Button-root`.

:::Note{tone="port" title="Effect UI"}
Not supported: components always have their static classes.
:::

### withGlobalClasses

`withGlobalClasses` determines whether global classes are added with a `<style />` tag.
Global classes are required for the `hiddenFrom`/`visibleFrom` props to work.

:::Note{tone="port" title="Effect UI"}
There's no `withGlobalClasses`: the global classes always ship as CSS. `lightHidden` and `darkHidden`
come with `@mantine/core/styles.css`, and the `hiddenFrom` and `visibleFrom` rules that Mantine's
provider generates are in `mantine-effect/styles.css` for the default breakpoints, and in
`createMantine(theme).css` for custom ones.
:::

### getStyleNonce

`getStyleNonce` is a function that generates a [nonce](https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/nonce) attribute for dynamically generated `<style />` tags.

:::Note{tone="port" title="Effect UI"}
Not supported. The port renders `<style />` only where you place `MantineStyles`, and where a component
needs `InlineStyles` (container queries and breakpoints that aren't theme keys).
:::

### cssVariablesResolver

`cssVariablesResolver` is a function that generates CSS variables based on the [theme object](/theming/theme-object).
In the port it is an option of `createMantine`:

```ts
import { createMantine } from "mantine-effect"

export const mantine = createMantine(
  { other: { heroHeight: "400px" } },
  {
    cssVariablesResolver: (theme) => ({
      variables: { "--mantine-hero-height": String(theme.other.heroHeight) },
      light: {},
      dark: {}
    })
  }
)
```

You can learn more about Mantine CSS variables in the [CSS variables guide](/styles/css-variables#css-variables-resolver).

### env

Mantine's `env="test"` disables transitions and portals in [Jest](https://mantine.dev/guides/jest/) or [Vitest](https://mantine.dev/guides/vitest/) tests.

:::Note{tone="port" title="Effect UI"}
There is no `env` prop, and the port has no portals. Test with Effect UI's own tools (`Story`, `Scene`,
`Play`), which resolve the Commands and fire the Subscriptions that transitions use.
:::
