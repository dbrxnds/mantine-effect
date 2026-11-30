---
title: Drawer
description: Display overlay area at any side of the screen
group: Overlays
props: Drawer
styles: Drawer
upstream: core/drawer
source: components/Drawer.ts
---

## Usage

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
The demo's Model owns `opened`, as `useDisclosure` does in Mantine's demo. `onClose` is the message
the drawer sends when it asks to close (close button, `Escape`, a click on the overlay), and the
Model decides. The drawer's content is the `children` option.
:::

## Position

Drawer can be placed on `left` (default), `top`, `right` and `bottom`. Control the drawer position with the `position` option,
for example `Drawer(h, { position: "top", … })`.

::Demo{id="positions"}

## Offset

Set the `offset` option to change the drawer offset from the edge of the viewport:

::Demo{id="offset"}

## Customize overlay

`Drawer` uses the [Overlay](/core/overlay/) component. You can set any options that [Overlay](/core/overlay/)
supports with `overlayProps`:

::Demo{id="overlay"}

## Sizes

You can change the drawer width/height (depends on `position`) by setting the `size` option to a predefined size or any valid width,
for example, `size: "55%"` or `size: 200`:

```ts
import { Drawer } from "mantine-effect"

const view = (h) =>
  Drawer(h, { position: "right", size: "xl", opened: true, children: "Drawer content" })
```

::Demo{id="sizes"}

## Remove header

To remove the header, set `withCloseButton: false`

::Demo{id="header"}

## Drawer with scroll

::Demo{id="overflow"}

## Usage with ScrollArea

::Demo{id="scrollarea"}

:::Note{tone="port" title="Effect UI"}
`scrollAreaComponent` is a function given the content's `style` and `children`, so
`ScrollArea.Autosize` is `({ style, children }) => ScrollAreaAutosize(h, { style, children })`.
:::

## Change transition

`Drawer` is built with the [Transition](/core/transition/) component. Use the `transitionProps`
option to customize any [Transition](/core/transition/) properties:

::Demo{id="transitions"}

## onExitTransitionEnd and onEnterTransitionEnd

The `onExitTransitionEnd` and `onEnterTransitionEnd` options can be used to run code after
the exit/enter transition is finished. For example, this is useful when you want to clear
data after the drawer is closed:

::Demo{id="transition-end"}

:::Note{tone="port" title="Effect UI"}
Both options are messages: the drawer sends them once its content's transition has ended, and the
Model's `update` clears the data.
:::

## Initial focus

`Drawer` uses [FocusTrap](/core/focus-trap/) to trap focus. Add the `data-autofocus`
attribute to the element that should receive initial focus.

::Demo{id="initial-focus"}

:::Note{tone="port" title="Effect UI"}
The drawer is built on `@effect/ui-kit`'s `Dialog`, which owns the focus trap and gives the initial
focus to the element with the HTML `autofocus` attribute, not `data-autofocus`. On inputs, set the
`autoFocus` option, which renders `autofocus` on the `<input>`.
:::

If you do not want to focus any elements when the drawer is opened, use the `FocusTrapInitialFocus`
component to create a visually hidden element that will receive initial focus:

::Demo{id="initial-focus-trap"}

:::Note{tone="port" title="Effect UI"}
`FocusTrapInitialFocus` marks its element with `data-autofocus`, which the kit's dialog doesn't
read, so inside a `Drawer` it also needs the `autofocus` attribute:
`FocusTrapInitialFocus(h).attr("autofocus", "")`. The dialog focuses the first `autofocus`
element in the document order.
:::

If you do not add the `data-autofocus` attribute and do not use `FocusTrapInitialFocus`,
the drawer will focus the first focusable element inside it which is usually the close button.

## Control behavior

The following options can be used to control `Drawer` behavior.
In most cases it is not recommended to turn these features off –
it will make the component less accessible.

- `trapFocus` – determines whether focus should be trapped inside drawer
- `closeOnEscape` – determines whether the drawer should be closed when `Escape` key is pressed
- `closeOnClickOutside` – determines whether the drawer should be closed when user clicks on the overlay
- `returnFocus` – determines whether focus should be returned to the element that was focused before the drawer was opened

## react-remove-scroll settings

`Drawer` uses [react-remove-scroll](https://github.com/theKashey/react-remove-scroll)
package to lock scroll. You can pass props down to the `RemoveScroll` component
with `removeScrollProps`.

:::Note{tone="port" title="Effect UI"}
There is no `react-remove-scroll` and no `removeScrollProps`: `@effect/ui-kit`'s `Dialog` locks
the page scroll itself while the drawer is open (`lockScroll`, on by default). Pinch zoom stays
allowed on touch devices, as `allowPinchZoom` does.
:::

## Change close icon

Use `closeButtonProps` to customize close button:

::Demo{id="close-icon"}

## Compound components

You can use the following compound components to have full control over the `Drawer` rendering:

- `DrawerRoot` – context provider
- `DrawerOverlay` – render [Overlay](/core/overlay/)
- `DrawerContent` – main drawer element, should include all drawer content
- `DrawerHeader` – sticky header, usually contains `DrawerTitle` and `DrawerCloseButton`
- `DrawerTitle` – `h2` element, `aria-labelledby` of `DrawerContent` is pointing to this element, usually is rendered inside `DrawerHeader`
- `DrawerCloseButton` – close button, usually rendered inside `DrawerHeader`
- `DrawerBody` – a place for main content, `aria-describedby` of `DrawerContent` is pointing to this element

::Demo{id="composition"}

:::Note{tone="port" title="Effect UI"}
Mantine's `Drawer.Root` provides a React context to its parts. Here `DrawerRoot`'s `children` is a
function that receives the drawer's parts context, and each part takes it as its first argument:
`DrawerTitle(drawer).children("Drawer title")`. Per-part `transitionProps` of the overlay and the
content are `DrawerRoot` options (`overlayTransitionProps`, `contentTransitionProps`), and so is the
overlay's `visible` (`overlayVisible`).
:::

## Drawer.Stack

Use `DrawerStack` component to render multiple drawers at the same time.
`DrawerStack` keeps track of opened drawers, manages z-index values, focus trapping
and `closeOnEscape` behavior. `DrawerStack` is designed to be used with a Model that holds
whether each drawer is open, as Mantine's `useDrawersStack` hook does.

Differences from using multiple `Drawer` components:

- `DrawerStack` manages z-index values – drawers that are opened later will always have higher z-index value disregarding their order in the DOM
- `DrawerStack` disables focus trap and `Escape` key handling for all drawers except the one that is currently opened
- Drawers that are not currently opened are present in the DOM but are hidden with `opacity: 0` and `pointer-events: none`
- Only one overlay is rendered at a time

::Demo{id="stack"}

Note that `DrawerStack` can only be used with `Drawer` component. Components built with `DrawerRoot`
and other compound components are not compatible with `DrawerStack`.

## useDrawersStack hook

`useDrawersStack` hook provides an easy way to control multiple drawers at the same time.
It accepts an array of unique drawers ids and returns an object with the following properties:

```tsx
interface UseDrawersStackReturnType<T extends string> {
  // Current opened state of each drawer
  state: Record<T, boolean>;

  // Opens drawer with the given id
  open: (id: T) => void;

  // Closes drawer with the given id
  close: (id: T) => void;

  // Toggles drawer with the given id
  toggle: (id: T) => void;

  // Closes all drawers within the stack
  closeAll: () => void;

  // Returns props for drawer with the given id
  register: (id: T) => {
    opened: boolean;
    onClose: () => void;
    stackId: T;
  };
}
```

:::Note{tone="port" title="Effect UI"}
There are no hooks. The stack's state is the Model's, a record of whether each drawer is open, and
`open`, `close`, `toggle` and `closeAll` are messages its `update` handles. `register(id)` is a
plain function of the view that returns a drawer's `key`, `stackId`, `opened` and `onClose`:

```ts
const register = (id: DrawerId) => ({
  key: id,
  stackId: id,
  opened: model.state[id],
  onClose: Msg.RequestedClose({ id })
})

DrawerStack(h, {
  children: [
    Drawer(h, { ...register("first"), children: "First" }),
    Drawer(h, { ...register("second"), children: "Second" })
  ]
})
```

The `key` tells the drawers of one parent apart, as Effect UI asks of two stateful children of
one kind.
:::

## Fixed elements offset

`Drawer` component uses [react-remove-scroll](https://github.com/theKashey/react-remove-scroll)
package to lock scroll. To properly size these `elements` add a `className` to them ([documentation](https://github.com/theKashey/react-remove-scroll#positionfixed-elements)).

:::Note{tone="port" title="Effect UI"}
There is no `RemoveScroll` export and no `fullWidth`/`zeroRight` classes. The kit's scroll lock
keeps the scrollbar's gutter (`scrollbar-gutter: stable`) while the page is locked, so the page
doesn't shift and fixed elements need no class.
:::

## Accessibility

`Drawer` component follows [WAI-ARIA recommendations](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/dialog) on accessibility.

Set `title` option to make component accessible, will add `aria-labelledby` to the content element:

```ts
import { Drawer } from "mantine-effect"

const view = (h) => Drawer(h, { title: "Drawer label", opened: true })
```

To set close button `aria-label` use `closeButtonProps`:

```ts
import { Drawer } from "mantine-effect"

const view = (h) =>
  Drawer(h, {
    closeButtonProps: { "aria-label": "Close drawer" },
    opened: true
  })
```
