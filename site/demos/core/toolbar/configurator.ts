import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Toolbar, ToolbarDivider, ToolbarToggleGroup, ToolbarToggleItem } from "mantine-effect"
import {
  TextAlignCenterBoldIcon,
  TextAlignLeftBoldIcon,
  TextAlignRightBoldIcon,
  TextBBoldIcon,
  TextItalicBoldIcon,
  TextUnderlineBoldIcon
} from "#icons"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

// The kit needs the toggles up front: every toggle's value, in order
const items = [
  { value: "bold" },
  { value: "italic" },
  { value: "underline" },
  { value: "left" },
  { value: "center" },
  { value: "right" }
]

const Msg = UiSchema.TaggedEnum({
  ToggledFormatting: { formatting: Schema.Array(Schema.String) },
  PickedAlignment: { alignment: Schema.NullOr(Schema.String) }
})

const ToolbarConfiguratorDemo = Html.component({
  name: "ToolbarConfiguratorDemo",
  props: Schema.Struct({
    orientation: Schema.Literals(["horizontal", "vertical"]),
    variant: Schema.String,
    color: Schema.String,
    autoContrast: Schema.Boolean,
    size: Schema.String,
    radius: Schema.String,
    withBorder: Schema.Boolean
  }),
  model: Schema.Struct({ formatting: Schema.Array(Schema.String), alignment: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ formatting: [], alignment: "left" }),
  update: {
    ToggledFormatting: ($, { formatting }) => $.evolve({ formatting }),
    PickedAlignment: ($, { alignment }) => $.evolve({ alignment })
  },
  view: (h, model) => {
    const formatting = {
      type: "multiple" as const,
      value: model.formatting,
      onChange: (formatting: ReadonlyArray<string>) => Msg.ToggledFormatting({ formatting })
    }
    const alignment = {
      type: "single" as const,
      value: model.alignment,
      onChange: (alignment: string | null) => Msg.PickedAlignment({ alignment })
    }
    return Toolbar(h, {
      ...h.props,
      items,
      children: (toolbar) => [
        ToolbarToggleGroup(h, { toolbar, group: formatting }).children(
          ToolbarToggleItem(h, { toolbar, group: formatting, value: "bold", "aria-label": "Bold" }).children(
            TextBBoldIcon(h, { size: "100%" })
          ),
          ToolbarToggleItem(h, { toolbar, group: formatting, value: "italic", "aria-label": "Italic" }).children(
            TextItalicBoldIcon(h, { size: "100%" })
          ),
          ToolbarToggleItem(h, { toolbar, group: formatting, value: "underline", "aria-label": "Underline" }).children(
            TextUnderlineBoldIcon(h, { size: "100%" })
          )
        ),
        ToolbarDivider(h, { toolbar }),
        ToolbarToggleGroup(h, { toolbar, group: alignment }).children(
          ToolbarToggleItem(h, { toolbar, group: alignment, value: "left", "aria-label": "Align left" }).children(
            TextAlignLeftBoldIcon(h, { size: "100%" })
          ),
          ToolbarToggleItem(h, { toolbar, group: alignment, value: "center", "aria-label": "Align center" }).children(
            TextAlignCenterBoldIcon(h, { size: "100%" })
          ),
          ToolbarToggleItem(h, { toolbar, group: alignment, value: "right", "aria-label": "Align right" }).children(
            TextAlignRightBoldIcon(h, { size: "100%" })
          )
        )
      ]
    })
  }
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    ToolbarConfiguratorDemo(h, {
      props: {
        orientation: props.orientation,
        variant: props.variant,
        color: props.color,
        autoContrast: props.autoContrast,
        size: props.size,
        radius: props.radius,
        withBorder: props.withBorder
      }
    }),
  code: `
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Toolbar, ToolbarDivider, ToolbarToggleGroup, ToolbarToggleItem } from "mantine-effect"
import {
  TextAlignCenterBoldIcon,
  TextAlignLeftBoldIcon,
  TextAlignRightBoldIcon,
  TextBBoldIcon,
  TextItalicBoldIcon,
  TextUnderlineBoldIcon
} from "#icons"

// The kit needs the toggles up front: every toggle's value, in order
const items = [
  { value: "bold" },
  { value: "italic" },
  { value: "underline" },
  { value: "left" },
  { value: "center" },
  { value: "right" }
]

const Msg = UiSchema.TaggedEnum({
  ToggledFormatting: { formatting: Schema.Array(Schema.String) },
  PickedAlignment: { alignment: Schema.NullOr(Schema.String) }
})

const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ formatting: Schema.Array(Schema.String), alignment: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ formatting: [], alignment: "left" }),
  update: {
    ToggledFormatting: (\$, { formatting }) => \$.evolve({ formatting }),
    PickedAlignment: (\$, { alignment }) => \$.evolve({ alignment })
  },
  view: (h, model) => {
    const formatting = {
      type: "multiple" as const,
      value: model.formatting,
      onChange: (formatting: ReadonlyArray<string>) => Msg.ToggledFormatting({ formatting })
    }
    const alignment = {
      type: "single" as const,
      value: model.alignment,
      onChange: (alignment: string | null) => Msg.PickedAlignment({ alignment })
    }
    return Toolbar(h, {
      items{{, props}},
      children: (toolbar) => [
        ToolbarToggleGroup(h, { toolbar, group: formatting }).children(
          ToolbarToggleItem(h, { toolbar, group: formatting, value: "bold", "aria-label": "Bold" }).children(
            TextBBoldIcon(h, { size: "100%" })
          ),
          ToolbarToggleItem(h, { toolbar, group: formatting, value: "italic", "aria-label": "Italic" }).children(
            TextItalicBoldIcon(h, { size: "100%" })
          ),
          ToolbarToggleItem(h, { toolbar, group: formatting, value: "underline", "aria-label": "Underline" }).children(
            TextUnderlineBoldIcon(h, { size: "100%" })
          )
        ),
        ToolbarDivider(h, { toolbar }),
        ToolbarToggleGroup(h, { toolbar, group: alignment }).children(
          ToolbarToggleItem(h, { toolbar, group: alignment, value: "left", "aria-label": "Align left" }).children(
            TextAlignLeftBoldIcon(h, { size: "100%" })
          ),
          ToolbarToggleItem(h, { toolbar, group: alignment, value: "center", "aria-label": "Align center" }).children(
            TextAlignCenterBoldIcon(h, { size: "100%" })
          ),
          ToolbarToggleItem(h, { toolbar, group: alignment, value: "right", "aria-label": "Align right" }).children(
            TextAlignRightBoldIcon(h, { size: "100%" })
          )
        )
      ]
    })
  }
})
`,
  controls: [
    {
      prop: "orientation",
      type: "segmented",
      data: ["horizontal", "vertical"],
      initialValue: "horizontal",
      libraryValue: "horizontal"
    },
    { prop: "variant", type: "segmented", data: ["filled", "light"], initialValue: "filled", libraryValue: "filled" },
    { prop: "color", type: "color", initialValue: "blue", libraryValue: null },
    { prop: "autoContrast", type: "boolean", initialValue: false, libraryValue: false },
    { prop: "size", type: "size", initialValue: "md", libraryValue: "md" },
    { prop: "radius", type: "size", initialValue: "md", libraryValue: "md" },
    { prop: "withBorder", type: "boolean", initialValue: true, libraryValue: true }
  ]
}

export const meta = { centered: true }
