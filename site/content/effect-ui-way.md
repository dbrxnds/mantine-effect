---
title: The Effect UI way
description: How mantine-effect differs from Mantine, and why
group: Getting started
order: 2
---

mantine-effect aims at complete parity with Mantine 9.8.3: every component renders Mantine's DOM (the same
elements, class names, `data-*` attributes and CSS variables) and has Mantine's props and behavior. It differs
only where Mantine's mechanism is React's own and Effect UI has a different, idiomatic one. This page lists
those differences. Each component's source file lists the ones it has, in its header, and each page of these
docs says where its component differs.

## Components are view functions

A Mantine component is a React element. Here it is a function you call with your component's `h` and an
options object. It returns a builder, and you add children to it where Mantine puts `children`:

```ts
// Mantine
<Badge color="teal" variant="light">Online</Badge>

// mantine-effect
Badge(h, { color: "teal", variant: "light" }).children("Online")
```

Mantine's props are the options, with the same names, types and defaults. The Props tab of each page lists them.
Where Mantine takes a React node (`leftSection`, `label`, `description`), the port takes any Effect UI view
content: a string, a builder, a component.

A click handler becomes a message option. `onClick={…}` on a button is `onPress: Msg.ClickedSave()`, and the
message goes to your component's `update`. A callback with a value, such as `onChange`, is a function that
returns your message: `onChange: (value) => Msg.ChangedValue({ value })`. Attributes Mantine passes through to
the root element (`aria-label`, `data-*`, `id`…) go in the `attributes` option, by Styles API selector:
`attributes: { root: { "aria-label": "Close" } }`.

## Your Model owns values

Mantine's inputs are controlled or uncontrolled. In the port they are always controlled: your Model holds the
value, the component shows it, and the component reports what the user asked for with a message you map it to.

```ts
Checkbox(h, {
  label: "I agree",
  checked: model.agreed,
  onChange: (checked) => Msg.ToggledAgreement({ checked })
})
```

So `defaultValue`, `defaultChecked`, `defaultOpened` and the other uncontrolled props don't exist, and neither
do refs. For a popup, a modal or a drawer, `opened` is in your Model, and `onClose` is the message you get for
every close request (the close button, Escape, a press outside), which you're free to refuse.

Interaction state you'd never store yourself (hover, a typeahead buffer, a drag, a measured size, a transition's
status) isn't dropped: it lives in small Effect UI components inside the port, with their own Models,
Commands and Subscriptions. The [Effect UI DevTools](/getting-started#devtools) show them.

## Explicit composition instead of React context

Mantine's compound components (`Tabs.Tab`, `Modal.Title`, `Popover.Target`…) find their parent through
React context. In the port the parent hands its parts out explicitly, through a `view` or `children` closure:

```ts
Tabs(h, {
  value: model.tab,
  onChange: (value) => Msg.SelectedTab({ value }),
  view: (tabs) => [
    tabs.list().children(
      tabs.tab({ value: "gallery" }).children("Gallery"),
      tabs.tab({ value: "settings" }).children("Settings")
    ),
    tabs.panel({ value: "gallery" }).children("Gallery panel"),
    tabs.panel({ value: "settings" }).children("Settings panel")
  ]
})

ModalRoot(h, {
  opened: model.opened,
  onClose: Msg.RequestedCloseModal(),
  children: (modal) => [
    ModalOverlay(modal),
    ModalContent(modal).children(
      ModalHeader(modal).children(ModalTitle(modal).children("Title"), ModalCloseButton(modal)),
      ModalBody(modal).children("Body")
    )
  ]
})
```

The closure returns any view, not only an array: an array is how you write several sibling parts, as JSX
writes them side by side. A single part needs no array:

```ts
Popover(h, {
  opened: model.opened,
  children: (popover) => PopoverTarget(popover, Button(h).children("Toggle"))
})
```

Where a part needs its parent's options, it takes the parent's context as its first argument, as
`ModalTitle(modal)` does. Some components take an `items` list up front, where the headless component under
them needs it.

The theme is no React context either: `createMantine(theme)` binds it to every view function once.
See [MantineProvider](/theming/mantine-provider).

## No portals

Mantine renders popups (Popover, Menu, Tooltip, Combobox dropdowns, Modal, Drawer) into a portal and
positions them with Floating UI. The port opens them in the browser's top layer through `@effect/ui-kit`'s
headless components, which own focus, ARIA, keyboard handling and positioning. Mantine's positioning options
(`position`, `offset`, `arrowSize`, `arrowPosition`, `middlewares` the kit supports…) still work.
`withinPortal` and `portalProps` don't exist, and there is no `Portal` component. Fixed-position elements that
Mantine portals, such as `Affix`, render where you write them, and `position: fixed` places them the same way.

## React's Activity

Mantine 9 keeps a hidden panel's content mounted with React's `<Activity>` (`keepMountedMode: "activity"`).
In the port, `"activity"` keeps hidden content mounted with `display: none`, as `"display-none"` does: its
state survives and server HTML includes it. To keep a component alive without its nodes, use Effect UI's
`h.keepAlive`.

## Explicit identity

Effect UI identifies a stateful child by its `key`, and a view function can't invent one. Two stateful
components of one kind under one parent (two Tooltips, two Selects, two CopyButtons) each take a `key`; the
renderer's error names the part when one is missing.

A few components have state only for an animation, inside a view function you'd repeat often: a Button's
loader transition, for example. Those don't require a `key`. Without one they render Mantine's settled
state, and with one they animate:

```ts
Button(h, { key: "save", loading: model.saving }).children("Save")
```

## Mantine's own bugs aren't copied

Some Mantine components leak props onto the DOM as attributes (`color`, `radius`, `justify`…). The port
doesn't write those attributes. The CSS variables and `data-*` attributes Mantine's CSS reads are all there.

## Element changes the kit requires

Rarely, a headless part of `@effect/ui-kit` only takes a certain element (a kit part that renders a `<div>`
where Mantine renders a `<button>`, for example), and no kit option avoids it. Then the port renders the
kit's element, and the component's page says so.

## Styling without PostCSS

This isn't a difference in components, but in your app: Mantine's docs style with CSS modules and
`postcss-preset-mantine` mixins (`@mixin dark`, `@mixin hover`, `rem()`). The port needs no PostCSS. Write
plain CSS with Mantine's [CSS variables](/styles/css-variables) and selectors on its `data-*` attributes, and
pass your class names with `className` and `classNames`. [Responsive values](/styles/responsive) don't
generate CSS at runtime: their rules ship once in `mantine-effect/styles.css`.
