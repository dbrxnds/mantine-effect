---
title: Pagination
description: Display active page and navigate between multiple pages
group: Navigation
props: Pagination
styles: Pagination
upstream: core/pagination
source: components/Pagination.ts
---

## Usage

::Demo{id="configurator"}

## Example with chunked content

::Demo{id="with-content"}

## Controlled

`Pagination` is controlled: provide `value` from your component's Model and `onChange`, a function from the requested page to a message:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Pagination } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ChangedPage: { page: Schema.Number } })

const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ activePage: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ activePage: 1 }),
  update: ($, { page }) => $.evolve({ activePage: page }),
  view: (h, model) =>
    Pagination(h, { value: model.activePage, onChange: (page) => Msg.ChangedPage({ page }), total: 10 })
})
```

:::Note{tone="port" title="Effect UI"}
Mantine's uncontrolled `defaultValue` isn't ported: without `value` the active page is `startValue`, and a click only sends `onChange`. The edges also send `onNextPage`, `onPreviousPage`, `onFirstPage` and `onLastPage` before `onChange`. Two Paginations under one parent need a `key`.
:::

## Siblings

Control the number of active item siblings with the `siblings` option:

::Demo{id="siblings"}

## Boundaries

Control the number of items displayed after previous and before next buttons with the `boundaries` option:

::Demo{id="boundaries"}

## Responsive layout

Set `layout: "responsive"` to use CSS container queries to show a compact "Page X of Y" label
when the container is narrow. Use the `formatLabel` option to customize the label text.

::Demo{id="responsive"}

## Hide pages controls

Set `withPages: false` to hide the pages controls:

::Demo{id="with-pages"}

::StylesApiSelectors{component="Pagination"}

::Demo{id="styles-api"}

## Compound components

Mantine has the following compound components to have full control over the `Pagination` rendering:

- `Pagination.Root` – context provider
- `Pagination.Items` – items list
- `Pagination.Next` – next control
- `Pagination.Previous` – previous control
- `Pagination.First` – first control
- `Pagination.Last` – last control
- `Pagination.Label` – compact label for responsive layout

::Demo{id="composition"}

:::Note{tone="port" title="Effect UI"}
The port doesn't have the compound components: `Pagination` draws its root, edges, controls, items and label itself. The demo shows the closest layout, `withEdges` with a 5px `gap`. To change a control's element, classes or attributes, use `getItemProps` and `getControlProps`; for a layout `Pagination` can't draw, build one from `paginationRange` and `clampPage`, which the port exports.
:::

## Controls as links

::Demo{id="links"}

:::Note{tone="port" title="Effect UI"}
`getItemProps` and `getControlProps` return the Effect UI form of the props Mantine spreads on a control: `component`, `className`, `style`, `mod`, `attrs` (DOM attributes such as `href`) and, for items, `children`. The second half of Mantine's demo, the same links with the compound components, has no port.
:::

## Change icons

::Demo{id="icons"}

:::Note{tone="port" title="Effect UI"}
An icon option is a function of the props Mantine passes an icon component, its `className` and `style`. The second half of Mantine's demo, the same icons on the compound components, has no port.
:::

::AutoContrast{component="Pagination" withVariant="false"}

::Demo{id="auto-contrast"}

## Controls size

By default, pagination controls have reduced size compared to inputs and buttons.
If you want controls to have the same size as inputs and buttons, you can use `input-` prefix for the `size` option:

::Demo{id="size"}

## Start value

Set `startValue` to define the starting page number. For example, with `startValue: 5` and `total: 15`,
the pagination range will be from 5 to 15:

::Demo{id="start-value"}

## URL synchronization

You can synchronize pagination state with URL query parameters. This pattern is commonly used for list views where you want to share the URL with a specific page selected.

:::Note{tone="port" title="Effect UI"}
Mantine's examples here are for Next.js, react-router-dom and nuqs. In Effect UI, keep the page in the route's search: read it from the route, and write it with `Router.patchSearch` in `update` when `onChange`'s message arrives, so a link or a reload shows the same page.
:::

## use-pagination hook

If you need more flexibility, the `@mantine/hooks` package exports the [use-pagination](https://mantine.dev/hooks/use-pagination/) hook.
You can use it to create custom pagination components.

:::Note{tone="port" title="Effect UI"}
There are no hooks: the port exports `paginationRange`, `usePagination`'s range algorithm, and `clampPage`, its `setPage` bounds, for a pagination of your own.
:::
