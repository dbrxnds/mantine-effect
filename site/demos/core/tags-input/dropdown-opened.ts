import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, TagsInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedToggle: {},
  UpdatedTags: { value: Schema.Array(Schema.String) },
  UpdatedSearch: { search: Schema.String }
})

export const Demo = Html.component({
  name: "TagsInputDropdownOpenedDemo",
  model: Schema.Struct({
    dropdownOpened: Schema.Boolean,
    value: Schema.Array(Schema.String),
    search: Schema.String
  }),
  message: Msg
}).make({
  init: () => ({ dropdownOpened: false, value: [], search: "" }),
  update: {
    ClickedToggle: ($) => $.evolve({ dropdownOpened: !$.model.dropdownOpened }),
    UpdatedTags: ($, { value }) => $.evolve({ value }),
    UpdatedSearch: ($, { search }) => $.evolve({ search })
  },
  view: (h, model) =>
    h.div.children(
      Button(h, { onPress: Msg.ClickedToggle(), mb: "md" }).children("Toggle dropdown"),
      TagsInput(h, {
        label: "Your favorite library",
        placeholder: "Pick value or enter anything",
        data: ["React", "Angular", "Vue", "Svelte"],
        value: model.value,
        onChange: (value) => Msg.UpdatedTags({ value }),
        searchValue: model.search,
        onSearchChange: (search) => Msg.UpdatedSearch({ search }),
        // Only the button opens and closes the dropdown: no onDropdownOpen/onDropdownClose.
        dropdownOpened: model.dropdownOpened
      })
    )
})

export const meta = { maxWidth: 340, centered: true }
