---
title: Group
description: Compose elements and components in a horizontal flex container
group: Layout
props: Group
styles: Group
upstream: core/group
source: components/Group.ts
---

## Usage

`Group` is a horizontal flex container. If you need a vertical flex container, use the [Stack](/core/stack)
component instead. If you need to have full control over flex container properties, use the [Flex](/core/flex) component.

::Demo{id="usage"}

## preventGrowOverflow

The `preventGrowOverflow` option allows you to control how `Group` children should behave when there is not enough
space to fit them all on one line. By default, children are not allowed to take more space than
`(1 / children.length) * 100%` of parent width (`preventGrowOverflow` is set to `true`). To change
this behavior, set `preventGrowOverflow` to `false` and children will be allowed to grow and take
as much space as they need.

::Demo{id="prevent-grow-overflow"}

## Group children

**!important** `Group` works correctly only with elements.
Strings, numbers and arrays of elements may have incorrect styles if the `grow` option is set:

```ts
// Invalid Group usage, do not do this
import { Group } from "mantine-effect"

const InvalidDemo = (h) =>
  Group(h, { grow: true }).children(
    "First string",
    [h.div.children("element inside array"), h.div.children("another inside array")],
    20
  )
```

:::Note{tone="port" title="Effect UI"}
`Group` counts its children when its builder is built, to compute `--group-child-width`. Effect UI merges
adjacent text children into one text node as they are added, so `.children("a", "b")` counts as one child
(React counts two). Wrap each child in an element when you set `grow`.
:::

::FlexboxGapSupport{component="Group"}
