---
title: Marquee
description: Create continuous scrolling animation for content
group: Miscellaneous
props: Marquee
styles: Marquee
upstream: core/marquee
source: components/Marquee.ts
---

## Usage

`Marquee` component creates a continuous scrolling animation for its children.
It is commonly used for displaying logos, testimonials, or any repeating content.

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
`Marquee` repeats its children as data, so place markup in it, not stateful child components (they would
mount once per copy at one path). mantine.dev's demos scroll `MantineLogo` from `@mantinex/mantine-logo`,
a docs package that isn't part of Mantine; these demos draw a stand-in `Logo` view function.
:::

## Pause on hover

Set `pauseOnHover` option to pause the animation when the user hovers over the component:

::Demo{id="pause-on-hover"}

## Vertical orientation

Set `orientation: "vertical"` to scroll content vertically. Note that you need to set
a fixed height on the container for vertical scrolling:

::Demo{id="vertical"}

## Multiple rows

You can combine multiple `Marquee` components with different directions to create
more complex layouts:

::Demo{id="multiple-rows"}

## Fade edges

By default, `Marquee` displays gradient fade on edges to create a smooth transition effect.
You can customize the fade using the following options:

- `fadeEdges` – enables/disables fade gradient (default: `true`)
- `fadeEdgeColor` – color of the fade gradient (default: `var(--mantine-color-body)`)
- `fadeEdgeSize` – size of the fade area (default: `5%`)

::Demo{id="fade-edges"}

## Customization

Use the following options to customize the marquee behavior:

- `reverse` – reverses animation direction
- `repeat` – number of times children are repeated (default: 4)
- `duration` – animation duration in ms (default: 100000)
- `gap` – gap between repeated children, key of `theme.spacing` or any valid CSS value

::Demo{id="configurator"}
