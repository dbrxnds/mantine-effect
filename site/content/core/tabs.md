---
title: Tabs
description: Switch between different views
group: Navigation
props: Tabs, TabsList, TabsTab, TabsPanel
styles: Tabs
upstream: core/tabs
source: components/Tabs.ts
---

## Usage

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
`Tabs.List`, `Tabs.Tab` and `Tabs.Panel` are parts: the `view` closure gets `tabs.list(options)`, `tabs.tab(options)` and `tabs.panel(options)`. `tabs.tab` returns the builder of the tab's label, so `.children(...)` lands in it. Parts take `className`, `style` and `mod` rather than style props, so the demos write Mantine's `pt="xs"` on a panel as `style: { paddingTop: "var(--mantine-spacing-xs)" }`. Two Tabs under one parent need a `key`.
:::

## Controlled Tabs

To control the Tabs state, use the `value` and `onChange` options:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Tabs } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ SelectedTab: { value: Schema.NullOr(Schema.String) } })

const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ activeTab: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ activeTab: "first" }),
  update: ($, { value }) => $.evolve({ activeTab: value }),
  view: (h, model) =>
    Tabs(h, {
      value: model.activeTab,
      onChange: (value) => Msg.SelectedTab({ value }),
      view: (tabs) => [
        tabs.list().children(
          tabs.tab({ value: "first" }).children("First tab"),
          tabs.tab({ value: "second" }).children("Second tab")
        ),
        tabs.panel({ value: "first" }).children("First panel"),
        tabs.panel({ value: "second" }).children("Second panel")
      ]
    })
})
```

## Uncontrolled Tabs

:::Note{tone="port" title="Effect UI"}
Mantine's uncontrolled `defaultValue` isn't ported: the active tab is always a value of your Model, as in the controlled example above. Start the Model with the tab that should be active.
:::

## Change colors

To change the colors of all tabs, set `color` on the `Tabs` component; to change the color of an individual tab,
set `color` on `tabs.tab`.

::Demo{id="colors"}

## Tabs position

::Demo{id="position"}

To display a tab on the opposite side, set `margin-left: auto` with the tab's `style` option or with `className`:

::Demo{id="pull"}

## Inverted tabs

To make tabs inverted, place the panels before the list and add the `inverted` option to the `Tabs` component:

::Demo{id="inverted"}

## Vertical tabs placement

To change the placement of `Tabs.List` in vertical orientation, set the `placement` option:

::Demo{id="placement"}

## Custom variants

Example of custom variant with [FloatingIndicator](/core/floating-indicator):

::Demo{id="floating-indicator-tabs"}

## Disabled tabs

Set the `disabled` option on `tabs.tab` to disable a tab.
Disabled tabs cannot be activated with the mouse or keyboard, and they will be skipped when the user navigates with arrow keys:

::Demo{id="disabled"}

## Activation mode

By default, tabs are activated when the user presses arrow keys or Home/End keys.
To disable that, set `activateTabWithKeyboard: false` on the `Tabs` component:

::Demo{id="keyboard-activation"}

## Tab deactivation

By default, the active tab cannot be deactivated. To allow that, set `allowTabDeactivation` on the `Tabs` component:

::Demo{id="deactivate"}

## Unmount inactive tabs

By default, inactive panels stay mounted; to unmount inactive tabs, set `keepMounted: false` on Tabs.
This is useful when you want to render components that impact performance inside a panel. Note that
components that are rendered inside a panel will reset their state on each mount (tab change).

```ts
// Second tab panel will be mounted only when the user activates the second tab
Tabs(h, {
  keepMounted: false,
  value: model.activeTab,
  onChange: (value) => Msg.SelectedTab({ value }),
  view: (tabs) => [
    tabs.list().children(
      tabs.tab({ value: "first" }).children("First tab"),
      tabs.tab({ value: "second" }).children("Second tab")
    ),
    tabs.panel({ value: "first" }).children("First panel"),
    tabs.panel({ value: "second" }).children("Second panel")
  ]
})
```

:::Note{tone="port" title="Effect UI"}
With `keepMounted` (the default) an inactive panel keeps its content in the page, hidden with `display: none`, where Mantine wraps it in React's `<Activity>`, which leaves it out of server HTML.
:::

## Get tab control ref

:::Note{tone="port" title="Effect UI"}
There are no refs in Effect UI. Work that needs a tab's node is a mount on an element you render around the `Tabs`. A tab's button has the id `<Tabs id>-tab-<value>`, so set the Tabs' `id` to find it.
:::

## Tab as a link

Mantine renders `Tabs.Tab` as an `a` element with its `renderRoot` or `component` prop, for native link behavior: right-click to open in a new tab, middle-click, and `href` for crawlers and accessibility.

:::Note{tone="port" title="Effect UI"}
The port's `tabs.tab` has no `component` or `renderRoot` option yet: a tab is always a `button`. To navigate on a tab change, keep the active tab in the route and push the new route from `update` when `onChange`'s message arrives, as below.
:::

## Usage with a router

Mantine's examples here are for react-router, the Next.js Pages Router and the Next.js App Router. In Effect UI, the active tab is part of the route: read it from the route in the view, and navigate in `update`:

```ts
// The route `/tabs/:tabValue` gives the page its `tabValue`
Tabs(h, {
  value: route.params.tabValue,
  onChange: (value) => Msg.SelectedTab({ value }),
  view: (tabs) =>
    tabs.list().children(
      tabs.tab({ value: "first" }).children("First tab"),
      tabs.tab({ value: "second" }).children("Second tab")
    )
})

// In update: SelectedTab pushes the route `/tabs/${value}` with the Router
```

::StylesApiSelectors{component="Tabs"}

::Demo{id="styles-api"}

Example of Styles API usage to customize tab styles:

::Demo{id="customize"}

## Example with Scroller component

Use [Scroller](/core/scroller) component to make the tabs list scrollable when there are too many tabs to fit in the available space:

::Demo{id="scroller"}

## Accessibility

The Tabs component follows [WAI-ARIA recommendations](https://www.w3.org/TR/wai-aria-practices/examples/tabs/tabs-2/tabs.html) on accessibility.

### Tabs as links

When a tab is rendered as a link (`<a>` tag), the `role="tab"` attribute overrides
the implicit link role. Screen readers will announce the element as a "tab", not a "link".
This is the expected behavior per the WAI-ARIA specification.

When using tabs as navigation links without panels, the `aria-controls` attribute
on each tab references a panel element that does not exist in the DOM. This is a minor
accessibility consideration – most screen readers handle this gracefully.

If you use a tab without text content, for example, only with an icon, then
use the [VisuallyHidden](/core/visually-hidden) component:

```ts
import { Tabs, VisuallyHidden } from "mantine-effect"
import { CoinIcon } from "#icons"

tabs.list().children(
  // The tab is labelled by its children
  tabs.tab({ value: "chat" }).children("Chat"),

  // VisuallyHidden labels a tab with only an icon
  tabs.tab({ value: "money", leftSection: CoinIcon(h, { size: 14 }) }).children(
    VisuallyHidden(h).children("Get money")
  )
)
```

:::Note{tone="port" title="Effect UI"}
`tabs.tab` has no option for the button's own attributes, and what you chain on it lands on the label, so Mantine's `aria-label` on a tab can't be set: use `VisuallyHidden`.
:::

To set the tabs list label, set `aria-label` on the list; it will be announced by screen reader:

```ts
// The list's aria-label is announced when a tab is focused for the first time
tabs.list().attr("aria-label", "Chats").children(
  tabs.tab({ value: "recent" }).children("Most recent"),
  tabs.tab({ value: "unanswered" }).children("Unanswered"),
  tabs.tab({ value: "archived" }).children("Archived")
)
```

## Keyboard interactions

| Key | Description | Condition |
| --- | --- | --- |
| ArrowRight | Focuses and activates next tab that is not disabled | `orientation: "horizontal"` |
| ArrowLeft | Focuses and activates previous tab that is not disabled | `orientation: "horizontal"` |
| ArrowDown | Focuses and activates next tab that is not disabled | `orientation: "vertical"` |
| ArrowUp | Focuses and activates previous tab that is not disabled | `orientation: "vertical"` |
| Home | Focuses and activates first tab | |
| End | Focuses and activates last tab | |
