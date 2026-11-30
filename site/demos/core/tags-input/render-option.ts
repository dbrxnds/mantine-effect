import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Group, type RenderOption, TagsInput, Text } from "mantine-effect"

const data: Record<string, { emoji: string; description: string }> = {
  Apples: {
    emoji: "🍎",
    description: "Crisp and juicy snacking delight"
  },
  Bread: {
    emoji: "🍞",
    description: "Freshly baked daily essential"
  },
  Bananas: {
    emoji: "🍌",
    description: "Perfect for a healthy breakfast"
  },
  Eggs: {
    emoji: "🥚",
    description: "Versatile protein source for cooking"
  },
  Broccoli: {
    emoji: "🥦",
    description: "Nutrient-rich green vegetable"
  }
}

const renderTagsInputOption = <Msg>(h: Html.H<Msg>): RenderOption<Msg> => ({ option }) =>
  Group(h).children(
    Text(h, { component: "span", fz: 24 }).children(data[option.value]!.emoji),
    h.div.children(
      Text(h).children(option.value),
      Text(h, { size: "xs", opacity: 0.5 }).children(data[option.value]!.description)
    )
  )

const Msg = UiSchema.TaggedEnum({
  UpdatedTags: { value: Schema.Array(Schema.String) },
  UpdatedSearch: { search: Schema.String },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "TagsInputRenderOptionDemo",
  model: Schema.Struct({
    value: Schema.Array(Schema.String),
    search: Schema.String,
    opened: Schema.Boolean
  }),
  message: Msg
}).make({
  init: () => ({ value: [], search: "", opened: false }),
  update: {
    UpdatedTags: ($, { value }) => $.evolve({ value }),
    UpdatedSearch: ($, { search }) => $.evolve({ search }),
    RequestedOpen: ($) => $.evolve({ opened: true }),
    RequestedClose: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    TagsInput(h, {
      data: ["Apples", "Bread", "Bananas", "Eggs", "Broccoli"],
      renderOption: renderTagsInputOption(h),
      label: "Groceries",
      placeholder: "Pick tag from list or type to add new",
      maxDropdownHeight: 300,
      value: model.value,
      onChange: (value) => Msg.UpdatedTags({ value }),
      searchValue: model.search,
      onSearchChange: (search) => Msg.UpdatedSearch({ search }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpen(),
      onDropdownClose: Msg.RequestedClose()
    })
})

export const meta = { centered: true, maxWidth: 340, defaultExpanded: false }
