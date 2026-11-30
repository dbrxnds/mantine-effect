---
title: RollingNumber
description: Animate value changes with rolling digits
group: Data display
props: RollingNumber
styles: RollingNumber
upstream: core/rolling-number
source: components/RollingNumber.ts
---

## Usage

`RollingNumber` animates value changes with rolling digit transitions. Each digit
independently rolls to its new position when the value changes.

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
Mantine keeps the previous value in a ref to roll each digit from it. Here that is the state of a small
component that `RollingNumber` mounts when you give it a `key`. Without a `key`, it renders the settled value
and digits don't roll, as in Mantine's server render.
:::

## Prefix and suffix

Set `prefix` and `suffix` options to add static text before or after the animated number.
Use `thousandSeparator` to separate thousands and `decimalScale` with `fixedDecimalScale`
to control decimal formatting:

::Demo{id="prefix"}

## Animation duration

Control animation speed with `animationDuration` option (in milliseconds, default is `600`).
Use `timingFunction` option to change the CSS timing function (default is `ease`):

::Demo{id="duration"}

## Text selection and copying

Selecting and copying `RollingNumber` always produces the value as it is displayed,
for example `$ 1,234.56 USD`. Animated digits are not selectable, text selection
is handled by a transparent copy of the formatted value rendered on top of them.
