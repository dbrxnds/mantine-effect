import type { View } from "@effect/ui"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  Avatar,
  type AnyElement,
  Group,
  Menu,
  MenuDivider,
  MenuDropdown,
  MenuItem,
  MenuLabel,
  MenuTarget,
  Text,
  UnstyledButton
} from "mantine-effect"
import {
  ArrowsLeftRightIcon,
  CaretRightIcon,
  ChatCircleIcon,
  GearSixIcon,
  ImageIcon,
  MagnifyingGlassIcon,
  TrashIcon
} from "#icons"

interface UserButtonOptions<Msg> {
  readonly image: string
  readonly name: string
  readonly email: string
  readonly icon?: View.Input<Msg> | undefined
  /** Lets a parent make the button its target, as \`MenuTarget\` does. */
  readonly renderRoot?: ((root: AnyElement<Msg>) => AnyElement<Msg>) | undefined
}

const UserButton = <Msg>(h: Html.H<Msg>, { image, name, email, icon, renderRoot }: UserButtonOptions<Msg>) =>
  UnstyledButton(h, {
    style: {
      padding: "var(--mantine-spacing-md)",
      color: "var(--mantine-color-text)",
      borderRadius: "var(--mantine-radius-sm)"
    },
    renderRoot
  }).children(
    Group(h).children(
      Avatar(h, { src: image, radius: "xl" }),
      h.div.style({ flex: "1" }).children(
        Text(h, { size: "sm", fw: 500 }).children(name),
        Text(h, { c: "dimmed", size: "xs" }).children(email)
      ),
      icon ?? CaretRightIcon(h, { size: 16 })
    )
  )

const Msg = UiSchema.TaggedEnum({ ChangedOpened: { opened: Schema.Boolean } })

export const Demo = Html.component({
  name: "MenuCustomControlDemo",
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ opened: false }),
  update: { ChangedOpened: ($, { opened }) => $.evolve({ opened }) },
  view: (h, model) =>
    Menu(h, {
      opened: model.opened,
      onChange: (opened) => Msg.ChangedOpened({ opened }),
      withArrow: true,
      items: [
        { value: "settings", label: "Settings" },
        { value: "messages", label: "Messages" },
        { value: "gallery", label: "Gallery" },
        { value: "search", label: "Search" },
        { value: "transfer", label: "Transfer my data" },
        { value: "delete", label: "Delete my account" }
      ],
      children: (menu) => [
        UserButton(h, {
          image: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-8.png",
          name: "Harriette Spoonlicker",
          email: "hspoonlicker@outlook.com",
          renderRoot: (root) => MenuTarget(menu, root)
        }),
        MenuDropdown(menu).children(
          MenuLabel(menu).children("Application"),
          MenuItem(menu, { value: "settings", leftSection: GearSixIcon(h, { size: 14 }) }).children("Settings"),
          MenuItem(menu, { value: "messages", leftSection: ChatCircleIcon(h, { size: 14 }) }).children("Messages"),
          MenuItem(menu, { value: "gallery", leftSection: ImageIcon(h, { size: 14 }) }).children("Gallery"),
          MenuItem(menu, {
            value: "search",
            leftSection: MagnifyingGlassIcon(h, { size: 14 }),
            rightSection: Text(h, { size: "xs", c: "dimmed" }).children("⌘K")
          }).children("Search"),
          MenuDivider(menu),
          MenuLabel(menu).children("Danger zone"),
          MenuItem(menu, { value: "transfer", leftSection: ArrowsLeftRightIcon(h, { size: 14 }) }).children(
            "Transfer my data"
          ),
          MenuItem(menu, { value: "delete", color: "red", leftSection: TrashIcon(h, { size: 14 }) }).children(
            "Delete my account"
          )
        )
      ]
    })
})

export const meta = { centered: true }
