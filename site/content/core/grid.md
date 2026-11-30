---
title: Grid
description: Responsive 12 columns grid system
group: Layout
props: Grid, GridCol
styles: Grid
upstream: core/grid
source: components/Grid.ts
---

## Usage

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
`Grid.Col` is `GridCol`. Mantine's columns read the grid's `columns`, `grow`, `breakpoints`, `type`
and Styles API from React context; here a column takes the grid's options as its `grid` option.
Pass it whenever the grid sets one of those:

```ts
const grid = { columns: 24 }

Grid(h, grid).children(
  GridCol(h, { grid, span: 12 }).children("1"),
  GridCol(h, { grid, span: 12 }).children("2")
)
```

The demos wrap each column's label in a tinted box (`Col`), as mantine.dev's demos do.
:::

## Columns span

The `GridCol` `span` option controls the ratio of column width to the total width of the row.
By default, grid uses a 12 columns layout, so the `span` option can be any number from 1 to 12.

Examples:

- `GridCol(h, { span: 3 })` – 3 / 12 = 25% of row width
- `GridCol(h, { span: 4 })` – 4 / 12 = 33% of row width
- `GridCol(h, { span: 6 })` – 6 / 12 = 50% of row width
- `GridCol(h, { span: 12 })` – 12 / 12 = 100% of row width

The `span` option also supports object syntax to change column width based on viewport width.
It accepts `xs`, `sm`, `md`, `lg` and `xl` keys and values from 1 to 12. The syntax
is the same as in [style props](/styles/style-props).

In the following example `span: { base: 12, md: 6, lg: 3 }`:

- `base` – 12 / 12 = 100% of row width when viewport width is less than `md` breakpoint
- `md` – 6 / 12 = 50% of row width when viewport width is between `md` and `lg` breakpoints
- `lg` – 3 / 12 = 25% of row width when viewport width is greater than `lg` breakpoint

::Demo{id="responsive"}

## Gap

Set the `gap` option to control spacing between columns and rows. The option works the same
way as [style props](/styles/style-props) – you can reference `theme.spacing` values
with `xs`, `sm`, `md`, `lg` and `xl` strings and use object syntax to change gap
based on viewport width:

::Demo{id="gap"}

## Row and column gap

Use `rowGap` and `columnGap` options to set different spacing for rows and columns.
`rowGap` and `columnGap` override `gap` option if both are set:

::Demo{id="row-column-gap"}

## Grow

If the `grow` option is set, the column will grow to fill the remaining space in the row:

::Demo{id="grow-configurator"}

## Column offset

Set the `offset` option on the `GridCol` component to add gaps to the grid. The `offset` option
supports the same syntax as the `span` option: a number from 1 to 12 or an object with `xs`, `sm`, `md`, `lg` and `xl` keys and values from 1 to 12.

::Demo{id="offset"}

## Order

Set the `order` option on the `GridCol` component to change the order of columns. The `order` option
supports the same syntax as the `span` option: a number from 1 to 12 or an object with `xs`, `sm`, `md`, `lg` and `xl` keys and values from 1 to 12.

::Demo{id="order"}

## Multiple rows

Once the columns' `span` and `offset` sum exceeds the `columns` option (12 by default),
columns are moved to the next row:

::Demo{id="rows"}

## Justify and align

You can control the `justify-content` and `align-items` CSS properties with the `justify` and `align` options on the `Grid` component:

::Demo{id="flex-configurator"}

## Column alignment

Use the `align` option on individual `GridCol` components to control the `align-self` CSS property
for each column. This allows you to override the grid's `align` option for specific columns:

::Demo{id="column-align"}

## Auto sized columns

All columns in a row with `span: "auto"` grow as much as they can to fill the row.
In the following example, the second column takes up 50% of the row while the other two columns automatically resize to fill the remaining space:

::Demo{id="auto"}

## Fit column content

If you set `span: "content"`, the column's size will automatically adjust to match the width of its content:

::Demo{id="content"}

## Change columns count

By default, grid uses a 12 columns layout. You can change it by setting the `columns` option on the `Grid` component.
Note that in this case, columns span and offset will be calculated relative to this value.

In the following example, the first column takes 50% with 12 span (12/24), second and third take 25% (6/24):

::Demo{id="columns"}

## Container queries

To use [container queries](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_queries)
instead of media queries, set `type: "container"`. With container queries, all responsive values
are adjusted based on the container width, not the viewport width.

Note that, when using container queries, it is also required to set `breakpoints` option
to the exact container width values.

To see how the grid changes, resize the root element of the demo
with the resize handle located at the bottom right corner of the demo:

::Demo{id="container"}

## Browser support

Grid component uses flexbox with native `gap` for layout, which is supported in all modern browsers.

### Container queries

When using `type: "container"`, the Grid component uses [CSS container queries](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_queries).
Container queries are supported in the following browsers:

- Chrome 105+
- Safari 16+
- Firefox 110+
- Edge 105+

If you need to support older browsers, use the default `type: "media"` which uses standard media queries
instead of container queries.

Example with media queries (default):

```ts
import { Grid, GridCol } from "mantine-effect"

const view = (h) =>
  Grid(h, { gap: "md" }).children(
    GridCol(h, { span: { base: 12, md: 6 } }).children("1"),
    GridCol(h, { span: { base: 12, md: 6 } }).children("2")
  )
```

Example with container queries:

```ts
import { Grid, GridCol } from "mantine-effect"

const grid = {
  type: "container",
  breakpoints: { xs: "100px", sm: "200px", md: "300px", lg: "400px", xl: "500px" },
  gap: "md"
}

const view = (h) =>
  Grid(h, grid).children(
    GridCol(h, { grid, span: { base: 12, md: 6 } }).children("1"),
    GridCol(h, { grid, span: { base: 12, md: 6 } }).children("2")
  )
```
