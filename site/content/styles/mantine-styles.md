---
title: Mantine styles
description: Import Mantine's CSS, per component or in a CSS layer
group: Styles
upstream: styles/mantine-styles
source: styles/styles.css
---

This guide explains how to import the styles of mantine-effect in your application
and how to override them with [CSS layers](https://developer.mozilla.org/en-US/docs/Web/CSS/@layer)
in case you have no way to control the order of stylesheets in your application.

## Mantine components styles

All Mantine components are built with CSS modules, but all styles are bundled before publishing to npm.
The port renders Mantine's DOM, so it uses those styles unchanged. To include them, import
`mantine-effect/styles.css` in your application:

```ts
import "mantine-effect/styles.css"
```

It imports Mantine's own CSS from the pinned packages, `@mantine/core/styles.css` and
`@mantine/notifications/styles.css` (nothing is copied), and adds two files the port generates:

- `responsive.css`: the rules of [responsive values](/styles/responsive), for the default breakpoints
- `port.css`: one rule that the port's popups share, which Mantine writes once per popup instead

## Import styles per component

If you want to reduce CSS bundle size, you can import styles per component. Note that some components
have dependencies. For example, the [Button](/core/button) component uses the [UnstyledButton](/core/unstyled-button)
component internally, so you need to import styles for both components. You can find a full list of
the styles exported by `@mantine/core` and more instructions on [this page](/styles/css-files-list).

```ts
import "@mantine/core/styles/UnstyledButton.css"
import "@mantine/core/styles/Button.css"
import "mantine-effect/styles/responsive.css"
```

:::Note{tone="port" title="Effect UI"}
`@mantine/core` is a dependency of mantine-effect, pinned to 9.8.3. With a package manager that doesn't
hoist dependencies (pnpm), add `@mantine/core@9.8.3` to your own dependencies to import its files. Import
`mantine-effect/styles/responsive.css` too if you use responsive values or `hiddenFrom`/`visibleFrom`,
and `mantine-effect/styles/port.css`, which popups need.
:::

## Styles import order

It is important to maintain the correct styles import order. Your application styles must always be imported
after the mantine-effect styles:

```ts
// ✅ Correct order: your styles override Mantine styles
import "mantine-effect/styles.css"
import "./Demo.css"

// ❌ Incorrect order: Mantine styles override your styles
import "./Demo.css"
import "mantine-effect/styles.css"
```

## CSS layers

Some bundlers and frameworks don't let you control the order of stylesheets in your application.
In this case, you can use [CSS layers](https://developer.mozilla.org/en-US/docs/Web/CSS/@layer) to ensure
that your styles always override Mantine styles.

`mantine-effect/styles.layer.css` imports Mantine's files in which all styles are wrapped in the
`@layer mantine` directive (`@mantine/core/styles.layer.css` and `@mantine/notifications/styles.layer.css`):

```ts
import "mantine-effect/styles.layer.css"

// ... other styles
```

It contains the same styles as `mantine-effect/styles.css`. Make sure that you don't import both files in your application.

```ts
// ❌ Don't import both styles.css and styles.layer.css
import "mantine-effect/styles.css"
import "mantine-effect/styles.layer.css"
```

:::Note{tone="port" title="Effect UI"}
Only Mantine's CSS is in the `mantine` layer. The port's own `responsive.css` and `port.css` stay unlayered,
as Mantine's own `<style />` elements for responsive values are, so they still win over the `mantine` layer.
:::

Like package styles, individual component styles are available with the `@layer mantine` directive:

```ts
import "@mantine/core/styles/UnstyledButton.layer.css"
import "@mantine/core/styles/Button.layer.css"

// ... other styles
```

## How CSS layers work

CSS rules within a layer are grouped together and applied before rules without a layer. This means that
even if you don't control the styles import order, you can still override Mantine styles with
regular styles.

```ts
// ✅ If your styles aren't wrapped in the @layer directive,
// they apply after Mantine styles
import "./Demo.css"

import "mantine-effect/styles.layer.css"
```

CSS layers are also useful if you want to combine the components with other libraries that also
provide styles. You can use the `@layer` directive to control the order of styles:

```css
@layer base, mantine, components;
```

In this example, Mantine styles take precedence over the other library's `base` styles, but the other library's
`components` styles take precedence over Mantine component styles.

As of January 2026, CSS layers are supported in all modern browsers and have [95% browser support](https://caniuse.com/css-cascade-layers).

## Loading styles from CDN

You can also load Mantine's styles from the unpkg CDN. Use the exact version the port pins, 9.8.3:

```html
<!-- Regular styles -->
<link rel="stylesheet" href="https://unpkg.com/@mantine/core@9.8.3/styles.css" />

<!-- Styles with @layer directive -->
<link rel="stylesheet" href="https://unpkg.com/@mantine/core@9.8.3/styles.layer.css" />
```

:::Note{tone="port" title="Effect UI"}
The CDN has only Mantine's files: import `mantine-effect/styles/responsive.css` from the package for
responsive values.
:::
