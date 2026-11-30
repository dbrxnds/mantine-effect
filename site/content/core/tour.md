---
title: Tour
description: Guide users through your application with interactive step-by-step tours
group: Overlays
props: Tour, TourStep, TourRoot, TourTooltip, TourOverlay, TourBeacon
styles: Tour
upstream: core/tour
source: components/Tour.ts
---

## Usage

`Tour` is a step-by-step guide for application onboarding. It highlights target elements
one by one and displays a tooltip with navigation controls next to each of them.
The steps are the `steps` option, a list built with `TourStep`.

:::Note{tone="port" title="Effect UI"}
Mantine's `Tour.Step` children become the `steps` list: `TourStep({ target, title, children })`
builds one step. The caller's Model owns `active` and `step`: `onStepChange` maps the step the user
asked for (Next, Back, the arrow keys, a beacon) to a message, and `onClose` is the message sent
when the tour asks to close (Skip, the close button, Finish, Escape, an overlay click).
:::

::Demo{id="usage"}

## Complex example

A dashboard onboarding tour: it starts with a centered welcome step, scrolls to targets
inside `ScrollArea` and changes `position` and `spotlightPadding` of individual steps.

::Demo{id="complex"}

## Beacon mode

Set `mode: "beacon"` to display pulsing beacons next to all targets instead of a sequential
walkthrough. Users can click beacons in any order to open tooltips. Beacons stay on the page
until `active` is set to `false`.

:::Note{tone="port" title="Effect UI"}
In beacon mode the open beacon is interaction state the tour keeps itself, so the demo passes no
`step` (Mantine's `defaultStep={-1}`). `onStepChange` still reports the beacon the user opened.
:::

::Demo{id="beacon"}

## Controlled

Use the `step` and `onStepChange` options to control the current step.

:::Note{tone="port" title="Effect UI"}
The step is always controlled: the caller's Model owns it, so there is no uncontrolled tour and no
`defaultStep`. Set `step` before you set `active` to start the tour at any step.
:::

::Demo{id="controlled"}

## Overlay configuration

- `withOverlay` – display the backdrop overlay, `true` by default
- `withOverlayInteraction` – allow users to interact with the highlighted element, `false` by default
- `closeOnOverlayClick` – close the tour when the overlay is clicked, `false` by default

Dropdowns rendered in a portal (`Select`, `Menu`, etc.) are displayed below the tour.
To use them with `withOverlayInteraction`, set their `zIndex` to a value greater than
the tour `zIndex`, for example `comboboxProps: { zIndex: 10001 }`.

:::Note{tone="port" title="Effect UI"}
There are no portals: the tour and the dropdowns are in the browser's top layer, where the element
shown last is on top whatever its `zIndex`. A `Select` or `Menu` opened from the highlighted
element while the tour runs shows above the tour without a `zIndex`.
:::

::Demo{id="overlay"}

## Step targets

The `target` option of `TourStep` accepts a CSS selector. A selector can name elements that are
mounted after the step is activated: the tour looks for the element again until one matches.

:::Note{tone="port" title="Effect UI"}
Mantine also accepts a ref. Effect UI has no element handles, so a target is always a selector:
give the element an `id` (through `attributes: { root: { id } }` on most components, or `id` on an
input) and pass `#that-id`.
:::

## Steps without target

Steps without `target` are displayed in the center of the screen. Use them for welcome
and completion screens.

::Demo{id="centered"}

## Custom content

A `TourStep`'s `children` can be any view. To build the tooltip layout yourself,
use the compound components: `TourRoot` hands the tour's context to its `children` closure, and
`TourOverlay`, `TourTooltip`, `TourTitle`, `TourBody`, `TourCloseButton`, `TourNavigation` and
`TourBeacon` take it. Compound components do not know your steps:

- Pass the total number of steps to `TourRoot` with the `stepsCount` option
- Find target elements yourself and pass them to `TourOverlay` (`targetRect`) and `TourTooltip` (`target`)
- Set a distinct `aria-label` on each `TourBeacon`
- To play the exit transition, set `mounted: false` on `TourTooltip` first and `active: false` on `TourRoot` after the transition ends

:::Note{tone="port" title="Effect UI"}
`TourTooltip` takes the target's selector as `target` (Mantine's `targetElement`). The overlay's
`targetRect` is data in your Model: the demo measures the target with a Subscription that runs
while the tour is active, as Mantine's demo does in an effect.
:::

::Demo{id="compound"}

## Tooltip position

Set `position` on `TourStep` to change the tooltip placement. If there is not enough
space, the tooltip flips to the opposite side. Use `position: "center"` to place the tooltip over
the center of the target, for example, when the target is too large to fit the tooltip on any side.

::Demo{id="position"}

## Custom labels

Use the `labels` option to translate navigation buttons:

::Demo{id="labels"}

## Styles API

::Demo{id="styles-api"}

## Keyboard navigation

Arrow keys are ignored while focus is inside the target element or an input.
Set `withKeyboardNavigation: false` to disable them.

| Key | Description | Condition |
| --- | --- | --- |
| ArrowRight | Go to the next step, closes the tour on the last step | guided mode only |
| ArrowLeft | Go to the previous step | guided mode only |
| Escape | Close the tour | closeOnEscape is true (default) |

## Accessibility

- The tooltip has `role="dialog"`, it is labelled by the step title and described by the step body
- Focus is moved to the tooltip when it opens and is returned to the previously focused element when the tour closes
- Focus is trapped inside the tooltip while the overlay is displayed
- Step counter changes are announced with `aria-live="polite"`
- Beacons are buttons labelled with `labels.beacon` and the step title, for example `Start tour: Settings`
