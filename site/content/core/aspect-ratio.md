---
title: AspectRatio
description: Maintain responsive consistent width/height ratio
group: Layout
props: AspectRatio
styles: AspectRatio
upstream: core/aspect-ratio
source: components/AspectRatio.ts
---

## Usage

`AspectRatio` maintains a consistent width/height ratio.
It can be used to display images, maps, videos, and other media.

::Demo{id="image"}

## Map embed

::Demo{id="map"}

## Video embed

::Demo{id="video"}

## Inside flex container

By default, `AspectRatio` does not have a fixed width and height – it will take as much space as possible
in a regular container. However, when used inside a flex container, it will not stretch to fill the available space.
To make it work inside a flexbox container, you need to set the `width` or `flex` property.

::Demo{id="flex"}
