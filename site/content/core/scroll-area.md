---
title: ScrollArea
description: Area with custom scrollbars
group: Miscellaneous
props: ScrollArea, ScrollAreaAutosize
styles: ScrollArea
upstream: core/scroll-area
source: components/ScrollArea.ts
---

## Usage

The `ScrollArea` component supports the following options:

- `type` defines scrollbars behavior:
  - `hover` – scrollbars are visible on hover
  - `scroll` – scrollbars are visible on scroll
  - `auto` – similar to `overflow: auto` – scrollbars are always visible when the content is overflowing
  - `always` – same as `auto`, but scrollbars are always visible regardless of whether the content is overflowing
  - `never` – scrollbars are always hidden
- `offsetScrollbars` – adds padding to offset scrollbars with the following options:
  - `true` – adds padding to offset both scrollbars
  - `x` – adds padding to offset horizontal scrollbar only
  - `y` – adds padding to offset vertical scrollbar only
  - `present` – adds padding only when scrollbars are visible
- `scrollbarSize` – scrollbar size, controls scrollbar and thumb width/height
- `scrollHideDelay` – delay in ms to hide scrollbars, applicable only when type is `hover` or `scroll`
- `overscrollBehavior` – controls [overscroll-behavior](https://developer.mozilla.org/en-US/docs/Web/CSS/overscroll-behavior) of the viewport

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
The content is the `children` option: `ScrollArea` measures its viewport, content and scrollbars in a small
child component and places your content in its slot, so the content's handlers still send your messages. Two
scroll areas under one parent need a `key`.
:::

## Offset size

By default, `offsetScrollbars` reserves a gap equal to `scrollbarSize`. To change the gap without changing the scrollbar size, set the `--scrollarea-offset-size` CSS variable with the `style` or `vars` option. The gap stays on the scrollbar side, including in RTL and with `verticalScrollbarPosition`:

::Demo{id="offset-size"}

## Horizontal scrollbars

::Demo{id="horizontal"}

## Disable horizontal scrollbars

To disable horizontal scrollbars, set the `scrollbars: "y"` option:

::Demo{id="scrollbars"}

## Vertical scrollbar position

By default, the vertical scrollbar follows the inline-end edge: it is rendered on the right side
in LTR and on the left side in RTL. Set the `verticalScrollbarPosition` option to `left` or `right`
to pin the vertical scrollbar to a physical side regardless of direction.

This is useful for RTL applications where users expect the vertical scrollbar to stay on the right,
matching the behavior of most desktop software (Windows, Office, Gmail, etc.). The option also
realigns the offset padding, the corner and the horizontal scrollbar gap, so it works correctly
with `offsetScrollbars` and `scrollbars: "xy"`. When the option is omitted, the default
direction-based behavior is preserved.

::Demo{id="vertical-scrollbar-position"}

:::Note{tone="port" title="Effect UI"}
The thumb's math reads the `dir` option, where Mantine reads its `DirectionProvider` context. Set `dir: "rtl"`
on a scroll area inside right-to-left content.
:::

## Subscribe to scroll position changes

Set the `onScrollPositionChange` option to a function that maps the scroll position to your message.
It is called each time the user scrolls with x and y coordinates:

::Demo{id="scroll-position"}

## Scroll boundary callbacks

`ScrollArea` component supports messages that are sent when scrolling reaches boundaries:
`onTopReached`, `onBottomReached`, `onLeftReached` and `onRightReached`.

::Demo{id="boundaries"}

## Scroll to position

To programmatically scroll to any position,
get the viewport element ref with the `viewportRef` prop and call the `scrollTo` method:

:::Note{tone="port" title="Effect UI"}
`viewportRef` isn't ported: there are no React refs. Give the viewport an `id` with `viewportProps`, and scroll it
from a Command, as the demo does. To scroll an element of your content into view, attach an `Html.ref` to it and
run `HtmlCommand.ScrollIntoView` (see [Scroll element into view](#scroll-element-into-view)).
:::

::Demo{id="scroll-to"}

## Start scroll position

Use the `startScrollPosition` option to set the initial scroll position when the component mounts.
Unlike scrolling the viewport after it mounts, this approach avoids the flash of content at position (0, 0):

::Demo{id="start-scroll-position"}

## Styles API

::Demo{id="styles-api"}

## Scroll element into view

::Demo{id="scroll-into-view"}

## ScrollArea.Autosize

`ScrollAreaAutosize` (Mantine's `ScrollArea.Autosize`) component allows to create scrollable containers when given max-height is reached.
It also supports a callback for detecting when vertical overflow occurs:

- `onOverflowChange` – maps whether content exceeds max-height, making the container scrollable or not, to your message

::Demo{id="max-height"}

## ScrollArea.Autosize with Popover

::Demo{id="autosize-popover"}
