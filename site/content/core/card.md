---
title: Card
description: Card with sections
group: Data display
props: Card, CardSection
styles: Card
upstream: core/card
source: components/Card.ts
---

## Usage

`Card` is a wrapper around the [Paper](/core/paper/) component with some additional styles and a `CardSection`
component that allows you to split the card into sections. If you do not need sections, you can use the [Paper](/core/paper/) component instead.

::Demo{id="usage"}

## Horizontal orientation

::Demo{id="horizontal"}

## Polymorphic component

Card is a [polymorphic component](https://mantine.dev/guides/polymorphic/), you can change its root element:

::Demo{id="link"}

## Card.Section

`CardSection` (Mantine's `Card.Section`) is a special component that is used to remove Card padding from its children while other elements still have horizontal spacing.
`CardSection` works in the following way:

- If the component is the first child in Card, then it has negative top, left and right margins
- If it is the last child in Card, then it has negative bottom, left and right margins
- If it is in the middle, then only the left and right margins will be negative

```ts
import { Card, CardSection, Text } from "mantine-effect"

const view = (h) =>
  Card(h, { padding: "xl" }).children(
    // top, right, left margins are negative – -1 * theme.spacing.xl
    CardSection(h).children("First section"),

    // Content that is not inside CardSection will have theme.spacing.xl spacing on all sides relative to Card
    Text(h).children("Some other content"),

    // right, left margins are negative – -1 * theme.spacing.xl
    CardSection(h).children("Middle section"),

    // bottom, right, left margins are negative – -1 * theme.spacing.xl
    CardSection(h).children("Last section")
  )
```

Note that `Card` relies on mapping direct children and you cannot use wrappers for `CardSection`:

```ts
import { Card, CardSection } from "mantine-effect"

const view = (h) =>
  Card(h, { padding: "xl" }).children(
    h.div.children(CardSection(h).children("Won't work")),
    CardSection(h).children("Works fine")
  )
```

:::Note{tone="port" title="Effect UI"}
Mantine finds its sections by React element type. Effect UI children carry no component type, so `Card`
recognises a section by its static `mantine-Card-section` class. Mantine's sections read the card's Styles API
through React context; pass the card's options to a section as its `card` option when you set
`classNames.section`, `styles.section` or `unstyled` on the card.
:::

## Polymorphic Card.Section

`CardSection` is a [polymorphic component](https://mantine.dev/guides/polymorphic/), you can change its root element:

::Demo{id="link-section"}

## withBorder and inheritPadding props

- `withBorder` option adds top and bottom borders to `CardSection` depending on its position relative to other content and sections
- `inheritPadding` option adds the same left and right padding to `CardSection` as set in the `Card` component

::Demo{id="section"}
