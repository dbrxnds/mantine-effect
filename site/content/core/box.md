---
title: Box
description: Base component for all Mantine components
group: Miscellaneous
props: Box
upstream: core/box
source: components/Box.ts
---

## Usage

`Box` component is used as a base for all other components. `Box` supports the following features:

- [component option](https://mantine.dev/guides/polymorphic/)
- [style props](/styles/style-props)
- [style option](/styles/style)

You can use `Box` as a base for your own components or as a replacement for HTML elements:

```ts
import { Box } from "mantine-effect"

const view = (h) =>
  Box(h, { bg: "red.5", my: "xl", component: "a" })
    .attr("href", "/")
    .children("My component")
```

:::Note{tone="port" title="Effect UI"}
`component` takes a tag name and `Box` returns that element's builder, so the element's own attributes
(`href` here) chain on the builder. Mantine's `renderRoot` is a React render prop: with Effect UI, wrap or
change the returned builder instead.
:::
