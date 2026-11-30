---
title: ActionBar
description: A fixed-position bottom bar for bulk selection actions
group: Overlays
props: ActionBar, ActionBarDivider, ActionBarCloseButton
styles: ActionBar
upstream: core/action-bar
source: components/ActionBar.ts
---

## Usage

`ActionBar` is a fixed-position bottom bar that appears when items are selected,
providing contextual bulk actions. It is built using [Affix](/core/affix), [Transition](/core/transition)
and [Paper](/core/paper) components.

`ActionBar` content can be any view, returned by its `children` function. Use `ActionBarDivider` to
add a vertical divider and `ActionBarCloseButton` to add a close button that
sends `onClose`.

`ActionBar` root has `role="group"`. Set `aria-label` to describe what the actions apply to.

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
The Model owns `opened`, and `onClose` is the message the close button (and Escape, with
`closeOnEscape`) sends. Mantine's divider and close button read the bar from React context: here
`children` hands out the `actionBar`, and the parts take it. The bar renders where it's written
(Mantine portals it to `document.body`); `position: fixed` places it against the viewport either way.
Mantine's demo also sets `shadow="md"`: the port's `ActionBar` has no `shadow` or `radius` option yet. The row
checkboxes get their `aria-label` through `attributes: { input: … }`, since `Checkbox` has no `aria-label` option.
:::

## With ActionIcon buttons

::Demo{id="with-actions"}

## Placement

By default, `ActionBar` is centered at the bottom of the screen. You can change
the position with the `position` option. When using non-centered positions, set
`styles: { root: { marginInline: 0 } }` to remove the auto centering.

::Demo{id="placement"}

## Close on Escape

By default, `ActionBar` does not close when `Escape` key is pressed. Set `closeOnEscape`
to enable this behavior:

::Demo{id="close-on-escape"}

## Transitions

`ActionBar` is animated with the [Transition](/core/transition) component,
`{ transition: "pop", duration: 200 }` by default. Use `transitionProps` to change
the transition, its duration and timing function:

```ts
import { ActionBar, Button } from "mantine-effect"

const view = (h) =>
  ActionBar(h, {
    opened: true,
    transitionProps: { transition: "slide-up", duration: 300 },
    children: () => Button(h).children("Delete")
  })
```

## keepMounted

By default, the action bar is removed from the DOM when it is closed. Set `keepMounted`
to keep it mounted, for example to preserve form state inside the bar. The hidden bar is wrapped
in React `Activity`. To hide it with `display: none` instead, set `transitionProps: { keepMountedMode: "display-none" }`:

```ts
import { ActionBar, Button } from "mantine-effect"

const view = (h) =>
  ActionBar(h, {
    opened: false,
    keepMounted: true,
    children: () => Button(h).children("Delete")
  })
```

:::Note{tone="port" title="Effect UI"}
There is no React `Activity`: both modes hide the kept bar with `display: none`, and its content keeps
its state.
:::
