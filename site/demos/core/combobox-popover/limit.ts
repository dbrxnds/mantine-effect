import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, ComboboxPopover, ComboboxPopoverTarget } from "mantine-effect"

const largeData = Array(1000)
  .fill(0)
  .map((_, index) => `Option ${index}`)

const Msg = UiSchema.TaggedEnum({
  RequestedOpenOption: {},
  RequestedCloseOption: {},
  PickedOption: { value: Schema.NullOr(Schema.String) },
  UpdatedOptionSearch: { search: Schema.String }
})

export const Demo = Html.component({
  name: "ComboboxPopoverLimitDemo",
  model: Schema.Struct({ opened: Schema.Boolean, value: Schema.NullOr(Schema.String), search: Schema.String }),
  message: Msg
}).make({
  init: () => ({ opened: false, value: null, search: "" }),
  update: {
    RequestedOpenOption: ($) => $.evolve({ opened: true }),
    RequestedCloseOption: ($) => $.evolve({ opened: false }),
    PickedOption: ($, { value }) => $.evolve({ value }),
    UpdatedOptionSearch: ($, { search }) => $.evolve({ search })
  },
  view: (h, model) =>
    ComboboxPopover(h, {
      data: largeData,
      value: model.value,
      onChange: (value) => Msg.PickedOption({ value: typeof value === "string" ? value : null }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpenOption(),
      onDropdownClose: Msg.RequestedCloseOption(),
      searchable: true,
      searchValue: model.search,
      onSearchChange: (search) => Msg.UpdatedOptionSearch({ search }),
      limit: 5,
      nothingFoundMessage: "Nothing found...",
      children: (combobox) =>
        Button(h, { component: ComboboxPopoverTarget(combobox, h.button), variant: "default", miw: 200 })
          .children(model.value || "Select option")
    })
})

export const meta = { centered: true }
