import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Group, type RenderOption, Select } from "mantine-effect"
import { CheckIcon, TextAlignCenterIcon, TextAlignJustifyIcon, TextAlignLeftIcon, TextAlignRightIcon } from "#icons"

const iconProps = {
  color: "currentColor",
  style: "opacity: 0.6",
  size: 18
}

const icons = {
  left: TextAlignLeftIcon,
  center: TextAlignCenterIcon,
  right: TextAlignRightIcon,
  justify: TextAlignJustifyIcon
}

const renderSelectOption = <Msg>(h: Html.H<Msg>): RenderOption<Msg> => ({ option, checked }) =>
  Group(h, { flex: "1", gap: "xs" }).children(
    icons[option.value as keyof typeof icons](h, iconProps),
    option.label,
    checked ? CheckIcon(h, { ...iconProps, style: "opacity: 0.6; margin-inline-start: auto" }) : null
  )

const Msg = UiSchema.TaggedEnum({
  PickedValue: { value: Schema.NullOr(Schema.String) },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "SelectRenderOptionDemo",
  model: Schema.Struct({ value: Schema.NullOr(Schema.String), opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ value: null, opened: false }),
  update: {
    PickedValue: ($, { value }) => $.evolve({ value }),
    RequestedOpen: ($) => $.evolve({ opened: true }),
    RequestedClose: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    Select(h, {
      label: "Select with renderOption",
      placeholder: "Select text align",
      data: [
        { value: "left", label: "Left" },
        { value: "center", label: "Center" },
        { value: "right", label: "Right" },
        { value: "justify", label: "Justify" }
      ],
      renderOption: renderSelectOption(h),
      value: model.value,
      onChange: (value) => Msg.PickedValue({ value }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpen(),
      onDropdownClose: Msg.RequestedClose()
    })
})

export const meta = { centered: true, maxWidth: 340, defaultExpanded: false }
