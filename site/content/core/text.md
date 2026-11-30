---
title: Text
description: Display text
group: Typography
props: Text
styles: Text
upstream: core/text
source: components/Text.ts
---

## Usage

::Demo{id="usage"}

::Gradient{component="Text"}

::Demo{id="gradient"}

## Truncate

Set the `truncate` option to add `text-overflow: ellipsis` styles:

::Demo{id="truncate"}

## Line clamp

Specify the maximum number of lines with the `lineClamp` option. This option uses [-webkit-line-clamp](https://developer.mozilla.org/en-US/docs/Web/CSS/-webkit-line-clamp)
CSS property ([caniuse](https://caniuse.com/css-line-clamp)). Note that `padding-bottom` cannot be set on the text element:

::Demo{id="lines-configurator"}

Line clamp can also be used with any children (not only strings), for example with [Typography](/core/typography/):

::Demo{id="line-clamp"}

## Inherit styles

Text always applies font-size, font-family and line-height styles,
but in some cases this is not the desired behavior. To force Text to inherit parent
styles, set the `inherit` option. For example, highlight part of [Title](/core/title/):

::Demo{id="inherit"}

## Text wrap

Use the `textWrap` option to control the `text-wrap` CSS property. For example, `balance` evens out
line lengths and `pretty` prevents orphaned words on the last line:

::Demo{id="text-wrap"}

::Polymorphic{defaultElement="p" changeToElement="a" component="Text"}

## span option

Use the `span` option as a shorthand for `component: "span"`:

```ts
import { Text } from "mantine-effect"

const view = (h) =>
  h.div.children(
    Text(h, { span: true }).children("Same as below"),
    Text(h, { component: "span" }).children("Same as above")
  )
```
