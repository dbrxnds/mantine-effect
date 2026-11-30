---
title: OverflowList
description: Hide items that do not fit in a container and display them as a single collapsed item
group: Data display
props: OverflowList
styles: OverflowList
upstream: core/overflow-list
source: components/OverflowList.ts
---

## Usage

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
`OverflowList` measures its rendered items in a small child component, so two lists under one parent need a
`key`. `renderItem` and `renderOverflow` run in your view, so their handlers send your messages. Items need no
React `key`; give `getItemKey` when items can repeat or reorder.
:::

## Data type

`OverflowList` `data` option supports an array of any type. By default, `OverflowList` infers
data type from the data array automatically. To specify data type explicitly, pass
generic type argument to the function:

```ts
import { OverflowList } from "mantine-effect"

const view = <Msg>(h: Html.H<Msg>) =>
  OverflowList<Msg, { value: string; label: string }>(h, {
    data: [{ value: "1", label: "Item 1" }],
    renderItem: (item) => h.div.children(item.label),
    renderOverflow: (items) => h.div.children(`+${items.length} more`)
  })
```

## Max rows

Use `maxRows` to limit visible rows count. By default, 1 row is visible.

::Demo{id="max-rows"}

## Max visible items

Use `maxVisibleItems` to limit visible items count. By default, there is no limit.

::Demo{id="max-visible-items"}

## Collapse from

By default, items are collapsed from the end. Set `collapseFrom: "start"` to collapse
items from the beginning, for example to keep the last items of breadcrumbs visible.

::Demo{id="collapse-from"}

## Example: overflow with hover card

You can use any components in the `renderOverflow` function. Example
of displaying collapsed items inside [HoverCard](/core/hover-card):

::Demo{id="hover-card"}
