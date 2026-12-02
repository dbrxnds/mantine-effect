---
title: Collapse
description: Animate presence with slide down/up transition
group: Miscellaneous
props: Collapse
upstream: core/collapse
source: components/Collapse.ts
---

## Usage

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
`expanded` is a value of your component's Model. The content is the `children` option: the transition is a component of its own, so `Collapse` has no builder to return, and two Collapses under one parent need a `key`.
:::

## Horizontal orientation

::Demo{id="horizontal"}

## Change transition

Set the following options to control the transition:

- `transitionDuration` – duration in ms
- `transitionTimingFunction` – timing function (ease, linear, etc.), defaults to `ease`
- `onTransitionEnd` – the message sent when transition ends (both open and close)

::Demo{id="transition"}

## Example: nested Collapse components

::Demo{id="nested"}

## use-collapse hook

[use-collapse](https://mantine.dev/hooks/use-collapse/) is the hook version of the `Collapse` component.
It allows more flexible usage and control over the collapse behavior.

::Demo{id="use-collapse-usage"}

:::Note{tone="port" title="Effect UI"}
There are no hooks: `useCollapse` is `CollapseTransition`, a headless component. Its `view` closure gets the transition's `styles()` and the `element` part, which measures the element and hears its `transitionend`, as `getCollapseProps()` does.
:::
