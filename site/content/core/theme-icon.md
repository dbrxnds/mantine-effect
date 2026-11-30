---
title: ThemeIcon
description: Render icon inside element with theme colors
group: Data display
props: ThemeIcon
styles: ThemeIcon
upstream: core/theme-icon
source: components/ThemeIcon.ts
---

## Usage

::Demo{id="usage"}

::Gradient{component="ThemeIcon"}

::Demo{id="gradient"}

## Customize variants colors

You can customize colors for `ThemeIcon` and other component variants by adding
[variantColorResolver](/theming/colors#colors-variant-resolver) to the theme you pass to `createMantine`.

::Demo{id="variant-colors-resolver"}

::AutoContrast{component="ThemeIcon"}

::Demo{id="auto-contrast"}
