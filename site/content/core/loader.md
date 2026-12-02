---
title: Loader
description: Indicate loading state
group: Feedback
props: Loader
styles: Loader
upstream: core/loader
source: components/Loader.ts
---

## Usage

The `Loader` component supports 3 types of loaders by default: `oval`, `bars`, and `dots`. All
loaders are animated with CSS for better performance.

::Demo{id="configurator"}

## Size option

You can pass any valid CSS values or numbers to the `size` option. Numbers are treated as px, but
converted to [rem](/styles/rem). For example, `size: 32` will produce the
`--loader-size: 2rem` CSS variable.

::Demo{id="size"}

## Adding custom loaders

The `Loader` component is used in other components ([Button](/core/button), [ActionIcon](/core/action-icon), [LoadingOverlay](/core/loading-overlay), etc.).
You can change the loader type with [default props](/theming/default-props) by setting `type`.
You can also add a custom CSS or SVG loader with the `loaders` [default prop](/theming/default-props).

:::Note{tone="port" title="Effect UI"}
A loader in `loaders` is a function from `h` to the element it draws (`MantineLoader`), not a React
component. `Loader` adds its root's classes, style and data attributes to that element, as Mantine's
`Box` passes them to the loader component. The built-in loaders are exported as `defaultLoaders`, Mantine's
`Loader.defaultLoaders`. Default props are set on the theme you pass to `createMantine`, under
`components.Loader.defaultProps`.
:::

### Custom CSS only loader

Note that in order for the `size` and `color` options to work with custom loaders, you need to
use the `--loader-size` and `--loader-color` CSS variables in your loader styles.

::Demo{id="css-loader"}

### Custom SVG loader

It is recommended to use CSS-only loaders, as SVG-based animations may have the following issues:

- High CPU usage – the loader may look glitchy on low-end devices
- Loader animation may not start playing until JS is loaded – users may see a static loader

In your SVG loader, you need to use the `--loader-size` and `--loader-color` variables the same
way as in CSS-only custom loaders in order for the `size` and `color` options to work. Usually,
you would need to set `width` and `height` to `var(--loader-size)` and `fill`/`stroke` to
`var(--loader-color)`.

:::Note{tone="port" title="Effect UI"}
Effect UI's SVG vocabulary has no SMIL `animate` element, so this demo's ring loader animates its
circles with CSS keyframes on `r`, `stroke-opacity` and `stroke-width` instead of Mantine's `animate`
elements. A loader returns an HTML element builder, so the `svg` is drawn inside a `span` that takes
the root's classes and the `--loader-size` and `--loader-color` variables. The drawing and the timing
are Mantine's.
:::

::Demo{id="custom-type"}

## children option

The `Loader` supports the `children` option. If you pass anything to `children`, it will be rendered
instead of the loader. This is useful when you want to control the `Loader` representation
in components that use `loaderProps`, for example [Button](/core/button/), [LoadingOverlay](/core/loading-overlay/), [Dropzone](https://mantine.dev/x/dropzone/).

::Demo{id="custom-loader"}
