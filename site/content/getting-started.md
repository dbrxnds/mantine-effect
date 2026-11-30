---
title: Getting started
description: Install mantine-effect and render your first components with Effect UI
group: Getting started
order: 1
upstream: getting-started
source: index.ts
---

mantine-effect is [Mantine](https://mantine.dev) 9.8.3 (`@mantine/core` and `@mantine/notifications`)
ported to [Effect UI](https://github.com/Effect-TS/ui) (`@effect/ui` and `@effect/ui-kit`), with no React.
Every component renders Mantine's DOM (the same elements, class names, `data-*` attributes and CSS
variables), so Mantine's own stylesheet styles it unchanged. Its options and behavior are Mantine's,
written the Effect UI way: your Model owns every value, and interactions are messages.
[The Effect UI way](/effect-ui-way) lists every difference.

If you haven't used Effect UI, read its documentation first: it ships in the package, as
`node_modules/@effect/ui/AGENTS.md`.

## Installation

Install Effect UI and the port. `@effect/ui` is in public preview and installs from `pkg.pr.new` snapshots:

```sh
pnpm add effect \
  @effect/ui@https://pkg.pr.new/Effect-TS/ui/@effect/ui@main \
  @effect/ui-kit@https://pkg.pr.new/Effect-TS/ui/@effect/ui-kit@main
pnpm add mantine-effect@github:dbrxnds/mantine-effect
```

mantine-effect depends on `@mantine/core`, `@mantine/hooks` and `@mantine/notifications` pinned to exactly
9.8.3, because its DOM and class names must match that version's CSS. Your package manager installs
them with it. They list React as a peer dependency, so React is installed too, but no React code is
imported or bundled.

The package ships its TypeScript sources, so build your app with a bundler that compiles TypeScript,
such as [Vite](https://vitejs.dev/). Effect UI requires `strict` and `exactOptionalPropertyTypes` in
`tsconfig.json`.

:::Note{tone="port" title="Effect UI"}
There is no PostCSS step. Mantine's CSS is already compiled in its packages, and the port doesn't use
`postcss-preset-mantine` or its mixins and functions. In your own CSS, use plain CSS with Mantine's
[CSS variables](/styles/css-variables) and `data-*` attributes instead; see [Styles overview](/styles/styles-overview).
:::

## Styles

Import the styles once, in the entry module of your application:

```ts
import "mantine-effect/styles.css"
```

`mantine-effect/styles.css` imports Mantine's own CSS from the pinned packages
(`@mantine/core/styles.css` and `@mantine/notifications/styles.css`) and adds two files the port
generates: the rules of [responsive values](/styles/responsive), and one rule the port's popups share.
To place the styles in a CSS layer, import `mantine-effect/styles.layer.css` instead. See
[Mantine styles](/styles/mantine-styles) to import only some components' CSS.

## MantineProvider

Mount your application's root component under [MantineProvider](/theming/mantine-provider). It owns the
color scheme and sets `data-mantine-color-scheme` on `<html>`. Bind your [theme](/theming/theme-object)
to the components with `createMantine`, and render the CSS variables it changes with `MantineStyles`:

```ts
// theme.ts
import { createMantine } from "mantine-effect"

export const mantine = createMantine({
  // Your theme override here
})
```

```ts
// App.ts
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { MantineProvider, MantineStyles } from "mantine-effect"
import { mantine } from "./theme.ts"

export const App = Html.component({ name: "App", model: Schema.Struct({}), message: Schema.Never }).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    MantineProvider(h, {
      props: { defaultColorScheme: "light" },
      view: () => h.div.children(MantineStyles(h, mantine.css), Home(h, {}))
    })
})
```

```ts
// main.ts
import "mantine-effect/styles.css"
import { BrowserHost } from "@effect/ui/html"
import { Effect, Layer } from "effect"
import { App } from "./App.ts"

Layer.launch(BrowserHost.mount(App, {}, document.getElementById("root")!)).pipe(Effect.runFork)
```

If your application renders on the server, there is nothing more to add: the provider writes the
`data-mantine-color-scheme` attribute into the document head, so the server's HTML has it.
Mantine's `ColorSchemeScript` and `mantineHtmlProps` aren't needed.

## Your first component

Components are view functions: call them with your component's `h` and an options object, and add
children to the builder they return. Values live in your Model, and a control reports a change with a
message you map it to:

::Demo{id="first-component"}

With a theme, take the components from `createMantine`'s result, `const { Button, TextInput } = mantine`,
instead of importing them from `mantine-effect`. Components imported directly use the default theme.

All set! You can now use mantine-effect components in your application.

## Set up VS Code

To get CSS variables autocomplete, install the [CSS Variable Autocomplete extension](https://marketplace.visualstudio.com/items?itemName=vunguyentuan.vscode-css-variables).
Then create a `.vscode/settings.json` file in the root folder of your project with the following content:

```json
{
  "cssVariables.lookupFiles": ["**/*.css", "node_modules/@mantine/core/styles.css"]
}
```

## DevTools

In development, the [Effect UI DevTools](https://github.com/Effect-TS/ui) (`@effect/ui-devtools`) show
every component instance, Mantine's stateful parts included (each `Transition`, `ComboboxStore`,
`ScrollArea`…), with its Model and what each message changed. Add the Vite plugin:

```ts
// vite.config.ts
import { DevToolsVite } from "@effect/ui-devtools/node"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [DevToolsVite.plugin({ overlay: { position: "BottomRight" } })]
})
```

## Learn

Before you jump into the code, learn more about theming and styling options.
The most important documentation pages are:

- [The Effect UI way](/effect-ui-way): how the port differs from Mantine
- [Theme object](/theming/theme-object): learn about available theme properties
- [Colors](/theming/colors): learn how to add or replace colors in the theme object
- [Styles overview](/styles/styles-overview): the ways to style components
- [Responsive styles](/styles/responsive): learn how to apply responsive styles to components
- [Styles API](/styles/styles-api): learn how to style inner elements of any component

## Support Mantine

mantine-effect exists because of Mantine's design, CSS and documentation. Support the original project:
contribute financially by [sponsoring Mantine on OpenCollective](https://opencollective.com/mantinedev),
share feedback in [GitHub Discussions](https://github.com/mantinedev/mantine/discussions) and star
[Mantine on GitHub](https://github.com/mantinedev/mantine).

## License

mantine-effect is distributed under the MIT license. Mantine is MIT licensed, © Vitaly Rtishchev.
