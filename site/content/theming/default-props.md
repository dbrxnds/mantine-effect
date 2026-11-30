---
title: Default props
description: Set default props of any component in the theme
group: Theming
upstream: theming/default-props
source: core/styles.ts
---

You can define default props for every component by setting `theme.components`.
These props are used by all components in your application unless they are overridden by the component's options:

::Demo{id="default-props"}

:::Note{tone="port" title="Effect UI"}
There is no `Button.extend`: a `theme.components` entry is a plain object with `defaultProps`, `classNames`,
`styles` and `vars`, keyed by the component's name. `defaultProps` can also be a function of the theme.
The defaults reach the components that `createMantine` returns.
:::

## Default props with MantineThemeProvider

In Mantine, `MantineThemeProvider` defines default props for a part of your application.

:::Note{tone="port" title="Effect UI"}
There is no `MantineThemeProvider`. Call `createMantine` with another theme and use its components in that
part of your application. Components imported straight from `mantine-effect` use the default theme:

```ts
import { createMantine } from "mantine-effect"

const cyan = createMantine({
  components: {
    Button: { defaultProps: { color: "cyan", variant: "outline" } }
  }
})

const view = (h) => [
  // Part of the app with the theme
  cyan.Button(h).children("Outline cyan"),
  // Another part without it
  Button(h).children("Default")
]
```
:::

## Default props for compound components

Some components like [Menu](/core/menu) and [Tabs](/core/tabs) have associated compound components:
`Menu.Item`, `Tabs.List`, etc. In Mantine, you add default props to these components by omitting the dot from the component name
(`MenuItem`, `TabsList`).

:::Note{tone="port" title="Effect UI"}
Some parts of compound components, such as `tabs.list(…)` and `MenuItem`, don't read `theme.components`
for default props yet. Components that are view functions of their own do, under their own names
(`InputWrapper`, `CardSection`, `TimelineItem`, `ProgressSection`…). Until then, set the part's
options where you call it.
:::

## useProps hook

You can use the `useProps` function to add default props support to any custom view function.
`useProps` accepts three arguments:

- component name (string): connects the component with the theme
- `defaultProps`: default props on the component level, used when default props aren't defined in the theme
- `props`: the options passed to the component

The theme comes from the component's `theme` option (`ThemeProps`), which `withTheme` binds, as
`createMantine` does for every Mantine component:

::Demo{id="use-props-hook"}

## withProps function

All Mantine components have a `withProps` static function that adds default props to the component.

:::Note{tone="port" title="Effect UI"}
There is no `withProps`: components are functions, so write a function that passes its defaults first and
the caller's options after them:

```ts
import type { Html } from "@effect/ui/html"
import { Button, type ButtonOptions, TextInput, type TextInputOptions } from "mantine-effect"

const LinkButton = <Msg>(h: Html.H<Msg>, options: ButtonOptions<Msg> = {}) =>
  Button(h, { component: "a", variant: "subtle", ...options })

const PhoneInput = <Msg>(h: Html.H<Msg>, options: TextInputOptions<Msg> = {}) =>
  TextInput(h, { label: "Your phone number", placeholder: "Your phone number", ...options })

const view = (h) => [
  // You can pass additional options to the new function
  LinkButton(h, { attributes: { root: { href: "https://mantine.dev", target: "_blank", rel: "noreferrer" } } })
    .children("Mantine website"),

  // The caller's options override the defaults
  PhoneInput(h, { placeholder: "Personal phone" })
]
```
:::
