import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, ComboboxPopover, ComboboxPopoverTarget, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  RequestedOpenFramework: {},
  RequestedCloseFramework: {},
  PickedFramework: { value: Schema.NullOr(Schema.String) },
  UpdatedFrameworkSearch: { search: Schema.String }
})

export const Demo = Html.component({
  name: "ComboboxPopoverControlledSearchDemo",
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
    h.div.children(
      ComboboxPopover(h, {
        data: ["React", "Angular", "Vue", "Svelte"],
        value: model.value,
        onChange: (value) => Msg.PickedFramework({ value: typeof value === "string" ? value : null }),
        dropdownOpened: model.opened,
        onDropdownOpen: Msg.RequestedOpenFramework(),
        onDropdownClose: Msg.RequestedCloseFramework(),
        searchable: true,
        searchValue: model.search,
        onSearchChange: (search) => Msg.UpdatedFrameworkSearch({ search }),
        children: (combobox) =>
          Button(h, { component: ComboboxPopoverTarget(combobox, h.button), variant: "default", miw: 200 })
            .children(model.value || "Select framework")
      }),
      Text(h, { mt: "md", size: "sm" }).children("Search value: ", h.b.children(model.search || "(empty)")),
      Text(h, { size: "sm" }).children("Selected value: ", h.b.children(model.value || "(none)"))
    )
})

export const meta = { centered: true }
