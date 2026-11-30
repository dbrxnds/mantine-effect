---
title: Spoiler
description: Hide long sections of content under a spoiler
group: Data display
props: Spoiler
styles: Spoiler
upstream: core/spoiler
source: components/Spoiler.ts
---

## Usage

Use `Spoiler` to hide a long section of content.
Set the `maxHeight` option to control the point at which content will be hidden under the spoiler and the show/hide control appears.
If the content height is less than `maxHeight`, the spoiler will just render children.

`hideLabel` and `showLabel` options are required – they are used as the spoiler toggle button label in the corresponding state.

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
The caller's Model owns `expanded`; the control sends `onExpandedChange(expanded)`. Mantine's uncontrolled
`defaultExpanded` isn't ported. The content is the `children` option rather than `.children(…)`, because the
spoiler measures it with a small child component. Two spoilers under one parent need a `key`.
:::

## Control expanded state

To control the expanded state, use `expanded` and `onExpandedChange` options. Note that the
`expanded` option does not have any effect on spoiler visuals if the content height
is less than the given `maxHeight`.

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Spoiler } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ToggledSpoiler: { expanded: Schema.Boolean } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ expanded: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ expanded: false }),
  update: { ToggledSpoiler: ($, { expanded }) => $.evolve({ expanded }) },
  view: (h, model) =>
    Spoiler(h, {
      showLabel: "Show more",
      hideLabel: "Hide details",
      expanded: model.expanded,
      onExpandedChange: (expanded) => Msg.ToggledSpoiler({ expanded }),
      children: content // Spoiler content
    })
})
```

## Subscribe to expanded state changes

Use `onExpandedChange` to subscribe to expanded state changes: it maps the requested state to your message,
and `update` decides what it means:

```ts
Spoiler(h, {
  showLabel: "Show more",
  hideLabel: "Hide details",
  expanded: model.expanded,
  onExpandedChange: (expanded) => Msg.ToggledSpoiler({ expanded }),
  children: content // Spoiler content
})
```

## Transition duration

Control the transition duration by setting the `transitionDuration` option (transition-duration CSS property in ms).
To disable animations, set `transitionDuration: 0`:

::Demo{id="transitions"}

## Get control ref

:::Note{tone="port" title="Effect UI"}
Mantine's `controlRef` is a React ref and isn't ported. To reach the control element, give the spoiler an `id`:
the control is the `button` inside the root with that `id`, and its `aria-controls` names the content region
(`<id>-region`). Extra attributes go on the control with `attributes: { control: { … } }`.
:::

## Accessibility

The Spoiler component implements proper ARIA attributes for screen reader support:

- Toggle button has `aria-expanded` indicating the expanded/collapsed state
- Content region has `role="region"` and is associated with the button via `aria-controls`
- Keyboard support: Space or Enter key toggles the spoiler when the button is focused

### Best practices for label text

Provide descriptive labels for `showLabel` and `hideLabel` options that clearly indicate the action:

```ts
// Good - clear, descriptive labels
Spoiler(h, { showLabel: "Show full article", hideLabel: "Hide article", … })
Spoiler(h, { showLabel: "Expand details", hideLabel: "Collapse details", … })

// Avoid vague labels
Spoiler(h, { showLabel: "More", hideLabel: "Less", … })
Spoiler(h, { showLabel: "...", hideLabel: "...", … })
```

### Custom accessibility labels

If your button labels don't clearly describe the action for screen reader users, use the `showAriaLabel` and `hideAriaLabel` options to provide custom ARIA labels:

```ts
Spoiler(h, {
  showLabel: "👁️",
  hideLabel: "👁️",
  showAriaLabel: "Show discussion comments",
  hideAriaLabel: "Hide discussion comments",
  expanded: model.expanded,
  onExpandedChange: (expanded) => Msg.ToggledComments({ expanded }),
  children: comments // Comments content
})
```
