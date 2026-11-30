---
title: Skeleton
description: Indicate content loading state
group: Feedback
props: Skeleton
styles: Skeleton
upstream: core/skeleton
source: components/Skeleton.ts
---

## Usage

Use `Skeleton` to create a placeholder for loading content. `Skeleton` supports the following options:

- `height` – height – any valid CSS value
- `width` – width - any valid CSS value
- `radius` – key of `theme.radius` or any valid CSS value to set border-radius
- `circle` – if true, width, height and border-radius will equal the value specified in the `height` option
- `animate` – true by default, controls animation

::Demo{id="configurator"}

## With content

If you want to indicate the loading state of content that is already on the page, wrap it with Skeleton
and control the loading overlay visibility with the `visible` option:

::Demo{id="content"}
