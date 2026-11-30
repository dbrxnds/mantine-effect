---
title: Badge
description: Display badge, pill or tag
group: Data display
props: Badge
styles: Badge
upstream: core/badge
source: components/Badge.ts
---

## Usage

::Demo{id="usage"}

::Gradient{component="Badge"}

::Demo{id="gradient"}

## Rounded

Set the `circle` option to reduce horizontal padding and make the badge width equal to its height:

::Demo{id="rounded"}

## Left and right sections

::Demo{id="sections"}

## Full width

Set `fullWidth` to make the badge span the full width of its parent element:

::Demo{id="full-width"}

## Customize variant colors

You can customize colors for `Badge` and other component variants by adding
[variantColorResolver](/theming/colors#colors-variant-resolver) to the theme you pass to `createMantine`.

::Demo{id="variant-colors-resolver"}

::AutoContrast{component="Badge"}

::Demo{id="auto-contrast"}

::StylesApiSelectors{component="Badge"}

::Demo{id="styles-api"}

::Polymorphic{component="Badge" defaultElement="div" changeToElement="a"}
