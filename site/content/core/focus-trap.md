---
title: FocusTrap
description: Trap focus at child node
group: Miscellaneous
props: FocusTrap
upstream: core/focus-trap
source: components/FocusTrap.ts
---

## Usage

FocusTrap is a component implementation of the [use-focus-trap](https://mantine.dev/hooks/use-focus-trap/) hook.
It is used in all Mantine components that require focus trap ([Modal](/core/modal/), [DatePicker](https://mantine.dev/dates/date-picker/), [Popover](/core/popover/), etc.).

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
Mantine's `FocusTrap` clones its single child with a ref. The port's `FocusTrap(h, { active, children })` takes the child's element builder, puts a mount on it and returns it, so it adds no element. An element takes one mount, so the child must not have a mount of its own. Mounts run only in the browser.

The port's [Modal](/core/modal/), [Drawer](/core/drawer/) and [Popover](/core/popover/) don't use `FocusTrap`: their focus is managed by `@effect/ui-kit`'s `Dialog` and `Popover`.
:::

## Initial focus

To define the element that will receive initial focus, set the `data-autofocus` attribute:

::Demo{id="initial"}

## FocusTrapInitialFocus

`FocusTrapInitialFocus` is a special component that adds a visually hidden
element which will receive the focus when the focus trap is activated.
Once `FocusTrapInitialFocus` loses focus, it is removed from the tab order.

For example, it is useful if you do not want to focus any elements inside the [Modal](/core/modal/) when it is opened:

::Demo{id="initial-focus-trap"}

:::Note{tone="port" title="Effect UI"}
The port's `Modal` doesn't use `FocusTrap`: its focus is `@effect/ui-kit`'s `Dialog`, which gives the initial focus to the first element with the `autofocus` attribute, and doesn't read `data-autofocus`. `FocusTrapInitialFocus` only writes `data-autofocus`, so inside a `Modal`, `Drawer` or `Popover` add `autofocus` to it, as the demo does (`FocusTrapInitialFocus(h).attr("autofocus", "")`), and mark a field with `attrs: { autofocus: "" }` instead of `data-autofocus`. Without it, the modal focuses its close button.
:::

## Focus trapping logic

- Focus is trapped within the child node if the `active` option is `true`
- When the FocusTrap component is mounted or when the `active` option changes from `false` to `true`, the first element with the `data-autofocus` attribute is focused
- If there are no elements with the `data-autofocus` attribute, then the first element that supports keyboard interaction is focused
- If the target element does not have focusable elements or does not take a mount, then the focus trap will not work
- Trap stops working when an element outside of the `FocusTrap` child is focused
