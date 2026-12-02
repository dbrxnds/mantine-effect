---
title: Responsive styles
description: Media queries, breakpoints, container queries and responsive style props
group: Styles
upstream: styles/responsive
source: core/responsive.ts
---

## Media queries

::Demo{id="responsive"}

## Configure breakpoints

`theme.breakpoints` are used in all responsive components. Breakpoints are expected to be set in `em` units.
You can configure these values with `createMantine`:

```ts
import { createMantine } from "mantine-effect"

export const mantine = createMantine({
  breakpoints: {
    xs: "30em",
    sm: "48em",
    md: "64em",
    lg: "74em",
    xl: "90em"
  }
})
```

:::Note{tone="port" title="Effect UI"}
`mantine-effect/styles.css` has the rules of responsive values for the default breakpoints. With other
breakpoints, `mantine.css` adds the rules for yours, so render it with `MantineStyles(h, mantine.css)` and
take the components from `mantine`, which know the theme's breakpoints.
:::

Default `theme.breakpoints` values:

| Breakpoint | Viewport width | Value in px |
| --- | --- | --- |
| xs | 36em | 576px |
| sm | 48em | 768px |
| md | 62em | 992px |
| lg | 75em | 1200px |
| xl | 88em | 1408px |

## Breakpoints variables in CSS

It isn't possible to use CSS variables inside media queries: these values can't be generated
dynamically. Mantine's docs use the `postcss-simple-vars` package to write `$mantine-breakpoint-xs` in `.css` files.

:::Note{tone="port" title="Effect UI"}
The port needs no PostCSS: write the breakpoint's value in your media queries, `36em` for `xs`. If your
theme changes the breakpoints, keep both in sync by hand, as Mantine's `postcss-simple-vars` config also requires.
:::

```css
@media (max-width: 36em) {
  .demo {
    background-color: red;
  }
}
```

## hiddenFrom and visibleFrom props

All components that have a root element support the `hiddenFrom` and `visibleFrom` options.
They accept a breakpoint (`xs`, `sm`, `md`, `lg`, `xl`) and hide the component when the
viewport width is greater than or less than the given breakpoint:

::Demo{id="hidden-visible"}

:::Note{tone="port" title="Effect UI"}
Mantine's provider writes the rules behind the `mantine-hidden-from-{x}` and
`mantine-visible-from-{x}` classes in a `<style>` at runtime. The port ships them instead:
`mantine-effect/styles.css` has them for the default breakpoints, and `createMantine(theme).css`
for a theme with custom breakpoints.
:::

## Hidden and visible from as classes

If you are building a custom view function and want the same logic as the `hiddenFrom` and `visibleFrom` options
without Mantine components, use the `mantine-hidden-from-{x}` and `mantine-visible-from-{x}` classes:

```ts
const CustomComponent = (h) => [
  h.div.class("mantine-hidden-from-md").children("Hidden from md"),
  h.div.class("mantine-visible-from-xl").children("Visible from xl")
]
```

## Component size based on media query

Some components support the `size` option, which changes various aspects of component appearance.
`size` isn't responsive: you can't define different component sizes for different
screen sizes. Instead, render multiple components with different sizes and show or hide them
based on media queries with `className` or the `hiddenFrom`/`visibleFrom` options:

::Demo{id="sizes-media"}

## use-media-query hook

In Mantine, the [use-media-query hook](https://mantine.dev/hooks/use-media-query/) changes some of a component's props
based on a media query. With server-side rendering, this may cause a hydration mismatch, so it is best
used for components that aren't rendered on the server (modals, tooltips, etc.).

:::Note{tone="port" title="Effect UI"}
There are no hooks: keep the match in your Model and update it with Effect UI's
`HtmlSubscription.onMediaQuery`. The server never runs Subscriptions, so the server HTML uses the value
from `init`, and the first browser emission updates it.
:::

In the following example, the [Tooltip](/core/tooltip) label depends on the viewport width:

::Demo{id="use-media-query-hook"}

## use-matches hook

Mantine's `use-matches` hook is an alternative to use-media-query when you need to match multiple media
queries and values. It accepts an object with breakpoints as keys and the values at each breakpoint as values.

In the following example:

- Starting from `theme.breakpoints.lg`, the color is `red.9`
- Between `theme.breakpoints.sm` and `theme.breakpoints.lg`, the color is `orange.9`
- Below `theme.breakpoints.sm`, the color is `blue.9`

::Demo{id="use-matches-hook"}

:::Note{tone="port" title="Effect UI"}
There is no `useMatches`: the demo keeps one Subscription per breakpoint. For a value that only styles an
element, a [responsive style prop](/styles/style-props) does the same with no state and no flash on load:
`Box(h, { bg: { base: "blue.9", sm: "orange.9", lg: "red.9" } })`.
:::

## Container queries

[Container queries](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_container_queries)
apply styles to an element based on the size of the element's container.
If, for example, a container has less space available in the surrounding context,
you can hide certain elements or use smaller fonts. Container queries are supported
in [all modern browsers](https://caniuse.com/css-container-queries).

Note that CSS variables don't work in container queries, and because of that the
[rem scaling](/styles/rem#rem-units-scaling) feature isn't available. If you rely on it,
define breakpoints in `px` units.

::Demo{id="containers"}

## Responsive style props

You can use object syntax to add responsive styles with [style props](/styles/style-props):

::Demo{id="responsive-style-props"}

Responsive values are calculated the following way:

- the `base` value is used when none of the breakpoint values apply
- `xs`, `sm`, `md`, `lg`, `xl` values are used when the viewport width is larger than the value of the corresponding breakpoint in [theme.breakpoints](/styles/responsive)

```ts
import { Box } from "mantine-effect"

const view = (h) => Box(h, { w: { base: 320, sm: 480, lg: 640 } })
```

In this case the element has the following styles:

```css
/* Base styles added to the element and then overwritten with responsive values */
.element {
  width: 20rem;
}

/* 48em is theme.breakpoints.sm by default */
@media (min-width: 48em) {
  .element {
    width: 30rem;
  }
}

/* 75em is theme.breakpoints.lg by default */
@media (min-width: 75em) {
  .element {
    width: 40rem;
  }
}
```

:::Note{tone="port" title="Effect UI"}
Mantine writes a `<style />` element for each element with responsive styles. The port generates no CSS
at runtime: the rules ship once (in `mantine-effect/styles.css`, or in `createMantine(theme).css` for
custom breakpoints), one per property and breakpoint, such as
`@media (min-width: 48em) { .mantine-r-sm-width { width: var(--mantine-r-sm-width) } }`. The element turns
on the rules it needs with classes and holds its values in custom properties, inline. Server HTML is
final, void elements such as `<input>` work, and responsive values are cheap in long lists.

The same holds for component options Mantine types as responsive (`Group`'s `gap`, `SimpleGrid`'s `cols`,
`Grid`'s `gutter`…). Keys that aren't theme breakpoints (`"600px"`) and container queries
(`SimpleGrid` with `type: "container"`) can't have pre-generated rules: those components render an
inline `<style />` of their own, as Mantine does.
:::
