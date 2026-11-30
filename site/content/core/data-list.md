---
title: DataList
description: Display label-value pairs as a description list
group: Data display
props: DataList, DataListPart
styles: DataList
upstream: core/data-list
source: components/DataList.ts
---

## Usage

`DataList` component renders a description list (`dl`) element with label-value pairs.
It uses semantic `dt` and `dd` HTML elements.

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
`DataList.Item`, `DataList.ItemLabel` and `DataList.ItemValue` are `DataListItem`, `DataListItemLabel` and
`DataListItemValue`. Mantine's parts read the list's Styles API through React context; here pass the list's
options to a part as its `dataList` option when you set `classNames`, `styles` or `unstyled` on the list.
:::

## With divider

Set `withDivider` option to add a border between items:

::Demo{id="divider"}

## Vertical orientation

Set `orientation: "vertical"` to stack label on top of value within each item:

::Demo{id="vertical"}
