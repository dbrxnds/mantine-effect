---
title: MultiSelect
description: Custom searchable multi select
group: Combobox
props: MultiSelect
upstream: core/multi-select
source: components/MultiSelect.ts
styles: MultiSelect
---

::ComboboxDisclaimer{component="MultiSelect"}

## Usage

`MultiSelect` provides a way to enter multiple values.
`MultiSelect` is similar to [TagsInput](/core/tags-input), but it does not allow entering custom values.

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
`MultiSelect` has no internal state: the Model owns the `value`, whether the dropdown is open
(`dropdownOpened`) and the search text (`searchValue`). The options that report a change return a
message: `onChange`, `onDropdownOpen`, `onDropdownClose` and `onSearchChange`. There is no
`defaultValue`, `defaultDropdownOpened` or `defaultSearchValue`. Every demo on this page is a
component whose Model holds these values.
:::

## Loading state

Set `loading` option to display a loading indicator. By default, the loader is displayed on the right side of the input.
You can change the position with the `loadingPosition` option to `'left'` or `'right'`. This is useful for async operations like API calls, searches, or validations:

::Demo{id="loading"}

## Controlled

The `MultiSelect` value must be an array of strings; other types are not supported.
`onChange` is called with an array of strings as a single argument and returns the message that
updates the Model:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { MultiSelect } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  PickedValues: { value: Schema.Array(Schema.String) },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.Array(Schema.String), opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ value: [], opened: false }),
  update: {
    PickedValues: ($, { value }) => $.evolve({ value }),
    RequestedOpen: ($) => $.evolve({ opened: true }),
    RequestedClose: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    MultiSelect(h, {
      data: [],
      value: model.value,
      onChange: (value) => Msg.PickedValues({ value }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpen(),
      onDropdownClose: Msg.RequestedClose()
    })
})
```

## Clearable

Set the `clearable` option to display the clear button in the right section. The button is not displayed
when:

- The component does not have a value
- The component is disabled
- The component is read only

::Demo{id="clearable"}

::ClearSectionMode{component="MultiSelect"}

::Demo{id="clear-section-mode"}

## Searchable

Set the `searchable` option to allow filtering options by user input:

::Demo{id="searchable"}

## Controlled search value

You can control the search value with the `searchValue` and `onSearchChange` options:

```ts
// In the view of a component whose Model has `search`
MultiSelect(h, {
  searchable: true,
  searchValue: model.search,
  onSearchChange: (search) => Msg.UpdatedSearch({ search }),
  data: [],
  value: model.value,
  dropdownOpened: model.opened
})
```

:::Note{tone="port" title="Effect UI"}
The search text is always the Model's: without `searchValue` it stays empty, so a searchable
`MultiSelect` needs `searchValue` and `onSearchChange`. A pick asks for an empty search through
`onSearchChange` (`clearSearchOnChange`, on by default).
:::

## Nothing found

Set the `nothingFoundMessage` option to display a given message when no options match the search query
or there is no data available. If the `nothingFoundMessage` option is not set, the `MultiSelect` dropdown will be hidden.

::Demo{id="nothing-found"}

## Checked option icon

Set `checkIconPosition` option to `left` or `right` to control position of check icon in active option.
To remove the check icon, set `withCheckIcon: false`. To align unchecked labels with checked ones, set `withAlignedLabels` option.

::Demo{id="check-icon"}

## Max selected values

You can limit the number of selected values with the `maxValues` option. This will not allow adding more values
once the limit is reached.

::Demo{id="max-values"}

## Hide selected options

To remove selected options from the list of available options, set the `hidePickedOptions` option:

::Demo{id="hide-picked-options"}

::ComboboxData{component="MultiSelect"}

## Value type

`MultiSelect` supports string values: an option's `value` is a string, and `value` and `onChange`
use `ReadonlyArray<string>`.

:::Note{tone="port" title="Effect UI"}
Mantine also accepts numbers and booleans as values, inferred or set with a type argument
(`MultiSelect<MultiSelectValue>`). The port reads numbers and booleans in `data` as their string
form and takes no type argument: convert the values in `update` when the Model needs another type.
:::

::ComboboxFiltering{component="MultiSelect"}

::Demo{id="search"}

## Sort options

By default, options are sorted by their position in the data array. You can change this behavior
with the `filter` function:

::Demo{id="sort"}

## Fuzzy search with fuse.js

You can implement fuzzy search using the [fuse.js](https://fusejs.io/) library to match options
even with typos or partial matches:

```ts
import Fuse from "fuse.js"
import type { ComboboxItem, OptionsFilter } from "mantine-effect"

const optionsFilter: OptionsFilter = ({ options, search }) => {
  if (!search.trim()) {
    return options
  }

  const fuse = new Fuse(options as Array<ComboboxItem>, {
    keys: ["label"],
    threshold: 0.3,
    minMatchCharLength: 1
  })

  return fuse.search(search).map((result) => result.item)
}

// In the view of a component whose Model has `value`, `search` and `opened`
MultiSelect(h, {
  label: "What countries have you visited?",
  placeholder: "Pick values",
  data: ["Great Britain", "Russian Federation", "United States", "Germany", "France"],
  filter: optionsFilter,
  searchable: true,
  searchValue: model.search,
  onSearchChange: (search) => Msg.UpdatedSearch({ search }),
  value: model.value,
  onChange: (value) => Msg.PickedValues({ value }),
  dropdownOpened: model.opened,
  onDropdownOpen: Msg.RequestedOpen(),
  onDropdownClose: Msg.RequestedClose()
})
```

:::Note{tone="port" title="Effect UI"}
The docs don't bundle fuse.js, so this example has no live demo. `filter` takes Mantine's
`OptionsFilter` as it is: the code above works once fuse.js is installed in your app.
:::

::ComboboxLargeData{component="MultiSelect"}

::Demo{id="limit"}

## renderOption

The `renderOption` callback allows you to customize option rendering. It is called with the option object and
checked state. The function must return the option's content (a view).

::Demo{id="render-option"}

## renderPill

The `renderPill` callback allows you to customize pill rendering. The function receives the option (that was passed to data), value, onRemove and disabled. It must return the pill (a view).

::Demo{id="render-pill"}

:::Note{tone="port" title="Effect UI"}
`onRemove` is the message that removes the value, not a function: pass it on as the pill's
`onRemove`.
:::

## Reorder pills

Set the `withPillsReorder` option to allow reordering pills. Dropping a pill before or after
another pill updates the component value accordingly. Reordering is automatically disabled
when `disabled` or `readOnly` is set.

You can reorder pills with a mouse (drag-and-drop) or keyboard:

- Pills are not part of the `Tab` order. With focus on the input, press `ArrowLeft` (when the
  caret is at the start of the input) to move focus to the last pill.
- `ArrowLeft` and `ArrowRight` move focus between pills (RTL-aware). Pressing `ArrowRight` on
  the last pill returns focus to the input.
- `Alt + ArrowLeft` and `Alt + ArrowRight` reorder the focused pill (RTL-aware).

Focus follows the moved pill so multiple moves can be chained without re-focusing.

If you use a custom pill renderer with the `renderPill` option, spread the `reorderProps` from
the render callback payload onto the focusable pill root element to keep reordering working.
`reorderProps` carries the `tabIndex`, `data-mantine-pill-index` attribute and the keyboard
handler that drive keyboard reorder, so it must land on the element the user can focus.

:::Note{tone="port" title="Effect UI"}
The port doesn't have `withPillsReorder` yet: pills can't be reordered by drag-and-drop or keyboard,
and `renderPill` gets no `reorderProps`. Mantine's demo, a `MultiSelect` whose pills can be
dragged, has no port.
:::

## Scrollable dropdown

By default, the options list is wrapped with [ScrollArea.Autosize](/core/scroll-area).
You can control the dropdown max-height with the `maxDropdownHeight` option if you do not change the default settings.

If you want to use native scrollbars, set `withScrollArea: false`. Note that in this case,
you will need to change the dropdown styles with [Styles API](/styles/styles-api).

::Demo{id="scroll-area"}

## Fit dropdown to viewport height

Set `floatingHeight: "viewport"` to make the dropdown grow to fill the available vertical
space in the viewport. The `flip` middleware is disabled in this mode – the dropdown
always opens in the configured direction and is constrained to the viewport edges instead
of flipping to the other side. Useful when working with large option lists:

::Demo{id="floating-height"}

## Group options

::Demo{id="groups"}

## Disabled options

When an option is disabled, it cannot be selected and is ignored in keyboard navigation.
Note that the user can still enter a disabled option as a value. If you want to prohibit certain values,
filter them out in `update` when the `onChange` message arrives.

::Demo{id="disabled-options"}

::ComboboxProps{component="MultiSelect"}

## Inside Popover

To use `MultiSelect` inside popover, you need to set `withinPortal: false`:

::Demo{id="within-popover"}

:::Note{tone="port" title="Effect UI"}
The dropdown renders in the top layer, never in a portal, so `MultiSelect` works inside a popover as
it is: there is no `withinPortal` to set.
:::

## Control dropdown opened state

You can control the dropdown opened state with the `dropdownOpened` option. Additionally,
you can use `onDropdownClose` and `onDropdownOpen` to listen to dropdown opened state changes.

::Demo{id="dropdown-opened"}

:::Note{tone="port" title="Effect UI"}
`dropdownOpened` is always the Model's. `onDropdownOpen` and `onDropdownClose` are the messages the
component sends to ask for a change; leave them out, as in this demo, and only your own messages
open and close the dropdown.
:::

## Dropdown position

By default, the dropdown is displayed below the input if there is enough space; otherwise it is displayed above the input.
You can change this behavior by setting the `position` and `middlewares` options, which are passed down to the
underlying [Popover](/core/popover) component.

Example of a dropdown that is always displayed above the input:

::Demo{id="dropdown-position"}

## Dropdown width

To change the dropdown width, set the `width` option in `comboboxProps`. By default,
the dropdown width is equal to the input width.

::Demo{id="dropdown-width"}

## Dropdown offset

To change the dropdown offset, set the `offset` option in `comboboxProps`:

::Demo{id="dropdown-offset"}

## Dropdown animation

By default, dropdown animations are disabled. To enable them, you can set `transitionProps`,
which will be passed down to the underlying [Transition](/core/transition) component.

::Demo{id="dropdown-animation"}

## Dropdown padding

::Demo{id="dropdown-padding"}

## Dropdown shadow

::Demo{id="dropdown-shadow"}

::InputSections{component="MultiSelect"}

::Demo{id="sections"}

## Input props

::InputFeatures{component="MultiSelect" element="input"}

::Demo{id="configurator"}

## Read only

Set `readOnly` to make the input read-only. When `readOnly` is set,
`MultiSelect` will not show suggestions and will not call the `onChange` function.

::Demo{id="read-only"}

## Disabled

Set `disabled` to disable the input. When `disabled` is set,
the user cannot interact with the input and `MultiSelect` will not show suggestions.

::Demo{id="disabled"}

## Error state

::Demo{id="error"}

## Success state

::Demo{id="success"}

::StylesApiSelectors{component="MultiSelect"}

::Demo{id="styles-api"}

::GetElementRef{component="MultiSelect" refType="input"}

::InputAccessibility{component="MultiSelect"}

To set `aria-label` on the clear button, use `clearButtonProps`. Note that it is required
only when `clearable` is set.

```ts
import { MultiSelect } from "mantine-effect"

MultiSelect(h, {
  data: [],
  clearable: true,
  clearButtonProps: {
    "aria-label": "Clear input"
  },
  value: model.value,
  dropdownOpened: model.opened
})
```

## Backspace key

When the search input is empty and the user presses the `Backspace` key, the last selected item is removed. This behavior is built-in and cannot be disabled.
