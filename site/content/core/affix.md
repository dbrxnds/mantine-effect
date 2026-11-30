---
title: Affix
description: Renders children inside portal at fixed position
group: Overlays
props: Affix
styles: Affix
upstream: core/affix
source: components/Affix.ts
---

## Usage

`Affix` renders a div element with a fixed position.
Use it to display elements fixed at any position on the screen, for example, scroll to top button:

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
Mantine renders `Affix` inside a [Portal](/core/portal). Effect UI has no portals: the root renders where `Affix`
is called, as Mantine's `withinPortal: false` does, and `position: fixed` places it against the viewport either way,
so `withinPortal` and `portalProps` aren't options. An ancestor with a `transform`, `filter` or `contain` creates a
containing block for fixed elements, so write `Affix` outside such an ancestor.

There is no `useWindowScroll` hook either: the demo keeps the window's scroll position in its Model with a
Subscription, and scrolls back with a Command.
:::
