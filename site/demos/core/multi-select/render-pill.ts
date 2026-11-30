import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Avatar, MultiSelect, Pill } from "mantine-effect"

const users = [
  {
    value: "Emily Johnson",
    label: "Emily Johnson",
    image: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-7.png"
  },
  {
    value: "Ava Rodriguez",
    label: "Ava Rodriguez",
    image: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-8.png"
  },
  {
    value: "Olivia Chen",
    label: "Olivia Chen",
    image: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-4.png"
  },
  {
    value: "Ethan Barnes",
    label: "Ethan Barnes",
    image: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-1.png"
  },
  {
    value: "Mason Taylor",
    label: "Mason Taylor",
    image: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-2.png"
  }
]

const usersMap = new Map(users.map((user) => [user.value.toString(), user]))

const Msg = UiSchema.TaggedEnum({
  PickedValues: { value: Schema.Array(Schema.String) },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "MultiSelectRenderPillDemo",
  model: Schema.Struct({ value: Schema.Array(Schema.String), opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ value: ["Emily Johnson", "Ava Rodriguez"], opened: false }),
  update: {
    PickedValues: ($, { value }) => $.evolve({ value }),
    RequestedOpen: ($) => $.evolve({ opened: true }),
    RequestedClose: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    MultiSelect(h, {
      data: users,
      label: "Candidates",
      placeholder: "Select candidates",
      // `onRemove` is the message that removes this value.
      renderPill: ({ option, onRemove }) => {
        const user = usersMap.get(option?.value.toString() ?? "")
        return Pill(h, { withRemoveButton: true, onRemove, style: { paddingInlineStart: "2px" } }).children(
          h.div.style({ display: "flex", alignItems: "center", gap: "8px" }).children(
            Avatar(h, { src: user?.image, size: 16 }),
            option?.label ?? ""
          )
        )
      },
      value: model.value,
      onChange: (value) => Msg.PickedValues({ value }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpen(),
      onDropdownClose: Msg.RequestedClose()
    })
})

export const meta = { centered: true, maxWidth: 400 }
