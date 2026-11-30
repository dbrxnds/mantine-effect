import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Popover, PopoverDropdown, PopoverTarget, TagsInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  RequestedOpenPopover: {},
  RequestedClosePopover: {},
  UpdatedTags: { value: Schema.Array(Schema.String) },
  UpdatedSearch: { search: Schema.String },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "TagsInputWithinPopoverDemo",
  model: Schema.Struct({
    popoverOpened: Schema.Boolean,
    value: Schema.Array(Schema.String),
    search: Schema.String,
    opened: Schema.Boolean
  }),
  message: Msg
}).make({
  init: () => ({ popoverOpened: false, value: [], search: "", opened: false }),
  update: {
    RequestedOpenPopover: ($) => $.evolve({ popoverOpened: true }),
    RequestedClosePopover: ($) => $.evolve({ popoverOpened: false, opened: false }),
    UpdatedTags: ($, { value }) => $.evolve({ value }),
    UpdatedSearch: ($, { search }) => $.evolve({ search }),
    RequestedOpen: ($) => $.evolve({ opened: true }),
    RequestedClose: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    Popover(h, {
      opened: model.popoverOpened,
      onChange: (opened) => (opened ? Msg.RequestedOpenPopover() : Msg.RequestedClosePopover()),
      width: 300,
      position: "bottom",
      withArrow: true,
      shadow: "md",
      children: (popover) => [
        Button(h, { renderRoot: (root) => PopoverTarget(popover, root) }).children("Toggle popover"),
        PopoverDropdown(popover).children(
          // The dropdown is in the top layer: it needs no `withinPortal: false`.
          TagsInput(h, {
            label: "Your favorite library",
            placeholder: "Pick value or enter anything",
            data: ["React", "Angular", "Vue", "Svelte"],
            value: model.value,
            onChange: (value) => Msg.UpdatedTags({ value }),
            searchValue: model.search,
            onSearchChange: (search) => Msg.UpdatedSearch({ search }),
            dropdownOpened: model.opened,
            onDropdownOpen: Msg.RequestedOpen(),
            onDropdownClose: Msg.RequestedClose()
          })
        )
      ]
    })
})

export const meta = { centered: true }
