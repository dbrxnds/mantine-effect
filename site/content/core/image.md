---
title: Image
description: Image with optional fallback
group: Data display
props: Image
styles: Image
upstream: core/image
source: components/Image.ts
---

## Usage

`Image` is a wrapper for `img` with minimal styles. By default, the image
will take 100% of the parent width. The image size can be controlled with `w`
and `h` [style props](/styles/style-props).

::Demo{id="usage"}

## Image height

In most cases, you will need to set the image height to prevent layout jumps when
the image is loading. You can do so with the `h` [style props](/styles/style-props).

::Demo{id="height"}

## Image fit

By default the image has `object-fit: cover` style - it will
resize to cover the parent element. To change this behavior, set `w: "auto"` and `fit: "contain"` options.

::Demo{id="contain"}

## Fallback image

Set the `fallbackSrc` option to display a fallback image when the image fails to load:

::Demo{id="fallback"}

:::Note{tone="port" title="Effect UI"}
With both `src` and `fallbackSrc`, `Image` is a small stateful component that remembers which `src` failed,
keyed by `src` by default: two such images with the same `src` under one parent need their own `key`.
:::

## Usage with Next.js Image

The `Image` component is a [polymorphic component](https://mantine.dev/guides/polymorphic/), its root element can be changed with the `component` prop.
You can use it with `next/image` and other similar components.

```tsx
import NextImage from 'next/image';
import { Image } from '@mantine/core';
import myImage from './my-image.jpg';

function Demo() {
  return <Image component={NextImage} src={myImage} alt="My image" />;
}
```

:::Note{tone="port" title="Effect UI"}
There is no Next.js or React component to render here, and the port's `Image` isn't polymorphic: it always
renders an `<img>` and has no `component` option. Pass extra `<img>` attributes (`loading`, `srcset`,
`sizes`…) with `attributes: { root: { … } }`.
:::
