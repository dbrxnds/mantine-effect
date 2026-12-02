---
title: AppShell
description: Responsive shell for your application with header, navbar, aside and footer
group: Layout
props: AppShell, AppShellSectionPart, AppShellPart, AppShellSection, AppShellResize
styles: AppShell
upstream: core/app-shell
source: components/AppShell.ts
---

## Examples

This page contains documentation only. All `AppShell` components have a fixed
position; examples are included in a separate documentation section.

:::Note{tone="port" title="Effect UI"}
The AppShell examples section of mantine.dev isn't ported yet. Mantine's examples are at
[mantine.dev/app-shell](https://mantine.dev/app-shell?e=BasicAppShell); this site's own layout is an
`AppShell` with a header and a navbar (`site/src/App.ts`).
:::

## Usage

`AppShell` is a layout component that can be used to create a common Header / Navbar / Footer / Aside
layout pattern. All `AppShell` components have `position: fixed` styling, so they do not scroll with
the page.

[Basic AppShell example](https://mantine.dev/app-shell?e=BasicAppShell) with header and navbar.
The navbar is hidden on mobile by default and can be toggled with the burger button.

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { AppShell, AppShellHeader, AppShellMain, AppShellNavbar, Burger } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedBurger: {} })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ opened: false }),
  update: { ClickedBurger: ($) => $.evolve({ opened: (opened) => !opened }) },
  view: (h, model) =>
    AppShell(h, {
      padding: "md",
      header: { height: 60 },
      navbar: {
        width: 300,
        breakpoint: "sm",
        collapsed: { mobile: !model.opened }
      },
      children: (appShell) => [
        AppShellHeader(h, { appShell }).children(
          Burger(h, { opened: model.opened, onPress: Msg.ClickedBurger(), hiddenFrom: "sm", size: "sm" }),
          h.div.children("Logo")
        ),
        AppShellNavbar(h, { appShell }).children("Navbar"),
        AppShellMain(h, { appShell }).children("Main")
      ]
    })
})
```

:::Note{tone="port" title="Effect UI"}
Mantine's parts read the shell's settings from React context. Here `children` is a function that gets them,
and each part takes them as its `appShell` option. Your Model owns every layout setting, `collapsed`
included. Two `AppShell`s under one parent need a `key`.
:::

## AppShell components

- `AppShell` – root component that wraps all other sections and configures the overall layout.
- `AppShellHeader` (`AppShell.Header`) – fixed header at the top, controlled by the `header` option.
- `AppShellNavbar` (`AppShell.Navbar`) – fixed navbar on the left, controlled by the `navbar` option.
- `AppShellAside` (`AppShell.Aside`) – fixed aside on the right, controlled by the `aside` option.
- `AppShellFooter` (`AppShell.Footer`) – fixed footer at the bottom, controlled by the `footer` option.
- `AppShellMain` (`AppShell.Main`) – main content area, statically positioned and offset by the other sections.
- `AppShellSection` (`AppShell.Section`) – utility for grouping content inside `AppShellNavbar` or `AppShellAside`, useful for scrollable areas.

## Configuration

The `AppShell` component accepts `header`, `footer`, `navbar`, and `aside` options to configure the corresponding sections.
You must set these options if you want to use the corresponding components.
For example, to use the `AppShellHeader` component, you need to set the `header` option on the `AppShell` component.

`header` and `footer` configuration objects share the same type:

```ts
interface Configuration {
  /** Height of the section: number, string or
   ** object with breakpoints as keys and height as values */
  readonly height: AppShellSize | AppShellResponsiveSize

  /** When collapsed is true, the section is hidden
   ** from the viewport and doesn't affect the AppShellMain offset */
  readonly collapsed?: boolean

  /** Controls whether AppShellMain should be offset by this section.
   ** Useful for scenarios like hiding a header based on scroll position. */
  readonly offset?: boolean
}
```

`navbar` and `aside` configuration objects type:

```ts
interface Configuration {
  /** Width of the section: number, string, or
   ** object with breakpoints as keys and widths as values */
  readonly width: AppShellSize | AppShellResponsiveSize

  /** Breakpoint at which the section switches to mobile mode.
   ** In mobile mode, the section always has 100% width and its
   ** collapsed state is controlled by `collapsed.mobile`
   ** instead of `collapsed.desktop` */
  readonly breakpoint: MantineBreakpoint | (string & {}) | number

  /** Determines whether the section should be collapsed */
  readonly collapsed?: { readonly desktop?: boolean; readonly mobile?: boolean }
}
```

## layout prop

`layout` option controls how `AppShellHeader`/`AppShellFooter` and `AppShellNavbar`/`AppShellAside`
are positioned relative to each other. It accepts `alt` and `default` values:

- `alt` – `AppShellNavbar`/`AppShellAside` extends the full viewport height, while `AppShellHeader`/`AppShellFooter` width equals the viewport width minus the width of `AppShellNavbar` and `AppShellAside` ([example](https://mantine.dev/app-shell?e=AltLayout))
- `default` – `AppShellNavbar`/`AppShellAside` height equals the viewport height minus `AppShellHeader`/`AppShellFooter` height, and `AppShellHeader`/`AppShellFooter` spans the full viewport width ([example](https://mantine.dev/app-shell?e=FullLayout))

## Resizable sections

Use the `resize` option to let the user resize
`AppShellNavbar`/`AppShellAside` horizontally and `AppShellHeader`/`AppShellFooter` vertically –
with a mouse, touch, or keyboard. Only the sections named in `resize` get a resize
handle, the section configuration objects (`navbar: { width, breakpoint }` etc.) do not change:

```ts
import { AppShell, AppShellHeader, AppShellMain, AppShellNavbar, AppShellResizeSizes } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ResizedShell: { sizes: AppShellResizeSizes } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ sizes: AppShellResizeSizes }),
  message: Msg
}).make({
  init: () => ({ sizes: {} }),
  update: { ResizedShell: ($, { sizes }) => $.evolve({ sizes }) },
  view: (h, model) =>
    AppShell(h, {
      header: { height: 60 },
      navbar: { width: 300, breakpoint: "sm" },
      resize: {
        navbar: { min: 200, max: 500 },
        header: { min: 48, max: 120 },
        sizes: model.sizes,
        onSizesChange: (sizes) => Msg.ResizedShell({ sizes })
      },
      children: (appShell) => [
        AppShellHeader(h, { appShell }).children("Header"),
        AppShellNavbar(h, { appShell }).children("Navbar"),
        AppShellMain(h, { appShell }).children("Main")
      ]
    })
})
```

In this example, `navbar` and `header` are named in `resize`, so `AppShellNavbar` and
`AppShellHeader` render a resize handle – `AppShellAside` and `AppShellFooter` keep their
configured size even if they are used elsewhere in the same `AppShell`. See the
[resizable app shell example](https://mantine.dev/app-shell?e=ResizableAppShell) for a full demo that includes a
reset button.

Note that when the `resize` option is set (same as with `mode: "static"`), the `--app-shell-*`
[CSS variables](#css-variables) are defined on the `AppShell` root element instead of `:root`, so
they can only be read from elements rendered inside the `AppShell`.

### useAppShellResize hook

:::Note{tone="port" title="Effect UI"}
There are no hooks. Mantine's `useAppShellResize(input)` is the `resize` option itself, and the sizes it keeps
in React state are yours: pass them as `resize.sizes` and store the new ones that `resize.onSizesChange` maps to
your message. Mantine's `initialSizes`, `setSize`, `reset` and `resetAll` become changes to that value in your
`update`.
:::

The `resize` option accepts an object with the following properties:

```ts
interface AppShellResizeOptions<Msg> {
  /** `AppShellNavbar` resize options, the section is resizable when set */
  readonly navbar?: AppShellResizeSectionOptions

  /** `AppShellAside` resize options, the section is resizable when set */
  readonly aside?: AppShellResizeSectionOptions

  /** `AppShellHeader` resize options, the section is resizable when set */
  readonly header?: AppShellResizeSectionOptions

  /** `AppShellFooter` resize options, the section is resizable when set */
  readonly footer?: AppShellResizeSectionOptions

  /** Committed sizes. Without one, a section takes its configured width or height */
  readonly sizes?: AppShellResizeSizes

  /** The new committed sizes: after a drag or keyboard resize, and without the section on double click (reset) */
  readonly onSizesChange?: (sizes: AppShellResizeSizes) => Msg | undefined

  /** Each previewed size during a drag */
  readonly onResize?: (sizes: AppShellResizeSizes) => Msg | undefined

  /** The sizes once a drag or keyboard resize commits */
  readonly onResizeEnd?: (sizes: AppShellResizeSizes) => Msg | undefined

  /** Called when a section is dragged across its `collapseThreshold` */
  readonly onCollapseChange?: (section: AppShellResizeSection, collapsed: boolean) => Msg | undefined
}
```

Each section option (`navbar`, `aside`, `header`, `footer`) accepts the same shape:

```ts
interface AppShellResizeSectionOptions {
  /** Minimum size, in the same units as the section `width`/`height` configuration, 0 by default */
  readonly min?: number

  /** Maximum size, in the same units as the section `width`/`height` configuration, viewport size by default */
  readonly max?: number

  /** Size below which `onCollapseChange` reports the section as collapsed */
  readonly collapseThreshold?: number

  /** `aria-label` of the resize handle, 'Resize navbar' | 'Resize aside' | 'Resize header' | 'Resize footer' by default */
  readonly label?: string
}
```

Note that the effective maximum is always the smaller of `max` and the current viewport size – a
`max` larger than the viewport has no effect.

Resize handles are rendered as `role="separator"` elements with an English `aria-label` by default
(`Resize navbar`, `Resize aside`, `Resize header`, `Resize footer`). Use the `label` option to
localize it or to describe the section more precisely, for example
`navbar: { min: 200, max: 500, label: "Sidebar width" }`.

Mantine's hook returns a controller for every section. Here each of its fields is something you already hold
or write in your `update`:

| Mantine's controller | With the `resize` option |
| --- | --- |
| `enabled` | the section is named in `resize` |
| `size` | `model.sizes.navbar` (or the other section) |
| `active` | `onResize` messages arrive while the section is being dragged |
| `setSize(size)` | `$.evolve({ sizes: (sizes) => ({ ...sizes, navbar: size }) })` |
| `reset()` | remove the section from `model.sizes` |
| `sizes` | `model.sizes` |
| `resetAll()` | `$.evolve({ sizes: {} })` |

Changing `model.sizes` yourself never sends `onResize`/`onResizeEnd`.

### Keyboard shortcuts

Every resize handle is focusable and supports the following keys. Keys for the section's other
axis (for example, `ArrowUp`/`ArrowDown` on `AppShellNavbar`) are ignored:

| Key | Description |
| --- | --- |
| `ArrowLeft/ArrowRight` | Resizes AppShellNavbar/AppShellAside by 10 |
| `ArrowUp/ArrowDown` | Resizes AppShellHeader/AppShellFooter by 10 |
| `Shift + arrow key` | Same as the arrow key, but changes the size by 50 |
| `Home` | Sets the size to the configured minimum |
| `End` | Sets the size to the configured maximum |
| `Escape` | Cancels an in-progress mouse or touch drag |

Arrow key, `Home`, and `End` presses commit the size immediately, so they trigger `onResizeEnd`,
not `onResize`. Double-clicking a handle resets the section: `onSizesChange` gets the sizes without it.

### Responsive sizes and reset

Once a section is resized, it stops following its configured `width`/`height` – including a
responsive `{ base, sm, ... }` object – until it is reset. Resetting (removing the section from
`resize.sizes`, or double-clicking the handle) returns the section to the value currently defined in its
`width`/`height` configuration.

### Persisting sizes

The sizes are in your Model, so you can save them wherever your app keeps settings and pass them back as
`resize.sizes` on the next visit:

```ts
const Msg = UiSchema.TaggedEnum({ ResizedShell: { sizes: AppShellResizeSizes } })

// In update: keep the sizes, and save them with a Command of your own
ResizedShell: ($, { sizes }) => $.evolve({ sizes }).run(SaveShellSizes.make({ sizes }))

// In view
AppShell(h, {
  resize: {
    navbar: { min: 200, max: 500 },
    sizes: model.sizes,
    onSizesChange: (sizes) => Msg.ResizedShell({ sizes })
  },
  children: (appShell) => [/* … */]
})
```

:::Note{tone="port" title="Effect UI"}
Mantine's `initialSizes` exists so that sizes restored from storage after the first render are still picked up.
With the sizes in your Model, restore them in `init` or when your own load Command succeeds, and clear what you
stored in the same `update` that resets them.
:::

### Drag-to-collapse

Set `collapseThreshold` on a section to have `onCollapseChange` report when a drag crosses that
size:

```ts
AppShell(h, {
  navbar: { width: 300, breakpoint: "sm", collapsed: { desktop: model.navbarCollapsed } },
  resize: {
    navbar: { min: 200, max: 500, collapseThreshold: 120 },
    sizes: model.sizes,
    onSizesChange: (sizes) => Msg.ResizedShell({ sizes }),
    onCollapseChange: (section, collapsed) =>
      section === "navbar" ? Msg.DraggedNavbarPastThreshold({ collapsed }) : undefined
  },
  children: (appShell) => [/* … */]
})
```

`onCollapseChange` only reports the crossing – your application still owns the `collapsed` configuration of
`navbar`/`aside`/`header`/`footer`. Note that a collapsed
`AppShellNavbar`/`AppShellAside` moves its resize handle off screen together with the rest of the
section, so pair drag-to-collapse with a `Burger` (or another control) rather than relying on the
handle as the way to bring the section back.

### Hiding the resize handle

Resize handles are hidden below the `AppShellNavbar`/`AppShellAside` `breakpoint`, and while the
corresponding section is collapsed.

## Height configuration

The `height` property in `header` and `footer` configuration objects works as follows:

- If you pass a number, the value will be converted to [rem](/styles/rem) and used as the
  height at all viewport sizes.
- To change height based on viewport width, use an object with breakpoints as keys and height as
  values. This works the same way as [style props](/styles/style-props#responsive-styles).

Example with height as a number: `height` is converted to [rem](/styles/rem),
and `height` remains the same at all viewport sizes:

```ts
import { AppShell, AppShellHeader } from "mantine-effect"

const view = (h) =>
  AppShell(h, {
    header: { height: 48 },
    children: (appShell) => AppShellHeader(h, { appShell }).children("Header")
  })
```

Example with height as an object with breakpoints:

- `height` is 48 when viewport width is < `theme.breakpoints.sm`
- `height` is 60 when viewport width is >= `theme.breakpoints.sm` and < `theme.breakpoints.lg`
- `height` is 76 when viewport width is >= `theme.breakpoints.lg`

```ts
import { AppShell, AppShellHeader } from "mantine-effect"

const view = (h) =>
  AppShell(h, {
    header: { height: { base: 48, sm: 60, lg: 76 } },
    children: (appShell) => AppShellHeader(h, { appShell }).children("Header")
  })
```

## Width configuration

The `width` property in `navbar` and `aside` configuration objects works as follows:

- If you pass a number, the value will be converted to [rem](/styles/rem) and used as the
  width when the viewport is larger than `breakpoint`.
- To change width based on viewport width, use an object with breakpoints as keys and width as
  values. This works the same way as [style props](/styles/style-props#responsive-styles).
  Note that width is always 100% when the viewport is smaller than `breakpoint`.

Example with width as a number: `width` is converted to [rem](/styles/rem),
and `width` remains the same at viewport sizes larger than `breakpoint`.
The `width` is 100% when viewport width is less than `breakpoint`:

```ts
import { AppShell, AppShellNavbar } from "mantine-effect"

const view = (h) =>
  AppShell(h, {
    navbar: { width: 48, breakpoint: "sm" },
    children: (appShell) => AppShellNavbar(h, { appShell }).children("Navbar")
  })
```

Example with width as an object with breakpoints:

- `width` is 100% when viewport width is < `theme.breakpoints.sm`
- `width` is 200 when viewport width is >= `theme.breakpoints.sm` and < `theme.breakpoints.lg`
- `width` is 300 when viewport width is >= `theme.breakpoints.lg`

```ts
import { AppShell, AppShellNavbar } from "mantine-effect"

const view = (h) =>
  AppShell(h, {
    navbar: { width: { sm: 200, lg: 300 }, breakpoint: "sm" },
    children: (appShell) => AppShellNavbar(h, { appShell }).children("Navbar")
  })
```

## padding prop

The `padding` option controls the padding of the `AppShellMain` component. It's important to use this option
instead of setting padding directly on `AppShellMain` because this padding is also used to calculate offsets for
the `AppShellHeader`, `AppShellNavbar`, `AppShellAside`, and `AppShellFooter` components.

The `padding` option works the same way as [style props](/styles/style-props#responsive-styles) and
accepts numbers, strings, and objects with breakpoints as keys and padding values. You can
reference `theme.spacing` values or use any valid CSS value.

Example with static `padding` option:

```ts
import { AppShell } from "mantine-effect"

const view = (h) =>
  AppShell(h, {
    padding: "md",
    children: (appShell) => [/* AppShell content */]
  })
```

Example with responsive `padding` option:

- `padding` is 10 when viewport width is < `theme.breakpoints.sm`
- `padding` is 15 when viewport width is >= `theme.breakpoints.sm` and < `theme.breakpoints.lg`
- `padding` is `theme.spacing.xl` when viewport width is >= `theme.breakpoints.lg`

```ts
import { AppShell } from "mantine-effect"

const view = (h) =>
  AppShell(h, {
    padding: { base: 10, sm: 15, lg: "xl" },
    children: (appShell) => [/* AppShell content */]
  })
```

## Header offset configuration

The `header` option includes an `offset` property that allows you to control
whether the `AppShellMain` component is offset by the header's height.
This is particularly useful when you want to collapse the `AppShellHeader`
based on scroll position. For example, you can hide the header when the user scrolls down and show it
when they scroll up, as Mantine's [use-headroom](https://mantine.dev/hooks/use-headroom/)
hook does ([example](https://mantine.dev/app-shell?e=Headroom)).

```ts
import { Subscription, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema, Stream } from "effect"
import { AppShell, AppShellHeader, AppShellMain, rem } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ScrolledWindow: { y: Schema.Number } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ pinned: Schema.Boolean, y: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ pinned: true, y: 0 }),
  // Pinned near the top (fixedAt: 120) and while scrolling up, as `useHeadroom`
  update: {
    ScrolledWindow: ($, { y }) => $.evolve({ pinned: y <= 120 || y < $.model.y, y })
  },
  subscriptions: () => [
    Subscription.make("scroll", null, () =>
      Stream.fromEventListener(window, "scroll", { passive: true }).pipe(
        Stream.map(() => Msg.ScrolledWindow({ y: window.scrollY }))
      ))
  ],
  view: (h, model) =>
    AppShell(h, {
      header: { height: 60, collapsed: !model.pinned, offset: false },
      padding: "md",
      children: (appShell) => [
        AppShellHeader(h, { appShell }).children("Header"),
        AppShellMain(h, { appShell, pt: `calc(${rem(60)} + var(--mantine-spacing-md))` }).children(
          /* Content */
        )
      ]
    })
})
```

:::Note{tone="port" title="Effect UI"}
`@mantine/hooks` isn't ported: `useHeadroom` becomes a window `scroll` Subscription and a pinned flag in your
Model, as above.
:::

## Collapsed navbar/aside configuration

The `navbar` and `aside` options include a `collapsed` property that accepts an object with the format `{ mobile: boolean; desktop: boolean }`.
This allows you to configure the collapsed state differently based on viewport width.

[Example](https://mantine.dev/app-shell?e=CollapseDesktop) with separate collapsed states for mobile and desktop:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { AppShell, AppShellHeader, AppShellMain, AppShellNavbar, Button } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedToggleDesktop: {}, ClickedToggleMobile: {} })

export const CollapseDesktop = Html.component({
  name: "CollapseDesktop",
  model: Schema.Struct({ mobileOpened: Schema.Boolean, desktopOpened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ mobileOpened: false, desktopOpened: true }),
  update: {
    ClickedToggleDesktop: ($) => $.evolve({ desktopOpened: (opened) => !opened }),
    ClickedToggleMobile: ($) => $.evolve({ mobileOpened: (opened) => !opened })
  },
  view: (h, model) =>
    AppShell(h, {
      padding: "md",
      header: { height: 60 },
      navbar: {
        width: 300,
        breakpoint: "sm",
        collapsed: { mobile: !model.mobileOpened, desktop: !model.desktopOpened }
      },
      children: (appShell) => [
        AppShellHeader(h, { appShell }).children("Header"),
        AppShellNavbar(h, { appShell }).children("Navbar"),
        AppShellMain(h, { appShell }).children(
          Button(h, { onPress: Msg.ClickedToggleDesktop(), visibleFrom: "sm" }).children("Toggle navbar"),
          Button(h, { onPress: Msg.ClickedToggleMobile(), hiddenFrom: "sm" }).children("Toggle navbar")
        )
      ]
    })
})
```

## withBorder prop

The `withBorder` option is available on `AppShell` and associated sections: `AppShellHeader`, `AppShellNavbar`, `AppShellAside` and `AppShellFooter`.
By default, `withBorder` option is `true` – all components have a border on the side that is adjacent to the `AppShellMain` component.
For example, `AppShellHeader` is located at the top of the page – it has a border on the bottom side,
`AppShellNavbar` is located on the left side of the page – it has a border on the right side.

To remove the border from all components, set `withBorder: false` on the `AppShell`:

```ts
import { AppShell } from "mantine-effect"

// None of the components will have a border
const view = (h) =>
  AppShell(h, {
    withBorder: false,
    children: (appShell) => [/* AppShell content */]
  })
```

To remove the border from a specific component, set `withBorder: false` on that component:

```ts
import { AppShell, AppShellHeader } from "mantine-effect"

const view = (h) =>
  AppShell(h, {
    header: { height: 60 },
    children: (appShell) => AppShellHeader(h, { appShell, withBorder: false }).children("Header")
  })
```

## zIndex prop

The `zIndex` option is available on `AppShell` and its associated sections: `AppShellHeader`, `AppShellNavbar`, `AppShellAside`, and `AppShellFooter`.
By default, all sections have a `z-index` of `100`.

To change the `z-index` of all sections, set the `zIndex` option on the `AppShell` component:

```ts
import { AppShell } from "mantine-effect"

// All sections will have z-index of 200
const view = (h) =>
  AppShell(h, {
    zIndex: 200,
    children: (appShell) => [/* AppShell content */]
  })
```

To change `z-index` of a specific section, set `zIndex` option on that section:

```ts
import { AppShell, AppShellAside, AppShellHeader, AppShellNavbar } from "mantine-effect"

// AppShellHeader has z-index of 100
// AppShellNavbar and AppShellAside have z-index of 300
const view = (h) =>
  AppShell(h, {
    header: { height: 60 },
    navbar: { width: 300, breakpoint: "sm" },
    aside: { width: 300, breakpoint: "sm" },
    children: (appShell) => [
      AppShellHeader(h, { appShell, zIndex: 100 }).children("Header"),
      AppShellNavbar(h, { appShell, zIndex: 300 }).children("Navbar"),
      AppShellAside(h, { appShell, zIndex: 300 }).children("Aside")
    ]
  })
```

## Control transitions

Use the `transitionDuration` and `transitionTimingFunction` options on the `AppShell` component to control section animations:

```ts
import { AppShell } from "mantine-effect"

const view = (h) =>
  AppShell(h, {
    transitionDuration: 500,
    transitionTimingFunction: "ease",
    children: (appShell) => [/* AppShell content */]
  })
```

## disabled prop

Set the `disabled` option on the `AppShell` component to prevent all sections except `AppShellMain` from rendering.
This is useful when you want to hide the shell on certain pages of your application.

```ts
import { AppShell } from "mantine-effect"

const view = (h) =>
  AppShell(h, {
    disabled: true,
    children: (appShell) => [/* AppShell content */]
  })
```

:::Note{tone="port" title="Effect UI"}
With `disabled`, the root drops the header, navbar, aside and footer from its content when it is built, at any
depth of its elements. A section placed inside another component's slot isn't reached.
:::

## AppShell.Section component

`AppShellSection` is used to create organized areas within `AppShellNavbar` and `AppShellAside`.
Since these components are flexbox containers with `flex-direction: column`, the `AppShellSection`
component with the `grow` option will expand to fill the available space and can be made scrollable by
putting a [ScrollArea](/core/scroll-area) in it.

In the following example:

- The first and last sections (header and footer) take only the space needed for their content
- The middle section with `grow` takes all the remaining space and becomes scrollable when content exceeds the available height

```ts
import { AppShell, AppShellMain, AppShellNavbar, AppShellSection, ScrollArea } from "mantine-effect"

const view = (h) =>
  AppShell(h, {
    navbar: { width: 300, breakpoint: 0 },
    children: (appShell) => [
      AppShellNavbar(h, { appShell }).children(
        AppShellSection(h, { appShell }).children("Navbar header"),
        AppShellSection(h, { appShell, grow: true, mih: 0 }).children(
          ScrollArea(h, {
            h: "100%",
            children: "Navbar main section that will expand to fill available space"
          })
        ),
        AppShellSection(h, { appShell }).children("Navbar footer – always at the bottom")
      ),
      AppShellMain(h, { appShell }).children("Main")
    ]
  })
```

:::Note{tone="port" title="Effect UI"}
`AppShellSection`'s `component` takes a tag name only, so Mantine's `component={ScrollArea}` (a section that is
itself the scroll area) isn't available. Put a `ScrollArea` with `h: "100%"` in a growing section instead, as
above.
:::

## Semantic elements

Important: do not use a `<main>` element inside `AppShellMain`, as only one `<main>` element is allowed per page.

| Component | Root HTML element |
| --- | --- |
| `AppShellHeader` | `header` |
| `AppShellFooter` | `footer` |
| `AppShellMain` | `main` |
| `AppShellNavbar` | `nav` |
| `AppShellAside` | `aside` |
| `AppShellSection` | `div` |

## CSS variables

| Variable | Description |
| --- | --- |
| `--app-shell-navbar-width` | Navbar width |
| `--app-shell-navbar-offset` | Navbar offset |
| `--app-shell-aside-width` | Aside width |
| `--app-shell-aside-offset` | Aside offset |
| `--app-shell-header-height` | Header height |
| `--app-shell-header-offset` | Header offset |
| `--app-shell-footer-height` | Footer height |
| `--app-shell-footer-offset` | Footer offset |

Example of using CSS variables in styles:

```scss
.main {
  min-height: calc(100dvh - var(--app-shell-header-height));
}
```

These variables are defined on `:root` by default, but on the `AppShell` root element when the
`resize` option is set or `mode: "static"` is used – in these cases they are not available to elements
rendered outside of the `AppShell`, for example, in a `Modal` or `Drawer`.

:::Note{tone="port" title="Effect UI"}
`:root` is `cssVariablesSelector`'s default: the option stands in for `MantineProvider`'s setting of that name,
which Mantine's media styles read.
:::
