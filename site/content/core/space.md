---
title: Space
description: Add horizontal or vertical spacing from theme
group: Layout
props: Space
upstream: core/space
source: components/Space.ts
---

## Usage

Use `Space` component to add horizontal or vertical spacing between elements:

::Demo{id="horizontal"}

::Demo{id="vertical"}

## Where to use

In most cases, you would want to use margin options instead of `Space` when working with Mantine components:

```ts
import { Text } from "mantine-effect"

// Space is not required as the same can be achieved with `mt` option
const view = (h) => [
  Text(h).children("First line"),
  Text(h, { mt: "md" }).children("Second line")
]
```

But when you work with regular HTML elements you do not have access to `theme.spacing` and you may want to use
`Space` component to skip direct theme subscription:

```ts
import { Space } from "mantine-effect"

// Margin options are not available on div,
// use Space to add spacing from theme
const view = (h) => [
  h.div.children("First line"),
  Space(h, { h: "md" }),
  h.div.children("Second line")
]
```
