---
title: TableOfContents
description: Renders a list of headings on the page and tracks current heading visible in the viewport
group: Navigation
props: TableOfContents, TableOfContentsScrollSpy
styles: TableOfContents
upstream: core/table-of-contents
source: components/TableOfContents.ts
---

## Usage

Use the `TableOfContents` component to display a table of contents like
in the sidebar of this documentation. The component tracks
the scroll position and highlights the current heading in the list.

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
The headings of this page are inside `#docs-content` (mantine.dev's are inside `#mdx`). A control can't call `data.getNode().scrollIntoView()`, as there are no DOM handles: `getControlProps` returns `scrollIntoView: true` (or `scrollIntoView` options), and the control scrolls its heading into view on click.
:::

## use-scroll-spy options

`TableOfContents` is based on the [use-scroll-spy](/hooks/use-scroll-spy) hook.
You can pass options down to the scroll spy using the `scrollSpyOptions` option.

Example of customizing selector, depth and value retrieval:

```ts
import { TableOfContents } from "mantine-effect"

const view = (h) =>
  TableOfContents(h, {
    scrollSpyOptions: {
      selector: "#mdx [data-heading]",
      getDepth: (heading) => Number(heading.attributes["data-order"]),
      getValue: (heading) => heading.attributes["data-heading"] || ""
    }
  })
```

:::Note{tone="port" title="Effect UI"}
`getDepth` and `getValue` receive a description of the heading (`tagName`, `id`, `textContent` and `attributes`) rather than the element, and `scrollHost` is a CSS selector rather than an element.
:::

## Pass props to controls

You can pass options down to controls rendered by the `TableOfContents` component
with the `getControlProps` function. It accepts an object with `active` and `data`
properties and should return an options object.

Example of changing controls to links:

```ts
import { TableOfContents } from "mantine-effect"

const view = (h) =>
  TableOfContents(h, {
    getControlProps: ({ active, data }) => ({
      component: "a",
      attrs: { href: `#${data.id}` },
      style: { color: active ? "blue" : "gray" },
      children: data.value
    })
  })
```

:::Note{tone="port" title="Effect UI"}
`getControlProps` returns the Effect UI form of a control's props: `component`, `className`, `style`, `mod`, `attrs` (DOM attributes such as `href`), `children`, `onClick` (a message) and `scrollIntoView`.
:::

## Initial data

`TableOfContents` retrieves data on mount. If you want to render headings
before the `TableOfContents` component is mounted (for example during server-side rendering),
you can pass the `initialData` option with an array of headings data. `initialData` is replaced
with actual data on mount.

```ts
import { TableOfContents } from "mantine-effect"

const view = (h) =>
  TableOfContents(h, {
    initialData: [
      { id: "1", value: "Heading 1", depth: 1 },
      { id: "2", value: "Heading 2", depth: 2 },
      { id: "3", value: "Heading 3", depth: 3 }
    ]
  })
```

## Depth offset

Use the `minDepthToOffset` option to set the minimum depth at which offset should be applied.
By default, `minDepthToOffset` is `1`, which means that first and second level headings
will not be offset. Set it to `0` to apply offset to all headings.

To control the offset value in px, set the `depthOffset` option:

::Demo{id="depth-offset"}

::AutoContrast{component="TableOfContents"}

::Demo{id="auto-contrast"}

## Styles API

Example of customizing `TableOfContents` with [Styles API](/styles/styles-api) and [data-\* attributes](/styles/data-attributes):

::Demo{id="styles"}

## Reinitialize

By default, `TableOfContents` does not track changes in the DOM. If you want
to update headings data after the parent component has mounted, change the `reinitializeKey` option:
a new value finds the headings again.

```ts
import { TableOfContents } from "mantine-effect"

// `model.dependency` changes when the headings do
const view = (h, model) => TableOfContents(h, { reinitializeKey: model.dependency })
```

:::Note{tone="port" title="Effect UI"}
Mantine's `reinitializeRef`, a React ref that gets the scroll spy's reinitialize function, is `reinitializeKey`.
:::
