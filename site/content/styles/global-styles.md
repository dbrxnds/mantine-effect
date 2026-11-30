---
title: Global styles
description: The global styles, CSS reset and static classes Mantine's CSS includes
group: Styles
upstream: styles/global-styles
source: styles/styles.css
---

The `@mantine/core` package includes some global styles that are required for components to work correctly.
If you override these styles, some components might not work as expected.

Global styles are imported with:

```ts
import "mantine-effect/styles.css"
```

which imports `@mantine/core/styles.css`. If you want to import styles [per component](/styles/css-files-list), you need to import all global
styles manually:

```ts
import "@mantine/core/styles/baseline.css"
import "@mantine/core/styles/default-css-variables.css"
import "@mantine/core/styles/global.css"
```

## CSS reset

The `@mantine/core` package includes a minimal CSS reset: it includes only basic styles required for components to work
in modern browsers. If you need to support older browsers, you can additionally include [normalize.css](https://necolas.github.io/normalize.css/)
or any other CSS reset of your choice.

```css
body {
  margin: 0;
}

*,
*::before,
*::after {
  box-sizing: border-box;
}

input,
button,
textarea,
select {
  font: inherit;
}

button,
select {
  text-transform: none;
}
```

## Body and :root elements styles

The `@mantine/core` package includes the following `body` and `:root` element styles:

```css
:root {
  color-scheme: var(--mantine-color-scheme);
}

body {
  font-family: var(--mantine-font-family);
  font-size: var(--mantine-font-size-md);
  line-height: var(--mantine-line-height);
  background-color: var(--mantine-color-body);
  color: var(--mantine-color-text);

  -webkit-font-smoothing: var(--mantine-webkit-font-smoothing);
  -moz-osx-font-smoothing: var(--mantine-moz-font-smoothing);
}
```

## Static classes

The `@mantine/core` package includes the following static classes:

- `mantine-active`: contains `:active` styles
- `mantine-focus-auto`: contains `:focus-visible` styles
- `mantine-focus-always`: contains `:focus` styles
- `mantine-focus-never`: removes the default browser focus ring
- `mantine-visible-from-{breakpoint}`: shows the element when the screen width is greater than the breakpoint, for example `mantine-visible-from-sm`
- `mantine-hidden-from-{breakpoint}`: hides the element when the screen width is greater than the breakpoint, for example `mantine-hidden-from-sm`

:::Note{tone="port" title="Effect UI"}
The rules of `mantine-visible-from-*` and `mantine-hidden-from-*`, which Mantine's provider generates from
the theme's breakpoints, ship in `mantine-effect/styles.css` (and in `createMantine(theme).css` for custom
breakpoints). The other classes come with `@mantine/core/styles.css`.
:::

You can use these classes with any components or elements:

::Demo{id="global-classes"}

## Add global styles in your application

Apply styles to components with the `className` option or with the [Styles API](/styles/styles-api). To add global
styles to your application, create a `.css` file, for example `global.css`, and import it after
`mantine-effect/styles.css`.

In global `.css` files you can reference all Mantine [CSS variables](/styles/css-variables) and
change the styles of `<body />`, `:root`, and other elements. For example, to change the body background-color:

```css
body {
  background-color: var(--mantine-color-red-filled);
}
```
