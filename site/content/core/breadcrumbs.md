---
title: Breadcrumbs
description: Separates list of react nodes with given separator
group: Navigation
props: Breadcrumbs
styles: Breadcrumbs
upstream: core/breadcrumbs
source: components/Breadcrumbs.ts
---

## Usage

`Breadcrumbs` component accepts any number of items
and adds a given separator (defaults to `/`) between them:

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
Mantine takes the crumbs as children. The port takes them as the `items` option, a list of views: an element builder (such as an `Anchor`) gets the breadcrumb class, and text is wrapped in a `div` that has it.
:::
