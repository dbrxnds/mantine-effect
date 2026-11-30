---
title: Tooltip
description: Renders tooltip at given element on mouse over or other event
group: Overlays
props: Tooltip, TooltipFloating, TooltipGroup
styles: Tooltip
upstream: core/tooltip
source: components/Tooltip.ts
---

## Usage

::Demo{id="usage"}

## Tooltip children

Tooltip requires an element or a component as a single child.
In the port, the `children` option takes the target's builder: any element (`h.button`, `h.span`…) or a
Mantine component's builder (`Button(h)`, `Badge(h)`…). Strings, numbers and lists of nodes are not builders,
so they are a type error instead of a runtime one.

```ts
import type { Html } from "@effect/ui/html"
import { Badge, Tooltip } from "mantine-effect"

const view = <Msg>(h: Html.H<Msg>) => [
  // Native button – ok
  Tooltip(h, { key: "native", label: "OK", children: h.button.children("Native button – ok") }),

  // Mantine component – ok
  Tooltip(h, { key: "badge", label: "OK", children: Badge(h).children("Mantine component – ok") })

  // A raw string, a number or several nodes is not a builder: a type error
]
```

:::Note{tone="port" title="Effect UI"}
`Tooltip` returns the tooltip and its target wrapped in a `display: contents` `<div>`, since a view function
returns one node. Two tooltips under one parent take a `key`.

`Button`, `Badge`, `ActionIcon` and `Avatar` return the builder their `.children(...)` land in (the label),
not their root, so the tooltip's handlers, `id` and `aria-describedby` go on that inner element: the tooltip
opens while the pointer is over the label and is placed against it. `Tooltip` has no `renderRoot`-style hook
that would put them on the root as `HoverCardTarget` and `PopoverTarget` can.
:::

## Tooltip target

The `target` option is an alternative to `children`. Use the `target` option when you do
not render the tooltip target as a child of `Tooltip`.

Example of using the `target` option with an element `id`:

```ts
import type { Html } from "@effect/ui/html"
import { Button, Tooltip } from "mantine-effect"

const view = <Msg>(h: Html.H<Msg>) => [
  Tooltip(h, { opened: true, target: "hover-me", label: "Tooltip over button" }),
  Button(h, { attributes: { root: { id: "hover-me" } } }).children("Button with a tooltip")
]
```

:::Note{tone="port" title="Effect UI"}
Mantine's `target` accepts a selector, an HTML element or a ref, and listens to the target's events. There are no
refs in Effect UI: the port's `target` is the `id` of the element (`"hover-me"`, not `"#hover-me"`), and the
tooltip is only **placed** against it. The port does not attach hover or focus handlers to an element named by
`target`, so such a tooltip opens only with `opened`, and Mantine's "Hover me to see tooltip" demo is not
reproduced here. Pass the target as `children` for a tooltip that opens on hover.
:::

## Hide detached

Use the `hideDetached` option to configure how the tooltip behaves when the target
element is removed from the DOM, hidden with `display: none`, or scrolled out of
the viewport or of a scrollable container that clips it.

By default, `hideDetached` is enabled – the tooltip is hidden with the target element.
You can change this behavior with `hideDetached: false`.

Note that `hideDetached` has no effect on [TooltipFloating](#floating-tooltip) –
it is positioned relative to the mouse pointer rather than to a target element.

To see the difference, try to scroll the root element of the following demo:

::Demo{id="hide-detached"}

:::Note{tone="port" title="Effect UI"}
The tooltip is placed by `@effect/ui-kit`'s positioning, which reports when the target is out of view, so there is
no jsdom caveat and no `env="test"` setting.
:::

## Required ref prop

Mantine requires custom components rendered inside `Tooltip` to support the `ref` prop.

:::Note{tone="port" title="Effect UI"}
There are no refs. The target is the builder passed as `children`: `Tooltip` adds its handlers, an `id` and
`aria-describedby` to it. A custom view function works as a target as long as it returns its root builder:

```ts
import type { Html } from "@effect/ui/html"
import { Tooltip } from "mantine-effect"

const MyComponent = <Msg>(h: Html.H<Msg>) => h.div.children("My component")

// Works correctly – MyComponent returns its root builder
const view = <Msg>(h: Html.H<Msg>) => Tooltip(h, { label: "Works fine", children: MyComponent(h) })
```
:::

## Color

::Demo{id="configurator"}

## Offset

Set the `offset` option to a number to change the tooltip position relative to the target element.
This way you can control the tooltip offset on the main axis only.

::Demo{id="offset"}

To control the offset on both axes, pass an object with `mainAxis` and `crossAxis` properties:

::Demo{id="offset-axis"}

## Arrow

Set the `withArrow` option to add an arrow to the tooltip. The arrow is a `div` element rotated with `transform: rotate(45deg)`.

The `arrowPosition` option determines how the arrow is positioned relative to the target element when `position` is set to `*-start` and `*-end` values on the `Popover` component.
By default, the value is `side` – the arrow is positioned on the side of the target element,
and you can control the arrow offset with the `arrowOffset` option. If you change `arrowPosition` to `center`,
the arrow will be positioned in the center of the target element if it is possible. Note that when `arrowPosition` is set to `center`,
the `arrowOffset` option is ignored.

If you set `arrowPosition` to `merge`, the arrow will form a right triangle merged with the corresponding
corner of the tooltip, and the border radius of that corner will be removed. This mode only works
with `*-start` and `*-end` positions. Note that `arrowOffset` and `arrowRadius` options are ignored
when `arrowPosition` is set to `merge`.

::Demo{id="arrow"}

## Controlled

::Demo{id="controlled"}

:::Note{tone="port" title="Effect UI"}
As in Mantine, a tooltip with `opened` is forced open or closed: hovering the target does not change it. The
Model owns the value. An uncontrolled tooltip keeps its hover state in its own component.
:::

## Change events

Events that trigger the tooltip can be changed with the `events` option; it accepts an object
with the following properties that determine which events will trigger the tooltip:

- `hover` – mouse hover event, `true` by default
- `focus` – focus/blur events excluding clicks on the target element, `false` by default
- `touch` – events for touchscreen devices, `false` by default

```ts
import type { Html } from "@effect/ui/html"
import { Tooltip } from "mantine-effect"

const view = <Msg>(h: Html.H<Msg>) =>
  Tooltip(h, {
    label: "Tooltip",
    events: { hover: true, focus: true, touch: false },
    children: h.button.children("target")
  })
```

## Interactive tooltip

By default, the tooltip closes as soon as the pointer leaves the target element, and the tooltip body ignores pointer events. Set the `interactive` option to keep the tooltip open while the pointer travels from the target to the tooltip and rests over its content.

The `interactive` option satisfies the _hoverable_ condition of [WCAG 2.1 success criterion 1.4.13: Content on Hover or Focus](https://www.w3.org/WAI/WCAG21/Understanding/content-on-hover-or-focus.html), so the pointer can reach the tooltip body without dismissing it, for example to read or select its content.

Do not put interactive or focusable content (links, buttons, inputs) inside a tooltip. Interactive content should be put in a [Popover](/core/popover) instead, which is reachable by mouse, keyboard, and touch.

Note that an interactive tooltip receives pointer events, which means that while it is open, it intercepts clicks and hover events of the elements that it overlaps. The tooltip stops receiving pointer events as soon as it starts closing. The `interactive` option is not supported by `TooltipFloating`, which always follows the mouse.

::Demo{id="interactive"}

## Multiline

To enable multiline mode, set the `multiline` option to enable line breaks and the `w` [style prop](/styles/style-props) to set the tooltip width:

::Demo{id="multiline"}

## Inline

Set the `inline` option to use `Tooltip` with inline elements:

::Demo{id="inline"}

:::Note{tone="port" title="Effect UI"}
`inline` is accepted for API parity. Mantine uses Floating UI's `inline` middleware to place the tooltip against
one line of a wrapped element; `@effect/ui-kit`'s positioning places it against the target's box.
:::

## Change transition

Tooltip is built with the [Transition](/core/transition/) component; it supports the `transitionProps` option:

```ts
import type { Html } from "@effect/ui/html"
import { Button, Tooltip } from "mantine-effect"

const view = <Msg>(h: Html.H<Msg>) =>
  Tooltip(h, {
    label: "Tooltip with custom transition",
    transitionProps: { transition: "skew-up", duration: 300 },
    children: Button(h).children("Button with tooltip")
  })
```

All available premade transitions:

::Demo{id="transitions"}

## Close and open delay

You can delay tooltip open/close events by setting the `openDelay` and `closeDelay` options in ms:

::Demo{id="delay"}

## Tooltip delay group

The `TooltipGroup` component can be used to sync open and close delays for multiple tooltips:

::Demo{id="group"}

## Floating tooltip

`TooltipFloating` component has the same API as the Tooltip component but the tooltip will follow the mouse:

::Demo{id="floating"}

## Accessibility

Tooltip follows the [WAI-ARIA tooltip pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/):

- The tooltip body has `role="tooltip"` attribute
- The target element has `aria-describedby` attribute
- `TooltipFloating` is ignored by screen readers
- Uncontrolled tooltips are dismissed with `Escape` without moving the pointer or focus

By default, Tooltip is not triggered by focus events and thus users who use a screen reader
or navigate with the keyboard will not be able to get tooltip content. Set the `events` option to enable
focus/blur tooltip events:

```ts
import type { Html } from "@effect/ui/html"
import { Button, Tooltip } from "mantine-effect"

// Tooltip will be visible for screen readers
const view = <Msg>(h: Html.H<Msg>) =>
  Tooltip(h, {
    label: "Tooltip",
    events: { hover: true, focus: true, touch: false },
    children: Button(h).children("Button with tooltip")
  })
```

[WCAG 2.1 success criterion 1.4.13: Content on Hover or Focus](https://www.w3.org/WAI/WCAG21/Understanding/content-on-hover-or-focus.html)
additionally requires content that appears on hover to be dismissable, hoverable and persistent.
Tooltip is persistent out of the box and dismissable if its opened state is not controlled
(`Escape` closes it without moving the pointer – if you control the `opened` option, you are responsible
for handling `Escape` yourself). Tooltip is not hoverable by default – set the
[interactive](#interactive-tooltip) option to make the tooltip body hoverable:

```ts
import type { Html } from "@effect/ui/html"
import { Button, Tooltip } from "mantine-effect"

// Tooltip stays open while the pointer is over its content
const view = <Msg>(h: Html.H<Msg>) =>
  Tooltip(h, { label: "Tooltip", interactive: true, children: Button(h).children("Button with tooltip") })
```
