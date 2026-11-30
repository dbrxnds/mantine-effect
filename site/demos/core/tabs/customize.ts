import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { InlineStyles, Tabs } from "mantine-effect"
import { ChatCircleIcon, GearSixIcon, ImageIcon } from "#icons"

// Demo.module.css, with Mantine's `@mixin rtl` and `hover` written out
const css = `
.demo-tabs-tab {
  position: relative;
  border: 1px solid light-dark(var(--mantine-color-gray-2), var(--mantine-color-dark-4));
  background-color: light-dark(var(--mantine-color-white), var(--mantine-color-dark-6));

  &:first-of-type {
    border-radius: 4px 0 0 4px;

    [dir="rtl"] & {
      border-radius: 0 4px 4px 0;
    }
  }

  &:last-of-type {
    border-radius: 0 4px 4px 0;

    [dir="rtl"] & {
      border-radius: 4px 0 0 4px;
    }
  }

  & + & {
    border-left-width: 0;

    [dir="rtl"] & {
      border-right-width: 0;
      border-left-width: 1px;
    }
  }

  @media (hover: hover) {
    &:hover {
      background-color: light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-5));
    }
  }

  &[data-active] {
    z-index: 1;
    background-color: var(--mantine-color-blue-filled);
    border-color: var(--mantine-color-blue-filled);
    color: var(--mantine-color-white);

    @media (hover: hover) {
      &:hover {
        background-color: var(--mantine-color-blue-filled-hover);
      }
    }
  }
}
`

const Msg = UiSchema.TaggedEnum({ SelectedTab: { value: Schema.NullOr(Schema.String) } })

export const Demo = Html.component({
  name: "TabsCustomizeDemo",
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: "settings" }),
  update: ($, { value }) => $.evolve({ value }),
  view: (h, model) =>
    h.div.children(
      InlineStyles(h, css),
      Tabs(h, {
        variant: "unstyled",
        value: model.value,
        onChange: (value) => Msg.SelectedTab({ value }),
        classNames: { tab: "demo-tabs-tab" },
        view: (tabs) =>
          tabs.list({ grow: true }).children(
            tabs.tab({ value: "settings", leftSection: GearSixIcon(h, { size: 16 }) }).children("Settings"),
            tabs.tab({ value: "messages", leftSection: ChatCircleIcon(h, { size: 16 }) }).children("Messages"),
            tabs.tab({ value: "gallery", leftSection: ImageIcon(h, { size: 16 }) }).children("Gallery")
          )
      })
    )
})
