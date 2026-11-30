---
title: ColorSwatch
description: Displays color
group: Data display
props: ColorSwatch
styles: ColorSwatch
upstream: core/color-swatch
source: components/ColorSwatch.ts
---

## Usage

::Demo{id="usage"}

## withShadow

By default, `ColorSwatch` has an inner box-shadow to make it more visible on light backgrounds.
You can disable it by setting the `withShadow: false` option:

::Demo{id="shadow"}

::Polymorphic{component="ColorSwatch" defaultElement="div" changeToElement="button"}

Example of using `ColorSwatch` as a button:

::Demo{id="component"}
