---
title: RingProgress
description: Give user feedback for status of the task with circle diagram
group: Feedback
props: RingProgress
styles: RingProgress
upstream: core/ring-progress
source: components/RingProgress.ts
---

## Usage

The `sections` option accepts an array of objects with the following properties:

- `value` – number between 0 and 100 representing the percentage of the ring to fill
- `color` – segment color from theme.colors or any CSS color value
- `tooltip` (optional) – content to display when hovering over the section
- `attrs` (optional) – any other attributes of the section's SVG `circle` element (`style`, `data-*`, `aria-*`…)

**Note:** Section values should sum to 100% or less for expected behavior. Values exceeding 100% total will cause sections to overlap.

:::Note{tone="port" title="Effect UI"}
Mantine spreads a section's other properties on its `circle` element. Here they go in the section's
`attrs`, a record of attribute values. It takes attributes only, not event handlers: see
[Section events](#section-events).
:::

::Demo{id="usage"}

## Size, thickness & rounded caps

Use the `size`, `thickness` & `roundCaps` options to configure the RingProgress size and thickness values:

::Demo{id="configurator"}

## Sections tooltips

Add a `tooltip` property to a section to display a floating [Tooltip](/core/tooltip/) when the user hovers over it:

::Demo{id="tooltip"}

## Section gaps

Use the `sectionGap` option to add visual separation between sections. The gap is specified in degrees:

::Demo{id="section-gap"}

## Start angle

Use the `startAngle` option to control where the progress starts. The angle is specified in degrees,
where `0` = right, `90` = bottom, `180` = left, and `270` = top (default):

::Demo{id="start-angle"}

## Background color

Use the `rootColor` option to customize the color of the unfilled portion of the ring (the background):

::Demo{id="root-color"}

## Section events

Each section can receive any valid SVG `circle` element props, including event handlers like `onClick`, `onMouseEnter`, and `onMouseLeave`.

:::Note{tone="port" title="Effect UI"}
The port has no section events yet: a section's `attrs` sets attributes on its `circle`, but there is
no option that maps a section's `click`, `mouseenter` or `mouseleave` to a message. Mantine's demo, which
shows the index of the hovered section, can't be written with the port's API, so it is left out. For events on
the whole ring, listen on an element around it: `h.div.on("mouseleave", Msg.LeftRing()).children(RingProgress(h, { sections }))`.
:::

## Customize label

You can add any content as a label, for example a [Text](/core/text/) component with custom styling
or an [ActionIcon](/core/action-icon/):

::Demo{id="label"}

## Filled segment transition

By default, transitions are disabled. To enable them, set the `transitionDuration` option
to a number of milliseconds:

::Demo{id="transitions"}
