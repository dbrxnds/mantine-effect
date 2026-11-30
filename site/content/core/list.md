---
title: List
description: Display ordered or unordered list
group: Typography
props: List, ListItem
styles: List
upstream: core/list
source: components/List.ts
---

## Usage

:::Note{tone="port" title="Effect UI"}
Mantine's `List.Item` is the view function `ListItem`. Mantine's items read the list's `icon`,
`center` and Styles API through React context; here an item takes the list's options as its `list`
option. Pass the object you give `List` to its items.
:::

::Demo{id="configurator"}

## With icons

You can replace list bullets with an icon. To do so, provide the following options:

- `icon` on the List component will be used as the default icon for all list elements
- `icon` on the ListItem component will override the icon from the `list` options
- `spacing` – spacing between list items from the theme or any valid CSS value to set spacing, defaults to `0`
- `center` – center item content with the icon
- `size` – set font size from the theme

::Demo{id="icon"}

## Nested lists

Set the `withPadding` option to offset nested lists and `listStyleType` to control the bullet type:

::Demo{id="nested"}

## Ordered list numbering

:::Note{tone="port" title="Effect UI"}
The port has no `start`, `reversed` or `value` options: Mantine passes them through to the `ol` and
`li` elements as HTML attributes. Set them as attributes with the Styles API's `attributes` option:
`attributes: { root: { start: "5" } }` on `List`, `attributes: { item: { value: "5" } }` on `ListItem`.
:::

### Start from specific number

Use the `start` attribute to begin numbering from a specific value:

::Demo{id="start"}

### Reversed numbering

Use the `reversed` attribute to create countdown lists:

::Demo{id="reversed"}

### Custom item values

Use the `value` attribute on individual `ListItem` components to set specific numbers:

::Demo{id="value"}
