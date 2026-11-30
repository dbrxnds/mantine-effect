---
title: CloseButton
description: Button with close icon
group: Buttons
props: CloseButton
styles: CloseButton
upstream: core/close-button
source: components/CloseButton.ts
---

## Usage

`CloseButton` renders a button with an `X` icon inside. It is used in other Mantine components like [Drawer](/core/drawer) or [Modal](/core/modal).

::Demo{id="usage"}

## Change icon

You can change the icon by passing any view to the `icon` option.
It is useful when `CloseButton` is used as a part of other components,
for example, in [Drawer](/core/drawer) or [Modal](/core/modal).
Note that if you use the `icon` option, the `iconSize` option is ignored –
you will have to set the icon size manually.

::Demo{id="icon"}

## Accessibility

To make the `CloseButton` accessible for screen readers, you need to either set `aria-label` or
use the [VisuallyHidden](/core/visually-hidden) component:

```ts
import { CloseButton, VisuallyHidden } from "mantine-effect"

const view = (h) => [
  CloseButton(h, { "aria-label": "Close modal" }),
  CloseButton(h).children(VisuallyHidden(h).children("Close modal"))
]
```
