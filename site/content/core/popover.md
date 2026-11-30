---
title: Popover
description: Display popover section relative to given target element
group: Overlays
props: Popover
styles: Popover
upstream: core/popover
source: components/Popover.ts
---

## Usage

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
`Popover` is controlled: your Model owns `opened`, and `onChange` maps each request (a press on the target, Escape, a press outside) to your message. Mantine's uncontrolled mode and `defaultOpened` are not ported. The target and the dropdown are parts handed to `children`: `PopoverTarget(popover, element)` and `PopoverDropdown(popover)`.
:::

## Controlled

You can control the Popover state with the `opened` and `onChange` options:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Popover, PopoverDropdown, PopoverTarget } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ RequestedOpenPopover: {}, RequestedClosePopover: {} })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ opened: false }),
  update: ($, message) =>
    Msg.match(message, {
      RequestedOpenPopover: () => $.evolve({ opened: true }),
      RequestedClosePopover: () => $.evolve({ opened: false })
    }),
  view: (h, model) =>
    Popover(h, {
      opened: model.opened,
      onChange: (opened) => opened ? Msg.RequestedOpenPopover() : Msg.RequestedClosePopover(),
      children: (popover) => [
        Button(h, { renderRoot: (root) => PopoverTarget(popover, root) }).children("Toggle popover"),
        PopoverDropdown(popover).children("Dropdown")
      ]
    })
})
```

Controlled example with mouse events:

::Demo{id="hover"}

## Focus trap

If you need to use interactive elements (inputs, buttons, etc.) inside `PopoverDropdown`, set the `trapFocus` option:

::Demo{id="form"}

## Inline elements

Enable the `inline` middleware to use `Popover` with inline elements:

::Demo{id="inline"}

:::Note{tone="port" title="Effect UI"}
The port places the dropdown with `@effect/ui-kit`'s positioning, which has no equivalent of Floating UI's `inline` middleware. `middlewares.inline` is accepted for API parity, and the dropdown is placed against the target's bounding box. For a target that wraps over several lines, that box spans all of them.
:::

## Same width

Set the `width: "target"` option to make the Popover dropdown take the same width as the target element:

::Demo{id="same-width"}

## offset

Set the `offset` option to a number to change the dropdown position relative to the target element.
This way you can control the dropdown offset on the main axis only.

::Demo{id="offset"}

To control offset on both axes, pass an object with `mainAxis` and `crossAxis` properties:

::Demo{id="offset-axis"}

## Middlewares

You can enable or disable [Floating UI](https://floating-ui.com/) middlewares with the
`middlewares` option:

- [shift](https://floating-ui.com/docs/shift) middleware shifts the dropdown to keep it in view. It is enabled by default.
- [flip](https://floating-ui.com/docs/flip) middleware changes the placement of the dropdown to keep it in view. It is enabled by default.
- [inline](https://floating-ui.com/docs/inline) middleware improves positioning for inline reference elements that span over multiple lines. It is disabled by default.
- [size](https://floating-ui.com/docs/size) middleware manipulates the dropdown size. It is disabled by default.

Example of turning off `shift` and `flip` middlewares:

```ts
import { Popover } from "mantine-effect"

const view = (h, model) =>
  Popover(h, {
    opened: model.opened,
    middlewares: { flip: false, shift: false },
    position: "bottom",
    children: (popover) => [/* Popover content */]
  })
```

:::Note{tone="port" title="Effect UI"}
There is no Floating UI in the port: the middlewares map to `@effect/ui-kit`'s collision avoidance. `flip` flips the dropdown to the other side, `shift` shifts it along the edge, and `size` limits the dropdown's `max-width` and `max-height` to the space the kit measures. `inline` has no kit equivalent.
:::

## Customize middleware options

To customize [Floating UI](https://floating-ui.com/) middleware options, pass them as
an object to the `middlewares` option. For example, to change the [shift](https://floating-ui.com/docs/shift)
middleware padding to `20px`, use the following configuration:

```ts
import { Popover } from "mantine-effect"

const view = (h, model) =>
  Popover(h, {
    opened: model.opened,
    middlewares: { shift: { padding: 20 } },
    position: "bottom",
    children: (popover) => [/* Popover content */]
  })
```

:::Note{tone="port" title="Effect UI"}
`shift` and `flip` take a `padding`, which becomes the kit's collision padding. Floating UI's other middleware options don't exist in the port.
:::

## Dropdown arrow

Set the `withArrow` option to add an arrow to the dropdown. The arrow is a `div` element rotated with `transform: rotate(45deg)`.

The `arrowPosition` option determines how the arrow is positioned relative to the target element when `position` is set to `*-start` and `*-end` values on the `Popover` component.
When it is `center`, the arrow is positioned in the center of the target element if it is possible.

If you change `arrowPosition` to `side`, then the arrow will be positioned on the side of the target element,
and you will be able to control the arrow offset with the `arrowOffset` option. Note that when `arrowPosition` is set to `center`,
the `arrowOffset` option is ignored.

::Demo{id="arrow"}

:::Note{tone="port" title="Effect UI"}
As in Mantine's source, the default `arrowPosition` is `side` and the default `arrowOffset` is `5`. The printed code compares against these defaults, so it shows `arrowPosition: "center"` when you pick `center`.
:::

## With overlay

Set the `withOverlay` option to add an overlay behind the dropdown. You can pass additional
configuration to the [Overlay](/core/overlay/) component with the `overlayProps` option:

::Demo{id="overlay"}

## Hide detached

Use the `hideDetached` option to configure how the dropdown behaves when the target
element is hidden with styles (`display: none`, `visibility: hidden`, etc.),
removed from the DOM, or when the target element is scrolled out of the viewport.

By default, `hideDetached` is enabled – the dropdown is hidden with the target element.
You can change this behavior with `hideDetached: false`. To see the difference, try to scroll
the root element of the following demo:

::Demo{id="hide-detached"}

## Disabled

Set the `disabled` option to prevent `PopoverDropdown` from rendering:

::Demo{id="disabled"}

:::Note{tone="port" title="Effect UI"}
Mantine shows this demo as a configurator. A configurator here draws a stateless view, and a popover needs its `opened` in a Model to open, so this demo is a component with its own `Disabled` switch.
:::

## Click outside

By default, `Popover` asks to close when you click outside of the dropdown. To disable this behavior, set `closeOnClickOutside: false`.

If an element outside of the popover stops propagation of the event, the popover does not close when that element is clicked.
Mantine's `clickOutsideCapture` option registers listeners in the capture phase to close the popover in this case as well.

Mantine's `clickOutsideEvents` option configures the events that are used for click-outside detection.
By default, `Popover` listens to `mousedown` and `touchstart` events, and it can be changed to any other
events, for example, `mouseup` and `touchend`.

:::Note{tone="port" title="Effect UI"}
The port has no `clickOutsideEvents` or `clickOutsideCapture` options, so Mantine's `clickOutsideEvents` demo isn't shown. Outside presses are detected by `@effect/ui-kit`'s dismissal, which reports them to `onChange` (or `onDismiss`). `closeOnClickOutside: false` drops those requests.
:::

## onDismiss

If you need to control the opened state, but still want to close the popover on outside clicks
and escape key presses, use the `onDismiss` option:

```ts
import { Button, Popover, PopoverDropdown, PopoverTarget } from "mantine-effect"

const view = (h, model) =>
  Popover(h, {
    opened: model.opened,
    onDismiss: Msg.DismissedPopover(),
    children: (popover) => [
      Button(h, { onPress: Msg.ClickedToggle(), renderRoot: (root) => PopoverTarget(popover, root) })
        .children("Toggle popover"),
      PopoverDropdown(popover).children("Dropdown")
    ]
  })
```

:::Note{tone="port" title="Effect UI"}
`onDismiss` is a message. When it is given, Escape and an outside press send it instead of `onChange(false)`: one event sends one message, where Mantine calls both callbacks.
:::

## Initial focus

Mantine's Popover uses the [FocusTrap](/core/focus-trap/) component to manage focus,
and the `data-autofocus` attribute marks the element that should receive initial focus.

:::Note{tone="port" title="Effect UI"}
The port's Popover manages focus with `@effect/ui-kit`'s `Popover`, not `FocusTrap`. With `trapFocus`, it gives the initial focus to the first element with the `autofocus` attribute (or else the first element Tab reaches), and doesn't read `data-autofocus`. Mark the element with `autofocus`:
:::

```ts
import { Popover, PopoverDropdown, PopoverTarget } from "mantine-effect"

const view = (h, model) =>
  Popover(h, {
    opened: model.opened,
    onChange: (opened) => opened ? Msg.RequestedOpenPopover() : Msg.RequestedClosePopover(),
    trapFocus: true,
    children: (popover) => [
      PopoverTarget(popover, h.button.attr("type", "button").children("Target")),
      PopoverDropdown(popover).children(
        h.input,
        h.input.attr("autofocus", ""),
        h.input
      )
    ]
  })
```

::TargetComponent{component="Popover"}

## Context menu

Use `PopoverContextMenu` to open the dropdown at the cursor position on right-click.
It replaces `PopoverTarget` and takes the element that should respond to the `contextmenu`
event – the browser's default context menu is suppressed, and `PopoverDropdown` is positioned
at the cursor. Right-clicking again repositions the dropdown to the new coordinates.
`PopoverDropdown` can contain any content. Set `disabled` to restore the browser's default
context menu:

::Demo{id="context-menu"}

### Touch devices

On touch devices (most notably iOS Safari, which does not fire the `contextmenu` event),
the dropdown is opened with a long-press instead. Mantine's `longPressDelay` option controls
how long the element must be pressed before the dropdown opens, `500`ms by default. To
prevent the native text-selection callout from appearing under the dropdown on touch
devices, `PopoverContextMenu` disables text selection (`user-select: none`) on the wrapped
element.

:::Note{tone="port" title="Effect UI"}
`PopoverContextMenu` takes only `disabled`: the long press always waits `500`ms, as `longPressDelay` isn't an option of the port yet.
:::

## Nested popovers

In Mantine, nested popovers require children rendering without [Portal](/core/portal/), or outside
clicks inside the nested dropdown close all popovers. The port has no portals: every dropdown opens in
the browser's top layer, and `@effect/ui-kit`'s dismissal knows which popups are nested, so a
[Select](/core/select/) inside a popover needs no extra options:

::Demo{id="portal-children"}

:::Note{tone="port" title="Effect UI"}
`comboboxProps.withinPortal` and `popoverProps.withinPortal` don't exist in the port. Mantine's demo also has a `DatePickerInput` from `@mantine/dates`, which isn't ported.
:::

## Accessibility

Popover follows [WAI-ARIA recommendations](https://www.w3.org/TR/wai-aria-practices-1.2/#dialog_modal):

- Dropdown element has `role="dialog"` and `aria-labelledby="target-id"` attributes
- Target element has `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls="dropdown-id"` attributes

A Popover's target will be accessible only when it is a `button` element or a component that renders it ([Button](/core/button/), [ActionIcon](/core/action-icon/), etc.).
Other elements will not support `Space` and `Enter` key presses.

## Keyboard interactions

| Key | Description | Condition |
| --- | --- | --- |
| `Escape` | Closes dropdown | Focus within dropdown |
| `Space/Enter` | Opens/closes dropdown | Focus on target element |
