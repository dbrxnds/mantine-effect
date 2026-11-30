---
title: Title
description: h1-h6 heading
group: Typography
props: Title
styles: Title
upstream: core/title
source: components/Title.ts
---

## Usage

Use the Title component to render h1-h6 headings with Mantine [theme](/theming/theme-object) styles.
By default, `Title` has no margins and paddings.
You can change `font-size`, `font-weight` and `line-height` per heading with [theme.headings](/theming/typography).

Set the `order` option to render a specific element (h1-h6); the default order is `1`:

::Demo{id="usage"}

## Size

You can change the Title `size` independent of its `order`:

- If you set the size to `h1`-`h6`, then the component will add corresponding `font-size` and `line-height` from the [theme](/theming/theme-object/)
- If you set the size to any other value, then `line-height` will be calculated based on `order` – `size` will impact only `font-size`

::Demo{id="size"}

## Text wrap

Use the `textWrap` option to control the [text-wrap](https://developer.mozilla.org/en-US/docs/Web/CSS/text-wrap)
CSS property. It controls how text inside an element is wrapped.

::Demo{id="text-wrap"}

You can also set `textWrap` on [theme](/theming/theme-object):

```ts
import { createMantine } from "mantine-effect"

const { Title } = createMantine({
  headings: {
    textWrap: "wrap"
  }
})

const view = (h) => Title(h).children("Some very long title that should wrap")
```

## Line clamp

Set the `lineClamp` option to truncate text after the specified number of lines:

::Demo{id="line-clamp"}
