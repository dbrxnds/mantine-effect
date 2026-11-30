---
title: Table
description: Render table with theme styles
group: Typography
props: Table, TablePart, TableScrollContainer
styles: Table
upstream: core/table
source: components/Table.ts
---

## Usage

Table data for all examples:

```ts
const elements = [
  { position: 6, mass: 12.011, symbol: "C", name: "Carbon" },
  { position: 7, mass: 14.007, symbol: "N", name: "Nitrogen" },
  { position: 39, mass: 88.906, symbol: "Y", name: "Yttrium" },
  { position: 56, mass: 137.33, symbol: "Ba", name: "Barium" },
  { position: 58, mass: 140.12, symbol: "Ce", name: "Cerium" }
]
```

:::Note{tone="port" title="Effect UI"}
Mantine's `Table.Thead`, `Table.Tbody`, `Table.Tfoot`, `Table.Tr`, `Table.Th`, `Table.Td`,
`Table.Caption` and `Table.ScrollContainer` are the view functions `TableThead`, `TableTbody`,
`TableTfoot`, `TableTr`, `TableTh`, `TableTd`, `TableCaption` and `TableScrollContainer`. Mantine's
parts read the table's settings (`striped`, `highlightOnHover`, `withColumnBorders`, `withRowBorders`,
`captionSide`, `stickyHeader`) and its Styles API through React context; here a part takes the table's
options as its `table` option. A part without it renders as in a table with Mantine's defaults.
:::

::Demo{id="usage"}

## data option

You can use the `data` option to automatically generate table rows from an array of content.
The `data` option accepts an object with the following properties:

- `head` – an array of content to render `TableTh` in `TableThead`
- `foot` – an array of content to render `TableTh` in `TableTfoot`
- `body` - an array of arrays of content to render `TableTd` in `TableTbody`
- `caption` – content to render `TableCaption`

::Demo{id="data"}

## Sticky header

Set `stickyHeader` to make the table header sticky. To customize the top position of the header, use the `stickyHeaderOffset` option:
it is useful when you have a fixed header in your application. For example, the Mantine documentation website has a fixed
header with 60px height:

::Demo{id="sticky-header"}

## Spacing

To control spacing, use the `horizontalSpacing` and `verticalSpacing` options. Both options support spacing from `theme.spacing` and any valid CSS value to set cell padding:

::Demo{id="spacing-configurator"}

## Caption and tfoot

Table supports tfoot and caption elements. Set the `captionSide` option (top or bottom) to change the caption position.

::Demo{id="captions"}

## Striped and rows hover

::Demo{id="configurator"}

## Scroll container

To prevent viewport overflow, wrap `Table` with `TableScrollContainer`.
The component accepts a `minWidth` option which sets the minimum width below which the table will be scrollable.

:::Note{tone="port" title="Effect UI"}
`TableScrollContainer` takes the table as its `children` option, since the `ScrollArea` it draws is a
component.
:::

::Demo{id="scroll-container"}

By default, `TableScrollContainer` uses [ScrollArea](/core/scroll-area), you can change it
to native scrollbars by setting `type: "native"`:

::Demo{id="scroll-container-native"}

You can also set the `maxHeight` option on `TableScrollContainer` to limit the table height:

::Demo{id="scroll-container-max-height"}

## Vertical variant

Set `variant: "vertical"` to render the table with a vertical layout:

::Demo{id="vertical"}

## Tabular numbers

Set the `tabularNums` option to render numbers in tabular style. It sets
`font-variant-numeric: tabular-nums` which makes numbers have equal width.
This is useful when you have columns with numbers and you want them to be aligned:

::Demo{id="tabular-nums"}

## Example: Table virtualization

This example demonstrates how to use `TableScrollContainer` with a virtualizer
to efficiently render large datasets. Only the visible rows are rendered in the DOM,
which significantly improves performance for tables with thousands of rows.

:::Note{tone="port" title="Effect UI"}
Mantine's example uses `@tanstack/react-virtual` with the scroll area's `viewportRef`. There are no
refs here: the demo uses `@effect/ui-kit`'s `VirtualList`, whose `table`, `list` and `item` parts go
on `Table`, `TableTbody` and each `TableTr`. With `scrollContainer: "nearest"` it follows the scroll
container's viewport, and it adds the spacer rows to the `tbody` itself.
:::

::Demo{id="virtualized"}

## Example: Table with row selection

::Demo{id="row-selection"}
