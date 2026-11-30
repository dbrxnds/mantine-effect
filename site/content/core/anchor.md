---
title: Anchor
description: Display link with theme styles
group: Navigation
props: Anchor
styles: Anchor
upstream: core/anchor
source: components/Anchor.ts
---

## Usage

::Demo{id="usage"}

## Underline

Use the `underline` option to configure the `text-decoration` property. It accepts the following values:

- `always` - link is always underlined
- `hover` - link is underlined on hover
- `never` - link is never underlined
- `not-hover` - link is underlined when not hovered

::Demo{id="decoration"}

You can also configure the `underline` option for all `Anchor` components with [default props](/theming/default-props):

```ts
import { createMantine } from "mantine-effect"

const { Anchor } = createMantine({
  components: {
    Anchor: { defaultProps: { underline: "always" } }
  }
})
```

## Text props

The `Anchor` component supports all [Text](/core/text) component options.
For example, you can use the gradient variant:

::Demo{id="text-props"}

::Polymorphic{component="Anchor" defaultElement="a" changeToElement="button" withNext="true"}

:::Note{tone="port" title="Effect UI"}
`Anchor`'s `component` option takes a tag name (`component: "button"`), as `Text`'s does, not an element builder, and `Anchor` has no `renderRoot`. Add attributes and events to the builder it returns: `Anchor(h, { component: "button" }).on("click", message)`.
:::

::GetElementRef{component="Anchor" refType="a"}
