---
title: HoverCard
description: Display popover section when target element is hovered
group: Overlays
props: HoverCard, HoverCardGroup
styles: HoverCard
upstream: core/hover-card
source: components/HoverCard.ts
---

## Usage

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
`HoverCard.Target` and `HoverCard.Dropdown` are `HoverCardTarget` and `HoverCardDropdown`, parts of the context
`HoverCard` hands to its `children` function. `HoverCardTarget` takes the target's builder. A Mantine component
whose builder is its label (`Button`, `Avatar`…) puts the target on its root with `renderRoot`:
`Button(h, { renderRoot: (root) => HoverCardTarget(hoverCard, root) })`.

Mantine's HoverCard is uncontrolled: its open state lives in the HoverCard's own component, and `onOpen`,
`onClose` and `onDismiss` report it to the Model. Two hover cards under one parent take a `key`.
:::

## Delays

Set open and close delays in ms with the `openDelay` and `closeDelay` options:

::Demo{id="delay"}

## HoverCard delay group

Use the `HoverCardGroup` component to sync open and close delays of multiple `HoverCard` components:

::Demo{id="group"}

## Activation events

The `events` option determines which interactions open the dropdown. Fields that are not specified
keep their default values, for example `events: { focus: false }` disables focus activation
and leaves hover activation enabled:

| Field | Default | Description |
| --- | --- | --- |
| `hover` | `true` | Dropdown is opened when the target is hovered with a mouse |
| `focus` | `true` | Dropdown is opened when the target is focused with the keyboard |
| `touch` | `false` | Dropdown is opened when the target is tapped on a touch device, requires `hover` to be enabled |

Focus activation uses [:focus-visible](https://developer.mozilla.org/en-US/docs/Web/CSS/:focus-visible)
semantics: the dropdown is opened when the target is focused with the keyboard, but not when it
is focused by a mouse click.

`touch` is disabled by default because there is no hover on touch devices – the first tap would
open the dropdown instead of activating the target. Enable it only if the target does not have its
own tap action. `touch` extends hover activation, it has no effect if `hover` is disabled.

::Demo{id="events"}

## Keyboard interactions

| Key | Description |
| --- | --- |
| Tab | Moves focus to the target, opens the dropdown if `events.focus` is enabled |
| Escape | Closes the dropdown, can be disabled with `closeOnEscape: false` |

The dropdown is also closed when the user presses outside of the target and the dropdown
(`pointerdown` event), set `closeOnClickOutside: false` to disable this behavior. Note that the
`clickOutsideEvents` option is not supported by `HoverCard`: outside press is always detected with
the `pointerdown` event.

::Demo{id="keyboard"}

## Interactive dropdown

By default, the dropdown is closed as soon as the pointer leaves the target: if there is a gap
between the target and the dropdown, or if the pointer travels diagonally over unrelated elements,
the dropdown closes before the pointer reaches it.

Set the `interactive` option to keep the dropdown open while the pointer travels toward it. It is
required by [WCAG 1.4.13](https://www.w3.org/WAI/WCAG21/Understanding/content-on-hover-or-focus.html)
if the dropdown contains interactive content. Note that an interactive dropdown intercepts pointer
events of the content it overlaps:

::Demo{id="interactive"}

:::Note{tone="port" title="Effect UI"}
Mantine uses Floating UI's `safePolygon` for `interactive`. The port pads the dropdown's positioner over the gap
between the target and the dropdown, so the pointer crosses the gap without leaving.
:::

## With interactive elements

`HoverCard` is displayed only when the mouse is over the target element or dropdown.
You can use anchors and buttons within dropdowns, using inputs is not recommended:

::Demo{id="profile"}

## Dropdown role

The `role` option controls the accessible relation between the target and the dropdown:

| Value | Target attributes | Dropdown attributes |
| --- | --- | --- |
| `dialog` (default) | `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls` | `role="dialog"`, `aria-labelledby` |
| `tooltip` | `aria-describedby` | `role="tooltip"` |

Use `role: "tooltip"` if the dropdown contains only descriptive content – its content is then
announced by screen readers as the description of the target.

Keep the default `role: "dialog"` if the dropdown contains headings, links, buttons or any other
content that is not a plain description of the target.

::Demo{id="role"}

::TargetComponent{component="HoverCard"}

## Accessibility

`HoverCard` can be opened with a mouse and with the keyboard, and is announced by screen readers:

- The target is focusable if it is an interactive element (a button or a link). If the target is
  not interactive, add `tabindex="0"` to it to make it reachable with the keyboard.
- Focusing the target with the keyboard opens the dropdown, `Escape` and a press outside of the
  target and the dropdown close it.
- `onDismiss` is sent when the dropdown is closed with `Escape` key or with a press outside of
  the target and the dropdown.
- `aria-haspopup`, `aria-expanded`, `aria-controls` and `aria-describedby` attributes are managed
  by the component, see the [Dropdown role](#dropdown-role) section.
- The `returnFocus` option is ignored while focus activation is enabled (`events.focus`, the
  default): focus is already on the target when the dropdown is opened with the keyboard, and
  returning it after the target was blurred would trap keyboard users on the target. `Escape`
  pressed inside the dropdown always returns focus to the target.

### Limitations

The dropdown is rendered in the top layer, it is not a part of the tab order of the page. Keyboard
users can open, read and dismiss the dropdown, but **cannot move focus into it** – links and buttons
inside the dropdown are not reachable with the keyboard.

If the dropdown contains interactive content, that content must also be available elsewhere on the
page. HoverCard has no `trapFocus` option: focus cannot be moved into the dropdown in the first place,
and trapping focus in a hover-triggered element strands keyboard users.

:::Note{tone="port" title="Effect UI"}
There is no portal, so there is no `withinPortal: false` mode in which `Tab` reaches the dropdown: the
dropdown is always in the top layer.
:::

Hover and focus activations do not coordinate: if the pointer leaves the target while the target is
focused with the keyboard, the dropdown is closed after `closeDelay` and is not reopened until the
target is blurred and focused again.
