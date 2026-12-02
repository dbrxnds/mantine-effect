---
title: RTL (right-to-left)
description: Right-to-left direction support
group: Styles
upstream: styles/rtl
---

All components support right-to-left direction out of the box: Mantine's CSS has RTL rules on
`[dir="rtl"]`, and components whose behavior depends on the direction (keyboard navigation, dragging,
scrolling: Slider, Rating, Tabs, ScrollArea, Splitter, AppShell…) follow it.

## DirectionProvider

Mantine's `DirectionProvider` sets the direction of all components inside it.

:::Note{tone="port" title="Effect UI"}
The port uses `DirectionProvider` from `@effect/ui-kit`. It is a headless component that shares
`{ direction }` with the components inside its `view` closure. It keeps no state: the direction is its
`direction` prop, `ltr` by default, so your Model owns it. It doesn't read or write the `dir`
attribute either (Mantine's `detectDirection`), so set that yourself (see below). A component with no
provider above it follows the CSS direction of its element, and some components also take a `dir` option.

```ts
import { DirectionProvider } from "@effect/ui-kit"

DirectionProvider(h, {
  props: { direction: "rtl" },
  view: () => App(h, {})
})
```
:::

## dir attribute

Set the `dir` attribute on the root element of your application, usually the `html` element,
so the browser lays text out the same way and Mantine's RTL styles apply:

```html
<!doctype html>
<!-- Set direction attribute on html element -->
<html dir="rtl">
  <head></head>
  <body></body>
</html>
```

With Effect UI, a component's `head` can set it, which also works in server-rendered HTML:
`head: ({ model }) => [HtmlHead.dir(model.dir)]`.

## useDirection hook

Mantine's `useDirection` returns the current direction and functions to set or toggle it.

:::Note{tone="port" title="Effect UI"}
There is no hook. Keep the direction in your Model, pass it to `DirectionProvider` and `HtmlHead.dir`, and
change it with a message. A component below the provider reads it with
`reads: { direction: DirectionProvider }` (`h.reads.direction.direction`).
:::

You can use it to create a direction control in your application. The demo sets the direction of the whole page
while it is shown; try the slider's keyboard navigation in both directions:

::Demo{id="direction-control"}

## rtl mixin

With [postcss-preset-mantine](https://mantine.dev/styles/postcss-preset/), Mantine's docs use the `rtl` mixin in `.css` files.
Without PostCSS, write what it compiles to, a selector on the `dir` attribute:

::Demo{id="rtl-mixin"}
