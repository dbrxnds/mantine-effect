---
title: Color schemes
description: Light, dark and auto color schemes, data-mantine-color-scheme and how to switch them
group: Theming
upstream: theming/color-schemes
source: MantineProvider.ts
---

[MantineProvider](/theming/mantine-provider) manages the color scheme of your application.
You can configure the default color scheme with the `defaultColorScheme` prop; possible values are `light`,
`dark`, and `auto` (the system color scheme is used). The default value is `light`.

```ts
import { MantineProvider } from "mantine-effect"

MantineProvider(h, {
  props: { defaultColorScheme: "dark" },
  view: () => App(h, {})
})
```

## data-mantine-color-scheme attribute

When [MantineProvider](/theming/mantine-provider) is mounted, it sets a `data-mantine-color-scheme`
attribute on the `<html />` element to the value that the user has selected or to the value of the `defaultColorScheme` prop.
The `data-mantine-color-scheme` attribute is used in all component styles to determine which colors each component should use.

:::Note{tone="port" title="Effect UI"}
The provider sets the attribute through the document head (`HtmlHead.htmlData`), so it is already on
`<html>` in server-rendered HTML, before any script runs. With `auto`, the provider resolves the system
scheme with a `prefers-color-scheme` media query Subscription, so it is `light` on the server and becomes
`dark` in the browser when the system prefers it.
:::

## Reading and changing the color scheme

Mantine's `useMantineColorScheme` hook gets and sets the current color scheme value:

```ts
// Mantine
function useMantineColorScheme(): {
  colorScheme: "dark" | "light" | "auto"
  setColorScheme: (colorScheme: "dark" | "light" | "auto") => void
  toggleColorScheme: () => void
  clearColorScheme: () => void
}
```

:::Note{tone="port" title="Effect UI"}
There are no hooks. `MantineProvider` is an owner of shared state: a component below it reads
`{ colorScheme, computedColorScheme }` with `reads: { mantine: MantineProvider }` (`h.reads.mantine` in its
view, `$.reads.mantine` in its `update`), and changes it by sending the provider a message from `update`:

| Mantine | mantine-effect |
| --- | --- |
| `setColorScheme(value)` | `$.send(MantineProvider, MantineProviderMessage.RequestedColorScheme({ colorScheme: value }))` |
| `toggleColorScheme()` | `$.send(MantineProvider, MantineProviderMessage.RequestedColorSchemeToggle())` |
| `clearColorScheme()` | `$.send(MantineProvider, MantineProviderMessage.RequestedColorSchemeClear())` |

A component that only sends needs no `reads` entry.
:::

::Demo{id="color-scheme"}

## Computed color scheme

Mantine's `useComputedColorScheme` returns the computed color scheme: either `light` or `dark`.
In the port it is the `computedColorScheme` field of the provider's shared value. Use it to implement
color scheme toggle logic:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { MantineProvider, MantineProviderMessage } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedToggle: {} })

const Toggle = Html.component({
  name: "Toggle",
  model: Schema.Struct({}),
  message: Msg,
  reads: { mantine: MantineProvider }
}).make({
  init: () => ({}),
  update: ($, message) =>
    Msg.match(message, {
      // Incorrect: if colorScheme is "auto", it can mean both light and dark
      //   colorScheme: $.reads.mantine.colorScheme === "dark" ? "light" : "dark"
      // Correct: computedColorScheme is always either "light" or "dark"
      ClickedToggle: () =>
        $.send(
          MantineProvider,
          MantineProviderMessage.RequestedColorScheme({
            colorScheme: $.reads.mantine.computedColorScheme === "dark" ? "light" : "dark"
          })
        )
    }),
  view: (h) => h.button.on("click", Msg.ClickedToggle()).children("Toggle color scheme")
})
```

`RequestedColorSchemeToggle()` does exactly this: it toggles from the computed scheme to the other one.

## Transitions during color scheme change

Mantine disables transitions on all elements while the color scheme changes, to avoid inconsistent
animations, unless you pass `keepTransitions: true` to `useMantineColorScheme`.

:::Note{tone="port" title="Effect UI"}
The port doesn't disable transitions during a change, so there is no `keepTransitions` option:
transitions always run, as with `keepTransitions: true`.
:::

## Color scheme value caveats

Mantine stores the color scheme value in local storage, so the value can differ between the client and the
server, and you can't use the `colorScheme` value in a server-rendered app's markup without a hydration
mismatch.

:::Note{tone="port" title="Effect UI"}
The port doesn't persist the preference, so the server and the client start from the same value. It is
still best to style by color scheme in CSS, with the `data-mantine-color-scheme` attribute, rather than
branching on `computedColorScheme` in a view: with `auto`, the server renders `light` before the
browser knows the system scheme.
:::

Mantine's `dark` and `light` mixins from [postcss-preset-mantine](https://mantine.dev/styles/postcss-preset/) are selectors on
that attribute. Without PostCSS, write the selectors out:

::Demo{id="color-scheme-control"}

## ColorSchemeScript

Mantine's `ColorSchemeScript` renders a script that sets the `data-mantine-color-scheme` attribute
on the `<html />` element before hydration, to avoid a flash of the wrong color scheme in server-side
rendered applications.

:::Note{tone="port" title="Effect UI"}
There is no `ColorSchemeScript`: the provider writes the attribute into the document head while the server
renders, so the HTML arrives with it.
:::

## Auto color scheme

Set `defaultColorScheme: "auto"` on `MantineProvider` to use the system color scheme.
In this case, the color scheme is controlled by the user's OS:

```ts
import { MantineProvider } from "mantine-effect"

MantineProvider(h, {
  props: { defaultColorScheme: "auto" },
  view: () => App(h, {})
})
```

## Color scheme manager

In Mantine, a color scheme manager (`colorSchemeManager` prop) stores the value in local storage or any
other external storage.

:::Note{tone="port" title="Effect UI"}
There is no color scheme manager and the preference isn't persisted. To keep a choice across visits, read
`colorScheme` from the provider's shared value in your app, store it where you like (with a Command), and
pass it back as `defaultColorScheme` on the next visit.
:::

## Default color scheme

The default color scheme value is used when the user has not selected any color scheme yet.
If `defaultColorScheme` is not set, then `light` is used.

```ts
MantineProvider(h, {
  props: { defaultColorScheme: "dark" },
  view: () => App(h, {})
})
```

## Force color scheme

You can force the color scheme value to be either `light` or `dark` with the `forceColorScheme` prop.
If `forceColorScheme` is set, then `defaultColorScheme` is ignored, and the provider ignores
`RequestedColorScheme` and `RequestedColorSchemeToggle`.

```ts
MantineProvider(h, {
  props: { forceColorScheme: "light" },
  view: () => App(h, {})
})
```

## lightHidden and darkHidden props

All components support the `lightHidden` and `darkHidden` options that hide a component
in a specific color scheme:

::Demo{id="light-dark-hidden"}

## With disabled JavaScript

Mantine asks you to set the `data-mantine-color-scheme` attribute on `<html />` yourself to support users
with disabled JavaScript.

:::Note{tone="port" title="Effect UI"}
Render your app on the server (`HtmlServer` from `@effect/ui/html`): the provider's head entry writes the
attribute into the HTML, so the page has the right colors with JavaScript disabled.
:::
