import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  ActionIcon,
  Card,
  CardSection,
  Group,
  Image,
  Menu,
  MenuDropdown,
  MenuItem,
  MenuTarget,
  SimpleGrid,
  Text
} from "mantine-effect"
import { DotsThreeIcon, EyeIcon, FileZipIcon, TrashIcon } from "#icons"

const images = [
  "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/images/bg-1.png",
  "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/images/bg-2.png",
  "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/images/bg-3.png"
]

const Msg = UiSchema.TaggedEnum({ ToggledMenu: { opened: Schema.Boolean } })

export const Demo = Html.component({
  name: "CardSectionDemo",
  model: Schema.Struct({ menu: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ menu: false }),
  update: { ToggledMenu: ($, { opened }) => $.evolve({ menu: opened }) },
  view: (h, model) =>
    Card(h, { withBorder: true, shadow: "sm" }).children(
      CardSection(h, { withBorder: true, inheritPadding: true, py: "xs" }).children(
        Group(h, { justify: "space-between" }).children(
          Text(h, { fw: 500 }).children("Review pictures"),
          Menu(h, {
            opened: model.menu,
            onChange: (opened) => Msg.ToggledMenu({ opened }),
            position: "bottom-end",
            shadow: "sm",
            items: [
              { value: "download", label: "Download zip" },
              { value: "preview", label: "Preview all" },
              { value: "delete", label: "Delete all" }
            ],
            children: (menu) => [
              ActionIcon(h, { variant: "subtle", color: "gray", renderRoot: (root) => MenuTarget(menu, root) })
                .children(DotsThreeIcon(h, { size: 16 })),
              MenuDropdown(menu).children(
                MenuItem(menu, { value: "download", leftSection: FileZipIcon(h, { size: 14 }) }).children("Download zip"),
                MenuItem(menu, { value: "preview", leftSection: EyeIcon(h, { size: 14 }) }).children("Preview all"),
                MenuItem(menu, { value: "delete", leftSection: TrashIcon(h, { size: 14 }), color: "red" }).children(
                  "Delete all"
                )
              )
            ]
          })
        )
      ),
      Text(h, { mt: "sm", c: "dimmed", size: "sm" }).children(
        Text(h, { span: true, inherit: true, c: "var(--mantine-color-anchor)" }).children("200+ images uploaded"),
        " since last visit, review them to select which one should be added to your gallery"
      ),
      CardSection(h, { mt: "sm" }).children(
        Image(h, { src: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/images/bg-4.png" })
      ),
      CardSection(h, { inheritPadding: true, mt: "sm", pb: "md" }).children(
        SimpleGrid(h, { cols: 3 }).children(images.map((image) => Image(h, { src: image, radius: "sm" })))
      )
    )
})

export const meta = { centered: true, maxWidth: 340, dimmed: true }
