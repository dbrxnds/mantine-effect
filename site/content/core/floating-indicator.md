---
title: FloatingIndicator
description: Display a floating indicator over a group of elements
group: Overlays
props: FloatingIndicator
styles: FloatingIndicator
upstream: core/floating-indicator
source: components/FloatingIndicator.ts
---

## Usage

`FloatingIndicator` is designed to highlight the active element in a group.
It can be used to create custom segmented controls, tabs and other similar components.

`FloatingIndicator` renders an element over the `target` element. To calculate the position, it is
required to mark a `parent` element. **The parent element must have `position: relative` CSS property** –
this is essential for correct positioning. The component renders nothing if either
`target` or `parent` is not provided.

By default, `FloatingIndicator` does not have any visible styles. You can use the `className` option
or [Styles API](/styles/styles-api) to apply styles. Note that the indicator's `transform`, `width`,
and `height` styles are set directly via JavaScript to enable smooth position transitions – these
cannot be overridden via the Styles API.

:::Note{tone="port" title="Effect UI"}
There are no refs. `target` is a CSS selector, matched inside the parent (`null` hides the indicator),
and the parent and the indicator come from the `view` option: wrap the parent element with
`indicator.parent(…)` and place `indicator.indicator` among its children. The indicator must be a
child of the parent. The measured position is kept by the component itself, so the demos' Models
only hold the active value.
:::

::Demo{id="segmented"}

## Multiple rows

`FloatingIndicator` can be used to highlight the active element in a group with multiple rows:

::Demo{id="direction"}

## Example: Tabs

::Demo{id="tabs"}
