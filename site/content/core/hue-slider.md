---
title: HueSlider
description: Slider component for selecting hue channel in color pickers (0 – 360 degrees)
group: Inputs
props: ColorSlider
upstream: core/hue-slider
source: components/ColorPicker.ts
styles: HueSlider
---

## Usage

Use `HueSlider` component to allow users to select hue value of a color.
It accepts values from `0` to `360`. `HueSlider` is a part of [ColorPicker](/core/color-picker) component,
but can also be used separately.

:::Note{tone="port" title="Effect UI"}
The Model owns the value: `HueSlider` takes `value` and an `onChange` that maps the new
hue to a message. Its options are `ColorSliderOptions`, which `AlphaSlider` shares.
:::

::Demo{id="hue-slider"}
