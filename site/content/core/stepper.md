---
title: Stepper
description: Display content divided into a steps sequence
group: Navigation
props: Stepper, StepperStep
styles: Stepper
upstream: core/stepper
source: components/Stepper.ts
---

## Usage

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
`Stepper.Step` children are the `steps` option, one object per step with its options and its content as `children`, and `Stepper.Completed` is the `completed` option. `active` is a value of your component's Model; `onStepClick` maps a click on a selectable step to a message. Each step's completed icon has its own transition, so two Steppers under one parent need a `key`.
:::

## Allow step select

To disable step selection, set the `allowStepSelect` option on the step.
It can be used to prevent the user from reaching the next steps while letting them go back and forth between steps they've already reached before:

::Demo{id="allow-step-select"}

## Disable next steps selection

Another way to disable the selection of upcoming steps is to use the `allowNextStepsSelect` directly on the `Stepper` component.
This is useful when you don't need to control the behavior specifically for each step.

::Demo{id="allow-next-steps-select"}

## Color, radius and size

::Demo{id="configurator"}

Component size is controlled by two options: `size` and `iconSize`.
The `size` option controls icon size, label and description font size.
`iconSize` allows you to overwrite the icon size separately from other size values:

::Demo{id="icon-size-configurator"}

## With custom icons

You can replace the step icon by setting the `icon` option on the step.
To change the completed check icon, set `completedIcon` on the `Stepper` component.
You can use any view as an icon: an element, a string, a number, or a function of the step index:

::Demo{id="icons"}

You can use `Stepper` with icons only. Note that in this case, you will have to
set `aria-label` or `title` on the step to make it accessible:

::Demo{id="icons-only"}

:::Note{tone="port" title="Effect UI"}
The port's steps take no attributes of their own, so a step's `aria-label` or `title` can't be set. Give an icon-only step a `label` of [VisuallyHidden](/core/visually-hidden) text instead.
:::

You can also change the completed icon for each step, for example, to indicate an error state:

::Demo{id="step-color"}

## Vertical orientation

::Demo{id="orientation"}

## Label position

Set `labelPosition: "bottom"` to display the step label and description below the step icon:

::Demo{id="label-position"}

## Icon position

To change the step icon and body arrangement, set `iconPosition: "right"`:

::Demo{id="icon-position"}

## Loading state

To indicate the loading state, set the `loading` option on the step; the `Loader` will replace the step icon.
You can configure the default loader in the [theme](/theming/theme-object/).

::Demo{id="loading"}

::StylesApiSelectors{component="Stepper"}

::Demo{id="styles-api"}

Examples of styles customization with Styles API:

::Demo{id="styles-api-2"}

::Demo{id="styles-api-3"}

## Get step ref

Mantine gives refs of the step button and stepper root element (div).

:::Note{tone="port" title="Effect UI"}
There are no refs in Effect UI. Work that needs an element's node is a mount on an element you render, such as a wrapper around the `Stepper`; from its node, the steps are the buttons with Mantine's static class `mantine-Stepper-step`.
:::

## Wrap Stepper.Step

`Stepper` reads its steps from the `steps` list, in order. A step is data, not a component, so there's nothing to wrap: put custom content in a step's `children` instead.

```ts
import { Stepper } from "mantine-effect"

// A view function for a step's content
const WillWork = (h) => h.div.children("This will work as expected!")

const view = (h) =>
  Stepper(h, {
    active: 1,
    steps: [
      { label: "Regular step", children: "First step" },
      { label: "Step with custom content", children: WillWork(h) },
      { label: "Regular step", children: "Third step" }
    ]
  })
```

## Accessibility

Steps render a button element; give a step a `label` or `description` to make it visible for screen readers:

```ts
Stepper(h, {
  active: 0,
  steps: [
    // Not ok, no label for screen reader
    {},

    // Ok, label and description
    { label: "Step 1", description: "Create an account" }
  ]
})
```

## Keyboard Navigation

Stepper supports full keyboard navigation:

- **Tab / Shift+Tab** - Move focus between clickable steps
- **Space / Enter** - Activate the focused step
- Each step is a button element with proper ARIA attributes

Inactive steps that are not clickable are skipped during Tab navigation. The tabIndex is automatically managed based on whether a step is clickable or not.
