---
title: Scroller
description: Horizontal scroll container with navigation controls
group: Miscellaneous
props: Scroller
styles: Scroller
upstream: core/scroller
source: components/Scroller.ts
---

## Usage

`Scroller` is a horizontal scroll container that displays navigation controls (chevron buttons)
when content overflows its container. It supports native scrolling via trackpad, shift + mouse wheel,
or touch gestures.

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
The content is the `children` option: `Scroller` measures whether it can scroll toward either end in a small
child component and places your content in its slot, so the content's handlers still send your messages. Two
scrollers under one parent need a `key`. `ref` isn't ported.
:::

## Mouse drag scrolling

Set `draggable` option to enable scrolling by clicking and dragging with the mouse:

::Demo{id="draggable"}

## Scroll amount

Use the `scrollAmount` option to control how many pixels the container scrolls when clicking
the navigation buttons. The default value is `200`.

::Demo{id="scroll-amount"}

## Control size

Use the `controlSize` option to change the size of the navigation buttons. It accepts any valid
Mantine size value (`xs`, `sm`, `md`, `lg`, `xl`) or a number (converted to pixels).

::Demo{id="control-size"}

## Custom icons

Use `startControlIcon` and `endControlIcon` options to replace default chevron icons
with custom icons:

::Demo{id="custom-icons"}

## Usage with Tabs

Use `Scroller` inside the [Tabs](/core/tabs) list to make the tabs list scrollable when there are too many tabs to fit in the available space:

::Demo{id="scroller"}
