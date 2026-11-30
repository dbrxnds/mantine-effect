---
title: NumberFormatter
description: Format number with thousands/decimal separators and suffix/prefix
group: Data display
props: NumberFormatter
upstream: core/number-formatter
source: components/NumberFormatter.ts
---

## Usage

Use `NumberFormatter` to format numbers. It supports the same formatting-related options
as the [NumberInput](/core/number-input/) component.

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
The formatting is also exported as a plain function, `formatNumber(value, options)`, for text you build yourself.
:::

## Prefix and suffix

Set the `prefix` and `suffix` options to add a given string to the start or end of the value:

::Demo{id="prefix-suffix"}

## Thousands separator

Set the `thousandSeparator` option to separate thousands with a character. You can control
the grouping logic with `thousandsGroupStyle`, which accepts: `thousand`, `lakh`, `wan`, `none` values.

::Demo{id="thousands-separator"}

## Decimal scale

The `decimalScale` option controls the number of allowed decimal places:

::Demo{id="decimal-scale"}
