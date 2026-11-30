---
title: Accordion
description: Divide content into collapsible sections
group: Data display
props: Accordion, AccordionItem, AccordionControl, AccordionPanel
styles: Accordion
upstream: core/accordion
source: components/Accordion.ts
---

## Usage

Accordion allows users to expand and collapse sections of content.
It helps manage large amounts of information in a limited space
by showing only section headers initially and revealing content upon interaction.

Accordion is commonly used for:

- FAQ sections: displaying questions as headers with answers revealed when clicked
- Forms: organizing long forms into sections, for example, personal info, shipping, and payment
- Menus: nested navigation in sidebars or mobile views

::Demo{id="configurator"}

:::Note{tone="port" title="Effect UI"}
`Accordion.Item`, `Accordion.Control` and `Accordion.Panel` are parts: the `view` closure gets `accordion.item(options, view)`, whose own closure gets `control(options)` and `panel(options)`. `control` returns the builder of the control's label and `panel` the builder of the panel's content. The demos' `data` is Mantine's `data.ts`, written into each demo.
:::

## order prop

The `order` option (used in all demos on this page) sets the heading level for the `Accordion.Control` root element.
According to [WAI-ARIA recommendations](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/),
it is required to use `h2`-`h6` heading levels to fit correctly within the outline of the page.

All examples on this page use `order: 3`, which means that all `button` elements of
`Accordion.Control` are wrapped with an `h3` tag (`h2` tags are used for the documentation sections).

The `order` option is not enforced by the library but is required if your application
must meet accessibility standards.

## Change chevron

Use the `chevron` option to change the chevron icon. When `chevron` is set,
the `chevronIconSize` option is ignored. To remove the chevron icon, use `chevron: null`.

To customize chevron styles, use [Styles API](/styles/styles-api/) with the
[data-rotate](/styles/data-attributes/) attribute. This attribute is set when the item
is opened if the `disableChevronRotation` option is not set.

Example of a custom chevron icon with rotation styles:

::Demo{id="chevron"}

## Custom control label

You can use any view as a label for `Accordion.Control` component.
When you use nested elements in `Accordion.Control`, it is recommended to
set `aria-label` attribute to make the control accessible for screen readers.

::Demo{id="label"}

:::Note{tone="port" title="Effect UI"}
The port's `item.control` has no option for the button's own attributes, and what you chain on it lands on the label, so Mantine's per-control `aria-label` can't be set. The Styles API's `attributes: { control: … }` sets attributes on every control at once.
:::

## With icons

Use the `icon` option to display any element in the left section of the `Accordion.Control`:

::Demo{id="icons"}

## Change transition

To change transition duration, set the `transitionDuration` option:

::Demo{id="custom-transitions"}

To disable transitions, set `transitionDuration` to 0:

::Demo{id="disable-transitions"}

## Default opened items

`Accordion` is controlled: the open items are a value of your component's Model. Start the Model with the items that should be open.

For `multiple: false`, the value is a string, or `null` when every item is closed:

```ts
// Second item will be opened by default
init: () => ({ value: "item-2" })
```

For `multiple: true`, the value is an array of strings:

```ts
// Both items are opened by default
init: () => ({ value: ["item-1", "item-2"] })
```

:::Note{tone="port" title="Effect UI"}
Mantine's uncontrolled `defaultValue` isn't ported: the Accordion keeps no state, so `value` is required.
:::

## Control opened state

For `multiple: false`, set `value` as string:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Accordion } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ToggledItem: { value: Schema.NullOr(Schema.String) } })

const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: null }),
  update: ($, { value }) => $.evolve({ value }),
  view: (h, model) =>
    Accordion(h, {
      value: model.value,
      onChange: (value) => Msg.ToggledItem({ value }),
      view: (accordion) => [
        accordion.item({ value: "item-1" }, (item) => [/* item-1 */]),
        accordion.item({ value: "item-2" }, (item) => [/* item-2 */])
      ]
    })
})
```

For `multiple: true`, set `value` as an array of strings:

```ts
const Msg = UiSchema.TaggedEnum({ ToggledItems: { value: Schema.Array(Schema.String) } })

const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.Array(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: [] }),
  update: ($, { value }) => $.evolve({ value }),
  view: (h, model) =>
    Accordion(h, {
      multiple: true,
      value: model.value,
      onChange: (value) => Msg.ToggledItems({ value }),
      view: (accordion) => [
        accordion.item({ value: "item-1" }, (item) => [/* item-1 */]),
        accordion.item({ value: "item-2" }, (item) => [/* item-2 */])
      ]
    })
})
```

## Disable collapse

By default, in single mode (`multiple: false`) the open item can always be toggled closed,
which leaves the Accordion fully collapsed. Set the `disableCollapse` option to prevent this:
once an item is open, clicking its control again is a no-op, and the only way to change state
is to open a different item. This is useful for settings panels, stepper-style flows and FAQ
pages where one section should always stay visible.

`disableCollapse` only prevents collapsing an already-open item – it does not force an item
open on mount. To guarantee that one item is open from the start, start the Model's `value` with it.

The option has no effect when `multiple` is set, as multiple mode already allows any combination
of opened and closed items.

::Demo{id="disable-collapse"}

## Compose controls

Putting a button or link inside `Accordion.Control` is a common mistake when
using Accordion. The `Accordion.Control` root element is a `button`. Putting interactive
elements inside other interactive elements is forbidden – browsers don't allow a button
inside a button, so don't write the following:

```ts
// ❌ Incorrect usage: do not do this
accordion.item({ value: "item-1" }, (item) => [
  item.control().children(
    Group(h).children(h.span.children("Control 1"), h.button.children("My action"))
  ),
  item.panel().children("Panel 1")
])
```

Instead of putting interactive elements inside the `Accordion.Control`, render them
next to it. For example, you can add an [ActionIcon](/core/action-icon/) or [Menu](/core/menu/)
to the right side of the original control. If you need to display an interactive element
over the `Accordion.Control`, use `position: absolute` instead.

::Demo{id="side-controls"}

## Disabled items

Set the `disabled` option on the `Accordion.Control` component to disable it.
When you disable items, users cannot activate them with the mouse or keyboard,
and arrow key navigation will skip them:

::Demo{id="disabled"}

## Unstyled Accordion

Set the `unstyled` option on the Accordion component to remove all non-essential
library styles. Use the `unstyled` option to style the component with the
[Styles API](/styles/styles-api/) without overriding any styles.

::Demo{id="unstyled"}

::StylesApiSelectors{component="Accordion"}

::Demo{id="styles-api"}

Example of using [Styles API](/styles/styles-api/) to customize Accordion styles:

::Demo{id="customize"}

## TypeScript

The `AccordionOptions` type exported from `mantine-effect` is a generic that accepts the message type and a boolean type
describing the `multiple` state:

```ts
import type { AccordionOptions } from "mantine-effect"

type MultipleAccordionOptions<Msg> = AccordionOptions<Msg, true>
type DefaultAccordionOptions<Msg> = AccordionOptions<Msg, false>
```

## Accessibility

The Accordion component implements the [WAI-ARIA accessibility pattern](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/).

## Keyboard interactions

| Key | Description |
| --- | --- |
| ArrowDown | Moves focus to next item |
| ArrowUp | Moves focus to previous item |
| Home | Moves focus to first item |
| End | Moves focus to last item |
| Space/Enter | Toggles focused item opened state |
