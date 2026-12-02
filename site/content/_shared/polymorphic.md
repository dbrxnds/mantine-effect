## Polymorphic component

`{{component}}` is a [polymorphic component](https://mantine.dev/guides/polymorphic/): its default root element is `{{defaultElement}}`, but it can be changed to any other element with the `component` option, which takes a tag name:

```ts
import { {{component}} } from "mantine-effect"

const view = (h) => {{component}}(h, { component: "{{changeToElement}}" })
```

Attributes of the new element (an `href` for a link, a `type` for a button…) go on the root with the `attributes` option:

```ts
{{component}}(h, { component: "{{changeToElement}}", attributes: { root: { "data-tracking": "{{component}}" } } })
```

:::Note{tone="port" title="Effect UI"}
When the Props tab types `component` as `PolymorphicComponent`, `{{component}}` also takes an element builder with its own attributes and events (`component: h.a.attr("href", "/")`, or a kit part), and `renderRoot`, which gets the styled root builder and returns the element to render (`renderRoot: (root) => PopoverTarget(popover, root)`). This is the port's form of Mantine's `component={Link}` and `renderRoot`.

The options of a polymorphic component don't include the attributes of the default element, as Mantine's props don't. Pass element attributes with `attributes: { root: { … } }`, or on the builder you give `component`.
:::
