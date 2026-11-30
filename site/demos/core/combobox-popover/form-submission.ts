import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, ComboboxPopover, ComboboxPopoverTarget, Stack, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  RequestedOpenFramework: {},
  RequestedCloseFramework: {},
  PickedFramework: { value: Schema.NullOr(Schema.String) },
  SubmittedForm: { framework: Schema.String }
})

export const Demo = Html.component({
  name: "ComboboxPopoverFormSubmissionDemo",
  model: Schema.Struct({ opened: Schema.Boolean, value: Schema.NullOr(Schema.String), submitted: Schema.String }),
  message: Msg
}).make({
  init: () => ({ opened: false, value: null, submitted: "" }),
  update: {
    RequestedOpenFramework: ($) => $.evolve({ opened: true }),
    RequestedCloseFramework: ($) => $.evolve({ opened: false }),
    PickedFramework: ($, { value }) => $.evolve({ value }),
    SubmittedForm: ($, { framework }) => $.evolve({ submitted: framework })
  },
  // A form's `submit` hands its named fields to the handler, and the
  // browser's own submission is prevented.
  view: (h, model) =>
    h.form.on("submit", ({ fields }) => Msg.SubmittedForm({ framework: fields.framework ?? "" })).children(
      Stack(h).children(
        ComboboxPopover(h, {
          data: ["React", "Angular", "Vue", "Svelte"],
          value: model.value,
          onChange: (value) => Msg.PickedFramework({ value: typeof value === "string" ? value : null }),
          dropdownOpened: model.opened,
          onDropdownOpen: Msg.RequestedOpenFramework(),
          onDropdownClose: Msg.RequestedCloseFramework(),
          name: "framework",
          children: (combobox) =>
            Button(h, {
              component: ComboboxPopoverTarget(combobox, h.button),
              variant: "default",
              miw: 200,
              type: "button"
            }).children(model.value || "Select framework")
        }),
        Button(h, { type: "submit" }).children("Submit"),
        model.submitted !== "" && Text(h, { size: "sm" }).children("Submitted value: ", h.b.children(model.submitted))
      )
    )
})

export const meta = { centered: true, maxWidth: 340 }
