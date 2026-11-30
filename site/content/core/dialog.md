---
title: Dialog
description: Display a fixed overlay dialog at any side of the screen
group: Overlays
props: Dialog
styles: Dialog
upstream: core/dialog
source: components/Dialog.ts
---

## Usage

`Dialog` is a simplified version of the [Modal](/core/modal/) component.
It does not include most of the accessibility and usability [Modal](/core/modal/) features:

- Focus trap is not available
- Does not close on click outside
- Does not have an overlay

Use `Dialog` to attract attention with non-important information or actions.
For example, you can create an email subscription form:

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
The demo's Model owns `opened`. `onClose` is the message the close button sends, and the dialog's
content is the `children` option.
:::

## Change position

`Dialog` is rendered in [Portal](/core/portal/) and has a fixed position. Set the `position` option to control the dialog's position:

```ts
import { Dialog } from "mantine-effect"

const view = (h) =>
  h.div.children(
    Dialog(h, { key: "top-left", position: { top: 20, left: 20 }, opened: true, children: "Dialog in top left corner" }),
    Dialog(h, { key: "bottom-left", position: { bottom: 20, left: 20 }, opened: true, children: "Dialog in bottom left corner" })
  )
```

:::Note{tone="port" title="Effect UI"}
There is no portal: `Dialog` renders where it is written, as Mantine's `withinPortal: false`, and
`position: fixed` places it against the viewport all the same. Two dialogs under one parent take a
`key`.
:::

## Accessibility

`Dialog` is not accessible and most likely will not be announced by screen readers.
Make sure you do not put any important information in it. In most cases it would be better
to select [Modal](/core/modal/), [Drawer](/core/drawer/) or [Notifications](/x/notifications/).
