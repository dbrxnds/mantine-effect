---
title: Typography
description: Styles provider for html content
group: Typography
upstream: core/typography
source: components/Typography.ts
---

## Usage

Mantine does not include typography global styles.
Use `Typography` to add typography styles to your html content:

```ts
import { Typography } from "mantine-effect"

const view = (h) =>
  Typography(h).children(
    h.p.children("Your html here")
  )
```

:::Note{tone="port" title="Effect UI"}
Effect UI has no `dangerouslySetInnerHTML`: a view never sets raw HTML. Build the content with `h`'s
elements, as the demos below do, or render Markdown into it with `Markdown.view` from `@effect/ui/html`.
Typography styles whatever elements are inside it.
:::

## Example

::Demo{id="usage"}

## All styles demo

`Typography` includes styles for:

- paragraphs
- headings
- lists
- blockquotes
- tables
- links
- images
- hr
- kbd
- code and pre

::Demo{id="all"}
