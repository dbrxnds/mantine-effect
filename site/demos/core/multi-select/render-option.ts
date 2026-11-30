import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Avatar, Group, MultiSelect, type RenderOption, Text } from "mantine-effect"

const usersData: Record<string, { image: string; email: string }> = {
  "Emily Johnson": {
    image: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-7.png",
    email: "emily92@gmail.com"
  },
  "Ava Rodriguez": {
    image: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-8.png",
    email: "ava_rose@gmail.com"
  },
  "Olivia Chen": {
    image: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-4.png",
    email: "livvy_globe@gmail.com"
  },
  "Ethan Barnes": {
    image: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-1.png",
    email: "ethan_explorer@gmail.com"
  },
  "Mason Taylor": {
    image: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-2.png",
    email: "mason_musician@gmail.com"
  }
}

const renderMultiSelectOption = <Msg>(h: Html.H<Msg>): RenderOption<Msg> => ({ option }) =>
  Group(h, { gap: "sm" }).children(
    Avatar(h, { src: usersData[option.value]!.image, size: 36, radius: "xl" }),
    h.div.children(
      Text(h, { size: "sm" }).children(option.value),
      Text(h, { size: "xs", opacity: 0.5 }).children(usersData[option.value]!.email)
    )
  )

const Msg = UiSchema.TaggedEnum({
  PickedValues: { value: Schema.Array(Schema.String) },
  UpdatedSearch: { search: Schema.String },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "MultiSelectRenderOptionDemo",
  model: Schema.Struct({
    value: Schema.Array(Schema.String),
    search: Schema.String,
    opened: Schema.Boolean
  }),
  message: Msg
}).make({
  init: () => ({ value: [], search: "", opened: false }),
  update: {
    PickedValues: ($, { value }) => $.evolve({ value }),
    UpdatedSearch: ($, { search }) => $.evolve({ search }),
    RequestedOpen: ($) => $.evolve({ opened: true }),
    RequestedClose: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    MultiSelect(h, {
      data: ["Emily Johnson", "Ava Rodriguez", "Olivia Chen", "Ethan Barnes", "Mason Taylor"],
      renderOption: renderMultiSelectOption(h),
      maxDropdownHeight: 300,
      label: "Employees of the month",
      placeholder: "Search for employee",
      hidePickedOptions: true,
      searchable: true,
      value: model.value,
      onChange: (value) => Msg.PickedValues({ value }),
      searchValue: model.search,
      onSearchChange: (search) => Msg.UpdatedSearch({ search }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpen(),
      onDropdownClose: Msg.RequestedClose()
    })
})

export const meta = { centered: true, maxWidth: 340, defaultExpanded: false }
