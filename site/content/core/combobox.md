---
title: Combobox
description: Create custom select, autocomplete or multiselect inputs
group: Combobox
props: Combobox, ComboboxOption, ComboboxTarget, ComboboxDropdown, ComboboxGroup
styles: Combobox
upstream: core/combobox
source: components/Combobox.ts
---

## Examples

This page contains only a small set of examples, as the full code of the demos is long.
You can find all 50+ examples on a [separate page](https://mantine.dev/combobox/?e=BasicSelect).

:::Note{tone="port" title="Effect UI"}
The Combobox examples page is not ported yet. The examples below are the ones on this page.
:::

## Usage

`Combobox` provides a set of view functions to create custom select, multiselect or autocomplete components.
The component is very flexible – you have full control of the rendering and logic.

::Demo{id="select"}

:::Note{tone="port" title="Effect UI"}
Mantine's compound `<Combobox>` with `Combobox.Target`, `Combobox.Dropdown`, `Combobox.Options`
and `Combobox.Option` is `Combobox(h, { …, view })`: `view` gets the `combobox` and hands it to
each part, `ComboboxTarget(combobox, …)`, `ComboboxDropdown(combobox)`, `ComboboxOptions(combobox)`,
`ComboboxOption(combobox, { value })`. The options the keyboard walks are listed up front in
`items`, in the order they are drawn: every `ComboboxOption` value must be there.
:::

## useCombobox hook

In Mantine, the `useCombobox` hook provides a combobox store. The store contains the current state of the component
and handlers to update it, and is passed to the `store` prop of `Combobox`.

:::Note{tone="port" title="Effect UI"}
There is no store to create. The state the store holds is split by who owns it:

- Whether the dropdown is open is yours: it lives in your Model and is passed as `opened`.
  The combobox asks to change it with the `onDropdownOpen` and `onDropdownClose` messages.
- The text of the target (or of `ComboboxSearch`) is yours too: `search` and `onSearchChange`.
- The highlighted option, the keyboard, focus and placement are interaction state that nobody outside
  would store: `Combobox` keeps them in a headless component of its own (`ComboboxStore`, built on
  the `@effect/ui-kit` `Combobox`).

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Combobox } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ RequestedOpenCombobox: {}, RequestedCloseCombobox: {} })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ opened: false }),
  update: {
    RequestedOpenCombobox: ($) => $.evolve({ opened: true }),
    RequestedCloseCombobox: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    Combobox(h, {
      opened: model.opened,
      onDropdownOpen: Msg.RequestedOpenCombobox(),
      onDropdownClose: Msg.RequestedCloseCombobox(),
      items: [],
      view: (combobox) => [/* Your implementation */]
    })
})
```
:::

## useCombobox options

Mantine's `useCombobox` hook accepts an options object with the following properties. Each one is an
option of `Combobox` in the port:

| `useCombobox` option | `Combobox` option |
| --- | --- |
| `defaultOpened` | none: `opened` is always yours, start it in `init` |
| `opened` | `opened` |
| `onOpenedChange` | `onDropdownOpen` and `onDropdownClose` |
| `onDropdownClose(eventSource)` | `onDropdownClose`, a message without the event source |
| `onDropdownOpen(eventSource)` | `onDropdownOpen`, a message without the event source |
| `loop` | `loop`, `true` by default |
| `scrollBehavior` | none: the kit scrolls the highlighted option into view |

## Combobox store

Mantine's Combobox store has these properties. In the port, each is an option, a message or something the
combobox does by itself:

| Store property | In the port |
| --- | --- |
| `dropdownOpened` | your Model's field, passed as `opened` |
| `openDropdown`, `closeDropdown`, `toggleDropdown` | set the field in `update`; with `targetType: "button"` a press on the target toggles the dropdown |
| `selectedOptionIndex`, `selectOption` | the highlighted option, kept by the combobox |
| `selectActiveOption` | the dropdown opens on the option of `value` |
| `selectFirstOption` | `selectFirstOptionOnChange`, `selectFirstOptionOnDropdownOpen` |
| `selectNextOption`, `selectPreviousOption` | the arrow keys, handled by the combobox |
| `resetSelectedOption` | done when the dropdown closes |
| `clickSelectedOption` | Enter, handled by the combobox |
| `updateSelectedOptionIndex` | done when `items` change |
| `listId`, `setListId` | written by the combobox on the list and the target |
| `searchRef`, `focusSearchInput` | `ComboboxSearch` gets focus when the dropdown opens |
| `targetRef`, `focusTarget` | focus goes back to the target when the dropdown closes |

## useCombobox handlers

In Mantine, store handlers control `Combobox` state. For example, to open the dropdown, a button calls the
`openDropdown` handler. In the port, the button sends a message and `update` sets the field `opened` reads:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Combobox } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedOpen: {}, RequestedCloseCombobox: {} })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ opened: false }),
  update: {
    ClickedOpen: ($) => $.evolve({ opened: true }),
    RequestedCloseCombobox: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    h.div.children(
      Button(h, { onPress: Msg.ClickedOpen() }).children("Open dropdown"),
      Combobox(h, {
        opened: model.opened,
        onDropdownClose: Msg.RequestedCloseCombobox(),
        items: [],
        view: (combobox) => [/* Your implementation */]
      })
    )
})
```

Mantine's demos often call `selectFirstOption` when the dropdown is opened and `resetSelectedOption`
when it is closed. In the port, set `selectFirstOptionOnDropdownOpen`; the highlight is reset when the
dropdown closes:

```ts
Combobox(h, {
  opened: model.opened,
  onDropdownOpen: Msg.RequestedOpenCombobox(),
  onDropdownClose: Msg.RequestedCloseCombobox(),
  selectFirstOptionOnDropdownOpen: true,
  items,
  view: (combobox) => [/* Your implementation */]
})
```

## Combobox.Target

`ComboboxTarget` marks the target element of the dropdown: it sets `aria-*` attributes
and adds keyboard event listeners to it.

`ComboboxTarget(combobox, element)` takes the element builder of the target: a `<button>` (with
`targetType: "button"`) or an `<input>`. Mantine components that take a `component` option, such as
[Button](/core/button/) or [InputBase](/core/input/#inputbase-component), take it as their element:
`Button(h, { component: ComboboxTarget(combobox, h.button) })`.

Example of using `ComboboxTarget` with an `<input>` in the frame of [TextInput](/core/text-input/):

::Demo{id="autocomplete"}

:::Note{tone="port" title="Effect UI"}
`TextInput` has no `component` option and `InputBase`'s takes container elements only, so a
combobox `<input>` can't be passed to them. `renderInputBase`, the function `InputBase` and
`TextInput` are built on, draws the label, description, error and sections around any field, and
the demos use it for an `<input>` target. The input's text is the combobox's `search`.
:::

Example of using `ComboboxTarget` with [Button](/core/button) component:

::Demo{id="button"}

## Split events and dropdown targets

In some cases, you might need to use different elements as an events target and as a dropdown.
Use `ComboboxEventsTarget` to add `aria-*` attributes and keyboard event handlers, and
`ComboboxDropdownTarget` to position the dropdown relative to the target.

You can have as many `ComboboxEventsTarget` as you need, but only one `ComboboxDropdownTarget`
per `Combobox`.

Example of using `ComboboxEventsTarget` and `ComboboxDropdownTarget` with [PillsInput](/core/pills-input) component
to create a searchable multiselect component:

::Demo{id="searchable-multiselect"}

:::Note{tone="port" title="Effect UI"}
Pass the `combobox` to `PillsInput`: its box becomes the `ComboboxDropdownTarget` and its
`PillsInputField` the `ComboboxEventsTarget`. The combobox takes only one events target, the
`<input>` it drives. `PillsInputField` has no `onKeyDown` option: the demo adds its Backspace
handler with the field's `part` option, which applies to the field's `<input>` builder before the
combobox's own handlers.
:::

## Update selected option index

In Mantine, the `updateSelectedOptionIndex` handler is required to be called when options list changes.
Usually, the options list changes when options are filtered based on the search query.

In the port, the combobox follows `items`: pass the filtered options, and it keeps the highlight on the
option it was on, or clears it when that option is gone.

Example of a searchable select component:

::Demo{id="searchable-select"}

## Search input

If you prefer search input inside the dropdown, use `ComboboxSearch`, with `targetType: "button"` so
that the target is the button and the search the input. The search input gets focus when the dropdown
opens, and focus goes back to the target when it closes:

::Demo{id="button-search"}

## Select first option

Set `selectFirstOptionOnChange` to select the first option as the user types. It is useful
if you want to select the first option when user searching for options in the list.
If there are no options available, it will do nothing.

::Demo{id="select-first-option"}

## Active option

Set `active` option on `ComboboxOption` to mark it as active.
By default, an active option does not have any styles, you can use `data-combobox-active`
[data attribute](/styles/data-attributes) to style it.

The dropdown opens on the option of the combobox's `value`, as Mantine's `combobox.selectActiveOption`
does when it is called on open. Mantine's `onDropdownOpen` gets the event source (keyboard or mouse);
the port's doesn't, and the combobox highlights the active option either way:

::Demo{id="active-option"}

## Options groups

Render `ComboboxOption` inside `ComboboxGroup` to create options group.
`ComboboxGroup` label will be automatically hidden if the group does not have any
children. Give each item of `items` the `group` it is drawn in.

::Demo{id="groups"}

## Scrollable list

Set `max-height` style on either `ComboboxDropdown` or `ComboboxOptions` to make the
options list scrollable. You can use `mah` [style prop](/styles/style-props) to set
`max-height`.

::Demo{id="native-scroll"}

## Scrollable list with ScrollArea

You can also use [ScrollArea or ScrollAreaAutosize](/core/scroll-area) components
instead of native scrollbars:

::Demo{id="scroll-area"}

## Fit dropdown to viewport height

Set `floatingHeight: "viewport"` to make the dropdown grow to fill the available vertical
space in the viewport. The dropdown size is recalculated automatically when the trigger
position changes. When the option is set, the `flip` middleware is disabled – the dropdown
always opens in the configured direction and is constrained to the viewport edges instead
of flipping to the other side.

The dropdown exposes a `--combobox-floating-options-max-height` CSS variable equal to the
available height minus the dropdown padding. Pass it as `mah` to your `ScrollAreaAutosize`
(or use it on any element you want to scroll within the bounded dropdown):

::Demo{id="floating-height"}

## Hide dropdown

Set `hidden` option on `ComboboxDropdown` to hide the dropdown. For example,
it can be useful when you want to show the dropdown only when there is at least
one option available:

::Demo{id="hidden-dropdown"}

## Control dropdown opened state

The dropdown opened state is always yours: pass `opened` from your Model. Leave out
`onDropdownOpen` and `onDropdownClose` to open and close it only from your own controls:

::Demo{id="controlled-dropdown"}

## Popover props

`Combobox` supports most of [Popover](/core/popover) options. For example,
you can control dropdown position with `position` option and disable Floating UI
middlewares with `middlewares` option:

::Demo{id="dropdown-position"}

:::Note{tone="port" title="Effect UI"}
The dropdown is drawn in the top layer by `@effect/ui-kit`'s positioning instead of Floating UI and a
portal. `middlewares` map to its collision avoidance: `flip` and `shift`, and `size`.
:::

## Without dropdown

You can use `Combobox` without dropdown. To do so, use `ComboboxEventsTarget` instead
of `ComboboxTarget`:

::Demo{id="no-dropdown"}

::StylesApiSelectors{component="Combobox"}

::Demo{id="styles-api"}

:::Note{tone="port" title="Effect UI"}
The combobox drives one `<input>`. Mantine's Styles API demo has a `TextInput` target and a
`Combobox.Search`; here the target is a button (`targetType: "button"`) so that `ComboboxSearch` is
the input.
:::

## Virtualization

In Mantine, the `useVirtualizedCombobox` hook can be used to create comboboxes with virtualized options list.
Note that due to the nature of virtualization, the hook requires some additional configuration
compared to the `useCombobox` hook. In `useVirtualizedCombobox` hook all operations related to
option indexing do not rely on the actual DOM structure, instead, you need to preserve values in
state and pass them to the hook.

`useVirtualizedCombobox` does not depend on any specific virtualization library.
Mantine's examples use [@tanstack/react-virtual](https://tanstack.com/virtual/latest) and
[react-virtuoso](https://virtuoso.dev/).

:::Note{tone="port" title="Effect UI"}
The port has no `useVirtualizedCombobox`, and `Combobox` draws every option it is given: its
options aren't virtualized, so Mantine's two virtualization demos are not ported. The
`@effect/ui-kit` `Combobox` underneath supports a virtualized list (its `virtualized` prop and
`Highlighted` event, with `VirtualList`), but the port's `Combobox` doesn't pass them on yet. For
large data sets, filter the options and draw a limited number of them, as
[Select](/core/select)'s `limit` does.
:::

Mantine's hook options:

```tsx
export interface UseVirtualizedComboboxOptions {
  /** Default value for `dropdownOpened`, `false` by default */
  defaultOpened?: boolean;

  /** Controlled `dropdownOpened` state */
  opened?: boolean;

  /** Called when `dropdownOpened` state changes */
  onOpenedChange?: (opened: boolean) => void;

  /** Called when dropdown closes */
  onDropdownClose?: (eventSource: ComboboxDropdownEventSource) => void;

  /** Called when dropdown opens */
  onDropdownOpen?: (eventSource: ComboboxDropdownEventSource) => void;

  /** Determines whether arrow key presses should loop though items (first to last and last to first), `true` by default */
  loop?: boolean;

  /** Function to determine whether the option is disabled */
  isOptionDisabled?: (optionIndex: number) => boolean;

  /** Total number of options in the virtualized list. Required for proper keyboard navigation and index calculations. */
  totalOptionsCount: number;

  /** Function that returns the id of the option at the given index. Required for setting aria attributes and element references. */
  getOptionId: (index: number) => string | null;

  /** Current selected option index. Must be controlled by parent component. */
  selectedOptionIndex: number;

  /** Callback to update the selected option index. Called when user navigates or selects options. */
  setSelectedOptionIndex: (index: number) => void;

  /** Currently active/highlighted option index. Used to determine which option to select when selectActiveOption is called. */
  activeOptionIndex?: number;

  /** Called when the selected option is submitted (e.g., via Enter key or clicking). Receives the selected option index. */
  onSelectedOptionSubmit: (index: number) => void;
}
```
