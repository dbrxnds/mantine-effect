---
title: Burger
description: Open/close navigation button
group: Navigation
props: Burger
styles: Burger
upstream: core/burger
source: components/Burger.ts
---

## Usage

The `Burger` component renders an open/close menu button.
Set the `opened` and `onPress` options to control the component state.
If the `opened` option is set, a cross will be rendered, otherwise a burger icon.

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
Mantine's `onClick` is `onPress`, the message a press sends. `opened` is a value of your component's Model, which your `update` toggles when it gets that message.
:::

## Change line size

::Demo{id="line-width"}

::GetElementRef{component="Burger" refType="button"}

## Accessibility

To make the `Burger` accessible for screen readers, you need to either set `aria-label` or
use the [VisuallyHidden](/core/visually-hidden) component:

```ts
import { Burger, VisuallyHidden } from "mantine-effect"

const view = (h) => [
  Burger(h, { "aria-label": "Toggle navigation" }),
  Burger(h).children(VisuallyHidden(h).children("Toggle navigation"))
]
```
