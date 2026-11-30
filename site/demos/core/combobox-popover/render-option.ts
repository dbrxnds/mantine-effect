import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, ComboboxPopover, ComboboxPopoverTarget, Group, type RenderOption } from "mantine-effect"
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
} as const

const renderSelectOption = <Msg>(h: Html.H<Msg>): RenderOption<Msg> => ({ option, checked }) =>
  Group(h, { flex: "1", gap: "xs" }).children(
    icons[option.value as keyof typeof icons](h, iconProps),
    option.label,
    checked && CheckIcon(h, { ...iconProps, style: "opacity: 0.6; margin-inline-start: auto" })
  )

const Msg = UiSchema.TaggedEnum({
  RequestedOpenAlignment: {},
  RequestedCloseAlignment: {},
  PickedAlignment: { value: Schema.NullOr(Schema.String) }
})

export const Demo = Html.component({
  name: "ComboboxPopoverRenderOptionDemo",
  model: Schema.Struct({ opened: Schema.Boolean, value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ opened: false, value: null }),
  update: {
    RequestedOpenAlignment: ($) => $.evolve({ opened: true }),
    RequestedCloseAlignment: ($) => $.evolve({ opened: false }),
    PickedAlignment: ($, { value }) => $.evolve({ value })
  },
  view: (h, model) =>
    ComboboxPopover(h, {
      data: [
        { value: "left", label: "Left" },
        { value: "center", label: "Center" },
        { value: "right", label: "Right" },
        { value: "justify", label: "Justify" }
      ],
      value: model.value,
      onChange: (value) => Msg.PickedAlignment({ value: typeof value === "string" ? value : null }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpenAlignment(),
      onDropdownClose: Msg.RequestedCloseAlignment(),
      renderOption: renderSelectOption(h),
      children: (combobox) =>
        Button(h, { component: ComboboxPopoverTarget(combobox, h.button), variant: "default", miw: 200 })
          .children(model.value || "Select alignment")
    })
})

export const meta = { centered: true, defaultExpanded: false }
