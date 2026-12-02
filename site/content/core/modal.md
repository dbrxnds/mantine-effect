---
title: Modal
description: An accessible overlay dialog
group: Overlays
props: Modal, ModalRoot
styles: Modal
upstream: core/modal
source: components/Modal.ts
---

## Usage

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
The Model owns `opened`. `onClose` is the message `Modal` sends when it asks to close (the close button,
`Escape` or a click on the overlay); `update` decides whether it closes. The body is the `children` option,
since `Modal` returns the kit dialog's component node rather than a builder.
:::

## Center modal vertically

::Demo{id="centered"}

## Remove header

To remove the header, set `withCloseButton: false`:

::Demo{id="header"}

## Change size

You can change the modal width by setting the `size` option to a predefined size or any valid width, for example, `55%` or `50rem`.
The `Modal` width cannot exceed `100vw`.

::Demo{id="sizes"}

## Size auto

`Modal` with `size: "auto"` will have width that fits its content:

::Demo{id="size-auto"}

## Fullscreen

A fullscreen modal will take the entire screen. It is usually better to change the transition to `fade`
when the `fullScreen` option is set:

::Demo{id="full-screen"}

To switch Modal to fullscreen on devices with small screens only, follow a media query in the Model, as
Mantine's [use-media-query](https://mantine.dev/hooks/use-media-query/) hook does. The `size` option is ignored if the `fullScreen` option is set:

::Demo{id="full-screen-mobile"}

:::Note{tone="port" title="Effect UI"}
There is no `useMediaQuery` hook: `HtmlSubscription.onMediaQuery` from `@effect/ui/html` sends the query's
`matches` when it starts and on each change, and the Model keeps it. The server never runs Subscriptions,
so `init` picks the value of the first render.
:::

## Customize overlay

`Modal` uses the [Overlay](/core/overlay/) component. You can set any options that [Overlay](/core/overlay/)
supports with `overlayProps`:

::Demo{id="overlay"}

## Modal with scroll

::Demo{id="overflow"}

## Usage with ScrollArea

::Demo{id="scrollarea"}

:::Note{tone="port" title="Effect UI"}
`scrollAreaComponent` is a function given the content's `style` and `children`, and returns what wraps them:
`({ style, children }) => ScrollAreaAutosize(h, { style, children })` is Mantine's `scrollAreaComponent={ScrollArea.Autosize}`.
:::

## Change offsets

Use `xOffset`/`yOffset` to configure the horizontal/vertical content offsets:

::Demo{id="offset"}

## Change transitions

`Modal` is built with the [Transition](/core/transition/) component. Use the `transitionProps`
option to customize any [Transition](/core/transition/) properties:

::Demo{id="transitions"}

## onExitTransitionEnd and onEnterTransitionEnd

The `onExitTransitionEnd` and `onEnterTransitionEnd` options are messages sent after
the exit/enter transition is finished. For example, this is useful when you want to clear
data after the modal is closed:

::Demo{id="transition-end"}

## Initial focus

Modal uses [FocusTrap](/core/focus-trap/) to trap focus. Add the `data-autofocus`
attribute to the element that should receive initial focus (a text input takes it with `attrs`).

::Demo{id="initial-focus"}

If you do not want to focus any elements when the modal is opened, use the `FocusTrapInitialFocus`
component to create a visually hidden element that will receive initial focus:

::Demo{id="initial-focus-trap"}

If you do not add the `data-autofocus` attribute and do not use `FocusTrapInitialFocus`,
the modal will focus the first focusable element inside it, which is usually the close button.

## Control behavior

The following options can be used to control `Modal` behavior.
In most cases, it is not recommended to turn these features off –
it will make the component less accessible.

- `trapFocus` – determines whether focus should be trapped inside the modal
- `closeOnEscape` – determines whether the modal should ask to close when the `Escape` key is pressed
- `closeOnClickOutside` – determines whether the modal should ask to close when the user clicks on the overlay
- `returnFocus` – determines whether focus should be returned to the element that was focused before the modal was opened

## react-remove-scroll settings

Mantine's `Modal` uses the [react-remove-scroll](https://github.com/theKashey/react-remove-scroll)
package to lock scroll, and passes `removeScrollProps` down to its `RemoveScroll` component.

:::Note{tone="port" title="Effect UI"}
There is no `removeScrollProps`: the `@effect/ui-kit` dialog locks the page's scroll itself while the modal is
open. `lockScroll: false` turns the lock off.
:::

## Change close icon

Use `closeButtonProps` to customize the close button:

::Demo{id="close-icon"}

## Compound components

You can use the following compound components to have full control over the `Modal` rendering:

- `ModalRoot` – the dialog; its `children` function receives the modal's context, which every other part takes
- `ModalOverlay` – render [Overlay](/core/overlay/)
- `ModalContent` – main modal element, should include all modal content
- `ModalHeader` – sticky header, usually contains `ModalTitle` and `ModalCloseButton`
- `ModalTitle` – the title element, the `aria-labelledby` of `ModalContent` is pointing to this element, usually rendered inside `ModalHeader`
- `ModalCloseButton` – close button, usually rendered inside `ModalHeader`
- `ModalBody` – a place for main content, the `aria-describedby` of `ModalContent` is pointing to this element

::Demo{id="composition"}

:::Note{tone="port" title="Effect UI"}
React context becomes the `modal` argument of `ModalRoot`'s `children` function, which each part takes in place
of `h`. The content is a `<div role="dialog">` rather than a `<section>`, since the kit's dialog popup is a `<div>`.
:::

## ModalStack

Use the `ModalStack` component to render multiple modals at the same time.
`ModalStack` keeps track of opened modals, manages z-index values, focus trapping,
and `closeOnEscape` behavior. Each modal in it takes a `stackId`.

Differences from using multiple `Modal` components:

- `ModalStack` manages z-index values – modals that are opened later will always have a higher z-index value regardless of their order in the DOM
- `ModalStack` disables focus trap and `Escape` key handling for all modals except the one that is currently opened
- Modals that are not currently opened are present in the DOM but are hidden with `opacity: 0` and `pointer-events: none`
- Only one overlay is rendered at a time

::Demo{id="stack"}

Note that `ModalStack` can only be used with the `Modal` component. Components built with `ModalRoot`
and other compound components are not compatible with `ModalStack`.

## useModalsStack hook

Mantine's `useModalsStack` hook keeps the opened state of each modal of a stack and returns
`open`, `close`, `toggle`, `closeAll` and `register(id)`, which gives a modal its `opened`, `onClose` and `stackId`.

:::Note{tone="port" title="Effect UI"}
There are no hooks: the Model owns the stack's state, as a record of each modal's opened state, and messages open
and close them. The demo above writes `register` as a function of the Model:

```ts
const register = (id: ModalId) => ({
  key: id,
  stackId: id,
  opened: model.state[id],
  onClose: Msg.RequestedClose({ id })
})

ModalStack(h, {
  children: [
    Modal(h, { ...register("first"), children: "First" }),
    Modal(h, { ...register("second"), children: "Second" })
  ]
})
```

Two modals under one parent take a `key`; `register` gives each its id.
:::

## Fixed elements offset

Mantine's `Modal` uses [react-remove-scroll](https://github.com/theKashey/react-remove-scroll) to lock scroll,
and fixed elements need its `RemoveScroll.classNames.fullWidth` or `zeroRight` class to keep their size while the
scrollbar is removed.

:::Note{tone="port" title="Effect UI"}
There is no `RemoveScroll`: the kit locks the scroll itself and has no class names for fixed elements.
:::

## Accessibility

The `Modal` component follows [WAI-ARIA recommendations](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/dialog) on accessibility.

Set the `title` option to make the component accessible, which will add `aria-labelledby` to the content element:

```ts
import { Modal } from "mantine-effect"

const view = (h) => Modal(h, { title: "Modal label", opened: true, onClose: Msg.RequestedCloseModal() })
```

To set the close button's `aria-label`, use `closeButtonProps`:

```ts
import { Modal } from "mantine-effect"

const view = (h) =>
  Modal(h, {
    closeButtonProps: { "aria-label": "Close modal" },
    opened: true,
    onClose: Msg.RequestedCloseModal()
  })
```
