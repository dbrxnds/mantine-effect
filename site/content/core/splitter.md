---
title: Splitter
description: Resizable split pane layout
group: Layout
props: Splitter, SplitterPane, SplitterHandle
styles: Splitter
upstream: core/splitter
source: components/Splitter.ts
---

## Usage

`Splitter` component provides resizable split pane layout. It is built on top of the
[use-splitter](https://mantine.dev/hooks/use-splitter/) hook.

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
`Splitter.Pane` children are the `panes` option, one object per pane with its options and its content as `children`. The sizes belong to your component's Model: pass `sizes` and map `onSizeChange` to a message, as every demo on this page does. Mantine's uncontrolled mode isn't ported: without `sizes`, the panes keep their `defaultSize`. Two Splitters under one parent need a `key`.
:::

## CSS units

A pane's `defaultSize`, `min` and `max` options accept CSS units in addition to plain numbers:

- A plain `number` or a `%` string (`"30%"`) is a **flexible** size – the pane shares the leftover
  space with other flexible panes.
- A `px` or `rem` string (`"240px"`, `"15rem"`) is a **fixed** size – the pane keeps its pixel size
  when the container is resized and only changes when its own handle is dragged.

`sizes` and `onSizeChange` use the unit the pane was declared with: a `"240px"` pane stays `"240px"`,
a flexible pane reports a percentage. When the container is smaller than the sum of the fixed panes,
fixed panes shrink proportionally.

::Demo{id="css-units"}

## Vertical orientation

Set `orientation: "vertical"` to split panes vertically:

::Demo{id="vertical"}

## Collapsible panes

Set the `collapsible` option on a pane to allow the pane to be collapsed
by dragging past its minimum size. To collapse or expand a pane from your own controls, change `sizes`:

::Demo{id="collapsible"}

:::Note{tone="port" title="Effect UI"}
Mantine's `splitterRef` imperative API (`collapse`, `expand`, `toggleCollapse`…) isn't ported, as there are no refs: the Model owns the sizes, so the demo's button sets the collapsed pane's size to `0` and keeps the sizes to restore. `onCollapseChange` reports a pane collapsed or expanded by a drag or a key.
:::

## Controlled

To control panel sizes, use the `sizes` and `onSizeChange` options:

::Demo{id="controlled"}

## Multiple panes

`Splitter` supports any number of panes. Handles are automatically rendered between panes:

::Demo{id="multiple"}

## Nested splitters

You can nest `Splitter` components to create complex layouts:

::Demo{id="nested"}

## Redistribute

When using multiple panes, set the `redistribute` option to control how space is borrowed from
non-adjacent panels when the immediate neighbor is at its min/max:

::Demo{id="redistribute"}

## Line size

Use the `lineSize` option to control the thickness of the separator line between panes:

::Demo{id="line-size"}

## Without handle

Set `withHandle: false` to hide the thumb with grip icon. The separator line
between panes is still visible and draggable:

::Demo{id="with-handle"}

## Per-handle props

Use `getHandleProps(index)` to customize individual separators, identified by their zero-based `data-index` attribute.
Set `disabled` to prevent dragging, keyboard resizing and double-click reset.
Set `withHandle` to override thumb visibility for that separator:

::Demo{id="handle-props"}

:::Note{tone="port" title="Effect UI"}
DOM attributes such as Mantine's `aria-label` go in the handle's `attributes`.
:::

## Imperative API

Mantine's `splitterRef` gives the imperative splitter API (`setSizes`, `collapse`, `expand`, `reset`…).

:::Note{tone="port" title="Effect UI"}
`splitterRef` isn't ported, as there are no refs. Each call of Mantine's API is a change of `sizes` in your `update`: collapsing the first pane sets its size to `0` and gives its space to its neighbor, and resetting sets each pane's `defaultSize` again.
:::

```ts
// update
ClickedCollapseFirstPane: ($) => {
  const [first = 0, second = 0] = $.model.sizes
  return $.evolve({ sizes: [0, first + second] })
}
```

## Wrap Splitter.Pane

`Splitter` reads its panes from the `panes` list, in order. A pane is data, not a component, so there's nothing to wrap: put custom content in a pane's `children` instead.

```ts
import { Splitter } from "mantine-effect"

// A view function for the pane's content
const PaneContent = (h) => h.div.children("This will work as expected!")

Splitter(h, {
  sizes: model.sizes,
  onSizeChange: (sizes) => Msg.ResizedPanes({ sizes }),
  h: 200,
  panes: [
    { defaultSize: 50, min: 20, children: "First pane" },
    { defaultSize: 50, min: 20, children: PaneContent(h) }
  ]
})
```

## use-splitter hook

`Splitter` component is built on top of the [use-splitter](https://mantine.dev/hooks/use-splitter/) hook.
If you need more control over the layout and styling, you can use the hook directly.

:::Note{tone="port" title="Effect UI"}
There are no hooks. `useSplitter`'s state is `SplitterState`, the headless component `Splitter` draws with; its resize math is exported with it.
:::
