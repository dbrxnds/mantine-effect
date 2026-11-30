---
title: Timeline
description: Display list of events in chronological order
group: Data display
props: Timeline, TimelineItem
styles: Timeline
upstream: core/timeline
source: components/Timeline.ts
---

## Usage

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
Mantine's `Timeline` clones its `Timeline.Item` children to tell each one its index, whether it's active and
the alignment. Here the items are data: `Timeline(h, { items: [{ title, bullet, children, … }] })`, each item
taking `Timeline.Item`'s options. `TimelineItem(h, options)` renders one item on its own, with `active`,
`lineActive` and `align` given explicitly.
:::

## Line and bullet props

Control the timeline appearance with the following options:

- `active` – index of the current active element; all elements before this index will be highlighted with `color`
- `color` – color from theme that should be used to highlight active items, defaults to `theme.primaryColor`
- `lineWidth` – controls line width and bullet border
- `bulletSize` – bullet width, height and border-radius
- `align` – defines the line and bullets position relative to content, also sets text-align

::Demo{id="configurator"}

## Opposite content

Use the `opposite` option on an item to render content on the opposite side of the timeline.
When any item has the `opposite` option, the timeline switches to a centered layout with
content on both sides of the line.

::Demo{id="opposite"}

## Alternate items

Set the `alternate` option on individual items to switch
the position of content and opposite:

::Demo{id="alternate"}

## Bullet as React node

The `bullet` option takes any content: an icon, an `Avatar`, a `ThemeIcon`…

::Demo{id="bullet"}

## Wrap Timeline.Item

`Timeline` relies on the order of its items. Wrapping an item in another element is not supported:
the items are data in the `items` option, and what an item shows goes in its `children`:

```ts
import { Timeline } from "mantine-effect"

// A view function for an item's content works as expected
const WillWork = (h) => h.div.children("This will work as expected!")

const view = (h) =>
  Timeline(h, {
    active: 1,
    items: [
      { title: "Regular item", children: "First item" },
      { title: "Works as expected", children: WillWork(h) },
      { title: "Regular item", children: "Third item" }
    ]
  })
```
