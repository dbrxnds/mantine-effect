---
title: Toggle
description: A toggleable button with active/inactive states
group: Buttons
props: Toggle
styles: Toggle
upstream: core/toggle
source: components/Toggle.ts
---

## Usage

`Toggle` is a button that can be toggled between active and inactive states.
It is a polymorphic component and can be rendered as any element.

::Demo{id="usage"}

## Controlled and uncontrolled

Set `active` from your component's Model, and `onChange`, a function from the requested state to a message, to change it.

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Toggle } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ToggledActive: { active: Schema.Boolean } })

const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ active: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ active: false }),
  update: ($, { active }) => $.evolve({ active }),
  view: (h, model) =>
    Toggle(h, { active: model.active, onChange: (active) => Msg.ToggledActive({ active }) })
})
```

:::Note{tone="port" title="Effect UI"}
`Toggle` is controlled only: the Model owns `active`. Mantine's uncontrolled `defaultActive` isn't ported, and `onActiveChange` is `onChange`. Without `onChange`, a press sends `onPress`.
:::

## Auto contrast

Set the `autoContrast` option to automatically adjust icon color based on the active toggle
background color, for example with `variant: "filled"` and light colors.

::Demo{id="auto-contrast"}

## Auto width

By default, `Toggle` renders as a square button. Set `autoWidth` to allow
the width to adjust to content.

::Demo{id="auto-width"}

## Configurator

::Demo{id="configurator"}

## Accessibility

`Toggle` renders a `button` element with `aria-pressed` attribute that reflects the active state.
When using icon-only toggles, provide an `aria-label` option so that screen readers can
announce the button purpose.

When `Toggle` is rendered as a non-button element (for example, `component: "a"`), the `disabled` option
sets `aria-disabled`, removes the element from the tab order and prevents clicks.
