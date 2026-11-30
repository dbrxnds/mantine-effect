---
title: Transition
description: Animate presence of component with pre-made animations
group: Miscellaneous
upstream: core/transition
source: components/Transition.ts
---

## Usage

The Transition component is designed to animate the presence of elements with
fixed or absolute positioning, such as dropdowns, modals, or tooltips. Other Mantine
components (like [Modal](/core/modal) and [Tooltip](/core/tooltip)) use Transition internally
for their animations.

Note that the Transition component is not intended to be a comprehensive solution for all
animations. It is a simple utility for animating the presence of elements
with fixed or absolute positioning. If you need to implement more complex animations,
consider using [Motion](https://motion.dev/) or other dedicated animation libraries.

Example usage of the Transition component:

```ts
import { Transition } from "mantine-effect"

const view = (h, model) =>
  Transition(h, {
    props: { mounted: model.opened, transition: "fade" },
    view: (transition) =>
      transition.shouldRender ? h.div.style(transition.styles).children("Your modal") : h.text("")
  })
```

:::Note{tone="port" title="Effect UI"}
`Transition` is a headless Effect UI component: its Model holds the transition status, Commands wait
for the delay and the duration. Its options are passed as `props` (`mounted`, `transition`, `duration`,
`exitDuration`, `timingFunction`, `enterDelay`, `exitDelay`, `keepMounted`, `keepMountedMode`,
`respectReducedMotion`), and Mantine's `children(styles)` is the `view` closure, which gets
`shouldRender`, `styles` and `status`. A closure returns one node, so "render nothing" is `h.text("")`.
Two Transitions under one parent take a `key`.
:::

## Premade transitions

Mantine includes several premade transitions:

::Demo{id="transitions"}

To use one of them, set the `transition` property to one of these values:

```ts
import { Transition } from "mantine-effect"

const view = (h, model) =>
  Transition(h, {
    props: { mounted: model.opened, transition: "fade", duration: 400, timingFunction: "ease" },
    view: (transition) =>
      transition.shouldRender ? h.div.style(transition.styles).children("Your modal") : h.text("")
  })
```

## Custom transitions

You can create your own transition. `transition` is an object with 4 properties:

- `in` – styles for mounted state
- `out` – styles for unmounted state
- `common` (optional) – styles for both mounted and unmounted states
- `transitionProperty` – properties which participate in the transition

::Demo{id="custom"}

:::Note{tone="port" title="Effect UI"}
Mantine's `useClickOutside` hook is the kit's `Dismissal.TrackDismissal` mount with the
`outside-press` reason, mapped to a message. It is mounted only while the dropdown is open.
:::

## Enter and exit delay

Use the `enterDelay` and `exitDelay` props to delay the transition start. Values are in milliseconds:

::Demo{id="delay"}

## Reduced motion

Transition respects the `prefers-reduced-motion` media query and your theme's
`respectReducedMotion` setting. When reduced motion is preferred, all
transitions complete instantly:

```ts
import { createMantine, Transition } from "mantine-effect"

const { theme } = createMantine({
  respectReducedMotion: true // default
})

const view = (h) =>
  Transition(h, {
    props: { mounted: true, transition: "fade", duration: 400, respectReducedMotion: theme.respectReducedMotion },
    view: (transition) => h.div.style(transition.styles).children("Content")
  })
```

:::Note{tone="port" title="Effect UI"}
`Transition` is an Effect UI component with Schema props, so it doesn't read the theme: pass
`respectReducedMotion` in its `props` (off when it's left out). Mantine's components that animate with
`Transition` (Modal, Tooltip, Popover…) pass the theme's `respectReducedMotion` themselves.
:::

This improves accessibility for users with vestibular disorders who may
experience motion sickness from animations.

## Lifecycle callbacks

Use lifecycle callbacks to perform actions at different stages of the transition:

- `onEnter` - Called when enter transition starts
- `onEntered` - Called when enter transition completes
- `onExit` - Called when exit transition starts
- `onExited` - Called when exit transition completes

```ts
import { Transition } from "mantine-effect"

const view = (h) =>
  Transition(h, {
    props: { mounted: true, transition: "fade", duration: 200 },
    onEmit: {
      StartedEnter: () => Msg.StartedEnter(), // enter started
      Entered: () => Msg.Entered(), // enter completed
      StartedExit: () => Msg.StartedExit(), // exit started
      Exited: () => Msg.Exited() // exit completed
    },
    view: (transition) => h.div.style(transition.styles).children("Content")
  })
```

:::Note{tone="port" title="Effect UI"}
The callbacks are the component's events: `StartedEnter` (`onEnter`), `Entered` (`onEntered`),
`StartedExit` (`onExit`) and `Exited` (`onExited`). Map each one to a message of yours with `onEmit`
and act on it in `update`.
:::

## Keep mounted

By default, the element is unmounted from the DOM when the transition is
complete. Use `keepMounted` to keep the element mounted with `display: none`:

```ts
import { Transition } from "mantine-effect"

const view = (h) =>
  Transition(h, {
    props: { mounted: false, keepMounted: true, transition: "fade" },
    view: (transition) => h.div.style(transition.styles).children("Content")
  })
```

This is useful when you want to:
- Preserve element state during hide/show
- Avoid remounting overhead
- Maintain focus/scroll position
