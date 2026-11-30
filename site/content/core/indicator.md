---
title: Indicator
description: Display element at the corner of another element
group: Data display
props: Indicator
styles: Indicator
upstream: core/indicator
source: components/Indicator.ts
---

## Usage

::Demo{id="configurator"}

## Inline

When the target element has a fixed width, set the `inline` option to add `display: inline-block;` styles to
the Indicator container. Alternatively, you can set width and height with the `style` option if you still want the root
element to keep `display: block`.

::Demo{id="inline"}

## Offset

Set `offset` to change the indicator position. It is useful when the Indicator component is
used with children that have border-radius. You can provide a number for uniform offset or an
object with `x` and `y` properties for separate horizontal and vertical offsets:

::Demo{id="offset"}

:::Note{tone="port" title="Effect UI"}
The port's `offset` takes one value for both axes (a number of px or any CSS length). Mantine 9's
`{ x, y }` object, with separate horizontal and vertical offsets, isn't supported yet.
:::

## Processing animation

::Demo{id="processing"}

## Disabled

Set `disabled` to hide the indicator:

::Demo{id="disabled"}

## Max value

Set `maxValue` option to display `{maxValue}+` when the label exceeds the maximum value. This is useful for
notification counters that should not show exact large numbers:

::Demo{id="max-value"}

## Show zero

By default, the indicator is displayed when the label is `0`. Set `showZero: false` to hide the indicator
when the label is `0`:

::Demo{id="show-zero"}

## Auto contrast

Set `autoContrast` option to automatically adjust text color based on the background color to ensure
readable contrast:

::Demo{id="auto-contrast"}
