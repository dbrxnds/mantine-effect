import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, type ComboboxItem, ComboboxPopover, ComboboxPopoverTarget, type OptionsFilter } from "mantine-effect"

const optionsFilter: OptionsFilter = ({ options, search }) => {
  const filtered = (options as Array<ComboboxItem>).filter((option) =>
    option.label.toLowerCase().trim().includes(search.toLowerCase().trim())
  )

  filtered.sort((a, b) => a.label.localeCompare(b.label))
  return filtered
}

const Msg = UiSchema.TaggedEnum({
  RequestedOpenFramework: {},
  RequestedCloseFramework: {},
  PickedFramework: { value: Schema.NullOr(Schema.String) },
  UpdatedFrameworkSearch: { search: Schema.String }
})

export const Demo = Html.component({
  name: "ComboboxPopoverSortDemo",
  model: Schema.Struct({ opened: Schema.Boolean, value: Schema.NullOr(Schema.String), search: Schema.String }),
  message: Msg
}).make({
  init: () => ({ opened: false, value: null, search: "" }),
  update: {
    RequestedOpenFramework: ($) => $.evolve({ opened: true }),
    RequestedCloseFramework: ($) => $.evolve({ opened: false }),
    PickedFramework: ($, { value }) => $.evolve({ value }),
    UpdatedFrameworkSearch: ($, { search }) => $.evolve({ search })
  },
  view: (h, model) =>
    ComboboxPopover(h, {
      data: ["4 – React", "1 – Angular", "3 – Vue", "2 – Svelte"],
      value: model.value,
      onChange: (value) => Msg.PickedFramework({ value: typeof value === "string" ? value : null }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpenFramework(),
      onDropdownClose: Msg.RequestedCloseFramework(),
      searchable: true,
      searchValue: model.search,
      onSearchChange: (search) => Msg.UpdatedFrameworkSearch({ search }),
      filter: optionsFilter,
      nothingFoundMessage: "Nothing found...",
      children: (combobox) =>
        Button(h, { component: ComboboxPopoverTarget(combobox, h.button), variant: "default", miw: 200 })
          .children(model.value || "Select framework")
    })
})

export const meta = { centered: true }
