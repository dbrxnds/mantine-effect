---
title: Code
description: Inline and block code
group: Typography
props: Code
styles: Code
upstream: core/code
source: components/Code.ts
---

## Usage

By default, the Code component renders an inline `code` html element:

::Demo{id="usage"}

## Block code

To render code in a `pre` element, pass the `block` option to the Code component:

::Demo{id="block"}

## Custom color

By default, the code color is gray. You can change it to any valid CSS color or to one
of the [theme.colors](/theming/colors):

::Demo{id="colors"}
