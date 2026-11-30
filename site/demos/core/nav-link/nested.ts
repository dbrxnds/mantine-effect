import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { NavLink } from "mantine-effect"
import { FingerprintIcon, GaugeIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({
  ToggledFirstParent: { opened: Schema.Boolean },
  ToggledNestedParent: { opened: Schema.Boolean },
  ToggledSecondParent: { opened: Schema.Boolean }
})

export const Demo = Html.component({
  name: "NavLinkNestedDemo",
  model: Schema.Struct({ first: Schema.Boolean, nested: Schema.Boolean, second: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ first: false, nested: false, second: true }),
  update: {
    ToggledFirstParent: ($, { opened }) => $.evolve({ first: opened }),
    ToggledNestedParent: ($, { opened }) => $.evolve({ nested: opened }),
    ToggledSecondParent: ($, { opened }) => $.evolve({ second: opened })
  },
  view: (h, model) =>
    h.div.children(
      NavLink(h, {
        href: "#required-for-focus",
        label: "First parent link",
        leftSection: GaugeIcon(h, { size: 16 }),
        childrenOffset: 28,
        opened: model.first,
        onChange: (opened) => Msg.ToggledFirstParent({ opened }),
        children: [
          NavLink(h, { href: "#required-for-focus", label: "First child link" }),
          NavLink(h, { label: "Second child link", href: "#required-for-focus" }),
          NavLink(h, {
            label: "Nested parent link",
            childrenOffset: 28,
            href: "#required-for-focus",
            opened: model.nested,
            onChange: (opened) => Msg.ToggledNestedParent({ opened }),
            children: [
              NavLink(h, { label: "First child link", href: "#required-for-focus" }),
              NavLink(h, { label: "Second child link", href: "#required-for-focus" }),
              NavLink(h, { label: "Third child link", href: "#required-for-focus" })
            ]
          })
        ]
      }),
      NavLink(h, {
        href: "#required-for-focus",
        label: "Second parent link",
        leftSection: FingerprintIcon(h, { size: 16 }),
        childrenOffset: 28,
        opened: model.second,
        onChange: (opened) => Msg.ToggledSecondParent({ opened }),
        children: [
          NavLink(h, { label: "First child link", href: "#required-for-focus" }),
          NavLink(h, { label: "Second child link", href: "#required-for-focus" }),
          NavLink(h, { label: "Third child link", href: "#required-for-focus" })
        ]
      })
    )
})

export const meta = { centered: true, maxWidth: 240 }
