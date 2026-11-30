---
title: Portal
description: Renders component outside of parent element tree
group: Miscellaneous
upstream: core/portal
---

## Usage

Mantine's `Portal` is a wrapper for React's [createPortal](https://react.dev/reference/react-dom/createPortal):
it renders its children at the end of `document.body` or in a given element, so parent styles,
usually `position`, `overflow` and `z-index`, don't interfere with them. Mantine's [Modal](/core/modal/),
[Drawer](/core/drawer/), [Popover](/core/popover/) and other overlays are wrapped in `Portal` by default.

:::Note{tone="port" title="Effect UI"}
This port has no `Portal`, and doesn't need one. Effect UI renders a component's nodes where its view writes
them, and the port solves what Mantine uses portals for in two ways:

- **Popups use the browser's top layer.** [Modal](/core/modal/), [Drawer](/core/drawer/), [Popover](/core/popover/),
  [Menu](/core/menu/), [Tooltip](/core/tooltip/), [HoverCard](/core/hover-card/), the combobox dropdowns and the
  other overlays are built on `@effect/ui-kit`, which shows them as `popover` elements in the top layer. The top layer
  sits above the whole page, whatever the ancestors' `z-index`, `overflow` or `transform`, so a popup written deep in
  a clipped container is never cut off or covered.
- **Fixed elements render in place.** Components Mantine portals only to escape their parents, such as
  [Affix](/core/affix/), render where they're written; `position: fixed` places them against the viewport.

So `withinPortal`, `portalProps` and `OptionalPortal` don't exist: write the component where it belongs and it
shows above everything.
:::

The popover in this demo is written inside a box with `position: relative`, `z-index: 1` and `overflow: hidden`.
Its dropdown still shows outside the box, above the rest of the page:

::Demo{id="usage"}

## Reuse target node

Mantine's `Portal` reuses one target node for all instances unless `reuseTargetNode` is `false`.

:::Note{tone="port" title="Effect UI"}
There are no target nodes: each popup is its own top-layer element, and the browser stacks them in the order
they open.
:::

## Specify target DOM node

Mantine's `target` option renders the portal into a given element or a selector's element.

:::Note{tone="port" title="Effect UI"}
To show content in another part of the page, render it there: keep what it shows in the Model of a component
that owns both places, and write it in that component's view. A popup needs no target, since the top layer is
above every element.
:::

## Server side rendering

React's `createPortal` doesn't run on the server, so Mantine renders a portal's children only after the
application mounts.

:::Note{tone="port" title="Effect UI"}
Popups and fixed elements are part of the server HTML like any other element: the kit renders them where they're
written, and an open popup enters the top layer once the page hydrates.
:::

## OptionalPortal component

Mantine's `OptionalPortal` renders its children in a `Portal` only when `withinPortal` is set.

:::Note{tone="port" title="Effect UI"}
There's no `OptionalPortal`: everything renders in place, as `withinPortal: false` does in Mantine.
:::
