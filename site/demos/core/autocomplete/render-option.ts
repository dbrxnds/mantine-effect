import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Autocomplete, Avatar, Group, type RenderOption, Text } from "mantine-effect"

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

const renderAutocompleteOption = <Msg>(h: Html.H<Msg>): RenderOption<Msg> => ({ option }) =>
  Group(h, { gap: "sm" }).children(
    Avatar(h, { src: usersData[option.value]!.image, size: 36, radius: "xl" }),
    h.div.children(
      Text(h, { size: "sm" }).children(option.value),
      Text(h, { size: "xs", opacity: 0.5 }).children(usersData[option.value]!.email)
    )
  )

const Msg = UiSchema.TaggedEnum({
  UpdatedValue: { value: Schema.String },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "AutocompleteRenderOptionDemo",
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
      data: ["Emily Johnson", "Ava Rodriguez", "Olivia Chen", "Ethan Barnes", "Mason Taylor"],
      renderOption: renderAutocompleteOption(h),
      maxDropdownHeight: 300,
      label: "Employee of the month",
      placeholder: "Search for employee",
      value: model.value,
      onChange: (value) => Msg.UpdatedValue({ value }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpen(),
      onDropdownClose: Msg.RequestedClose()
    })
})

export const meta = { centered: true, maxWidth: 340, defaultExpanded: false }
