---
title: AlphaSlider
description: Slider component for selecting alpha channel in color pickers (0 – 1)
group: Inputs
props: AlphaSlider
upstream: core/alpha-slider
source: components/ColorPicker.ts
styles: AlphaSlider
---

## Usage

Use `AlphaSlider` component to allow users to select alpha (opacity) value of a color.
It accepts values from `0` to `1`. `AlphaSlider` is a part of [ColorPicker](/core/color-picker) component,
but can also be used separately.

:::Note{tone="port" title="Effect UI"}
The Model owns the value: `AlphaSlider` takes `value` and an `onChange` that maps the new
alpha to a message.
:::

::Demo{id="alpha-slider"}
