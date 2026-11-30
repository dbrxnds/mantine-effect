---
title: LoadingOverlay
description: An overlay with centered loader
group: Overlays
props: LoadingOverlay
styles: LoadingOverlay
upstream: core/loading-overlay
source: components/LoadingOverlay.ts
---

## Usage

`LoadingOverlay` renders an overlay with a loader over the parent element with relative position.
It is usually used to indicate the loading state of forms.
Note that elements under the overlay are still focusable with the keyboard, so remember to add additional logic to handle this case.

The `LoadingOverlay` rendering is controlled by the `visible` option:

::Demo{id="usage"}

## Loader props

You can pass options down to the [Loader](/core/loader) component with `loaderProps`:

::Demo{id="loader-props"}

## Custom inline loaders

To replace the default loader with any custom content, set `loaderProps: { children: "Your content" }`.
You can put any content inside `loaderProps.children`:

::Demo{id="custom-loader"}

:::Note{tone="port" title="Effect UI"}
`loaderProps` is typed as `LoaderOptions` with no message type, so `loaderProps.children` takes
text, as here: an element built with your view's `h` doesn't type-check there yet.
:::
