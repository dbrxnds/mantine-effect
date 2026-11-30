---
title: Autocomplete
description: Autocomplete user input with any list of options
group: Combobox
props: Autocomplete
upstream: core/autocomplete
source: components/Autocomplete.ts
styles: Autocomplete
---

::ComboboxDisclaimer{component="Autocomplete"}

## Not a searchable select

`Autocomplete` is not a searchable select, it is a text input with suggestions.
Values are not enforced to be one of the suggestions – users can type anything.
If you need a searchable select, use the [Select](/core/select) component instead.
To learn more about the differences between `Autocomplete` and `Select`, check the
[help center article](https://help.mantine.dev/q/select-autocomplete-difference).

## Usage

`Autocomplete` provides users with a list of suggestions based on the input,
however users are not limited to suggestions and can type anything.

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
`Autocomplete` has no internal state: the Model owns the text (`value`) and whether the dropdown is
open (`dropdownOpened`). Typing, picking a suggestion and the clear button all come back through
`onChange`, which returns the message that updates the Model; `onDropdownOpen` and `onDropdownClose`
ask to open and close. There is no `defaultValue` or `defaultDropdownOpened`. Every demo on this page
is a component whose Model holds these values.
:::

## Loading state

Set `loading` option to display a loading indicator. By default, the loader is displayed on the right side of the input.
You can change the position with the `loadingPosition` option to `'left'` or `'right'`. This is useful for async operations like API calls, searches, or validations:

::Demo{id="loading"}

## Controlled

The `Autocomplete` value must be a string; other types are not supported.
`onChange` is called with a string value as a single argument and returns the message that updates
the Model:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Autocomplete } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  UpdatedValue: { value: Schema.String },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.String, opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ value: "", opened: false }),
  update: {
    UpdatedValue: ($, { value }) => $.evolve({ value }),
    RequestedOpen: ($) => $.evolve({ opened: true }),
    RequestedClose: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    Autocomplete(h, {
      data: [],
      value: model.value,
      onChange: (value) => Msg.UpdatedValue({ value }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpen(),
      onDropdownClose: Msg.RequestedClose()
    })
})
```

## Uncontrolled

`Autocomplete` can be used with uncontrolled forms the same way as a native `input` element.
Set the `name` attribute to include autocomplete value in `FormData` object on form submission.
The initial value is the one the Model starts with.

:::Note{tone="port" title="Effect UI"}
The port has no uncontrolled mode and no `defaultValue`: the value is always the Model's, and its
initial value is the one `init` gives. `name` works as in Mantine: the input carries it, so a form
that reads its `FormData` gets the value.
:::

```ts
// In the view of a component whose Model has `country` (initially "United States") and `opened`
Autocomplete(h, {
  label: "Select your country",
  placeholder: "Pick one",
  name: "country",
  data: ["United States", "Canada", "Mexico"],
  value: model.country,
  onChange: (country) => Msg.UpdatedCountry({ country }),
  dropdownOpened: model.opened,
  onDropdownOpen: Msg.RequestedOpen(),
  onDropdownClose: Msg.RequestedClose()
})
```

## Select first option on change

Set the `selectFirstOptionOnChange` option to automatically select the first option in the dropdown when the input value changes.
This feature allows users to type a value and immediately press `Enter` to select the first matching option,
without needing to press the arrow down key first.

::Demo{id="select-first-option-on-change"}

## autoSelectOnBlur

Set the `autoSelectOnBlur` option to automatically select the highlighted option when the input loses focus.
To see this feature in action: select an option with the up/down arrows, then click outside the input:

::Demo{id="auto-select-on-blur"}

::ComboboxData{component="Autocomplete"}

::ComboboxFiltering{component="Autocomplete"}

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

// In the view of a component whose Model has `value` and `opened`
Autocomplete(h, {
  label: "Your favorite library",
  placeholder: "Pick value or enter anything",
  data: ["React", "Angular", "Vue", "Svelte", "Ember"],
  filter: optionsFilter,
  value: model.value,
  onChange: (value) => Msg.UpdatedValue({ value }),
  dropdownOpened: model.opened,
  onDropdownOpen: Msg.RequestedOpen(),
  onDropdownClose: Msg.RequestedClose()
})
```

:::Note{tone="port" title="Effect UI"}
The docs don't bundle fuse.js, so this example has no live demo. `filter` takes Mantine's
`OptionsFilter` as it is: the code above works once fuse.js is installed in your app.
:::

::ComboboxLargeData{component="Autocomplete"}

::Demo{id="limit"}

## renderOption

The `renderOption` callback allows you to customize option rendering. It is called with an option object.
The function must return the option's content (a view).

::Demo{id="render-option"}

## Nothing found message

The `Autocomplete` component does not support a nothing found message. It is designed to
accept any string as a value, so it does not make sense to show a nothing found message.
If you want to limit user input to suggestions, you can use a searchable [Select](/core/select)
component instead. To learn more about the differences between `Autocomplete` and `Select`, check the
[help center article](https://help.mantine.dev/q/select-autocomplete-difference).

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

::Demo{id="disabled-options"}

::ComboboxProps{component="Autocomplete"}

## Inside Popover

To use `Autocomplete` inside popover, you need to set `withinPortal: false`:

::Demo{id="within-popover"}

:::Note{tone="port" title="Effect UI"}
The dropdown renders in the top layer, never in a portal, so `Autocomplete` works inside a popover
as it is: there is no `withinPortal` to set.
:::

## Clearable

Set the `clearable` option to display the clear button in the right section. The button is not displayed
when:

- The component does not have a value
- The component is disabled
- The component is read only

::Demo{id="clearable"}

::ClearSectionMode{component="Autocomplete"}

::Demo{id="clear-section-mode"}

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

Example of dropdown that is always displayed above the input:

::Demo{id="dropdown-position"}

## Dropdown animation

By default, dropdown animations are disabled. To enable them, you can set `transitionProps`,
which will be passed down to the underlying [Transition](/core/transition) component.

::Demo{id="dropdown-animation"}

## Dropdown padding

::Demo{id="dropdown-padding"}

## Dropdown shadow

::Demo{id="dropdown-shadow"}

::InputSections{component="Autocomplete"}

::Demo{id="sections"}

## Input props

::InputFeatures{component="Autocomplete" element="input"}

::Demo{id="configurator"}

## Read only

Set `readOnly` to make the input read only. When `readOnly` is set,
`Autocomplete` will not show suggestions and will not call the `onChange` function.

::Demo{id="read-only"}

## Disabled

Set `disabled` to disable the input. When `disabled` is set,
users cannot interact with the input and `Autocomplete` will not show suggestions.

::Demo{id="disabled"}

## Error state

::Demo{id="error"}

## Success state

::Demo{id="success"}

::StylesApiSelectors{component="Autocomplete"}

::Demo{id="styles-api"}

::GetElementRef{component="Autocomplete" refType="input"}

::InputAccessibility{component="Autocomplete"}
