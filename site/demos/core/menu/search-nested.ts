import type { View } from "@effect/ui"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  Button,
  Menu,
  type MenuContext,
  MenuDropdown,
  MenuItem,
  MenuSearch,
  MenuSub,
  MenuSubDropdown,
  MenuSubItem,
  MenuTarget,
  Text
} from "mantine-effect"

interface MenuNode {
  readonly label: string
  readonly children?: ReadonlyArray<MenuNode> | undefined
}

const data: ReadonlyArray<MenuNode> = [
  { label: "Dashboard" },
  { label: "Customers" },
  {
    label: "Products",
    children: [{ label: "All products" }, { label: "Categories" }, { label: "Tags" }, { label: "Inventory" }]
  },
  { label: "Orders" },
  {
    label: "Settings",
    children: [
      {
        label: "Account",
        children: [{ label: "Profile" }, { label: "Security" }, { label: "Two-factor authentication" }]
      },
      { label: "Notifications" },
      { label: "Billing" }
    ]
  }
]

const filterTree = (nodes: ReadonlyArray<MenuNode>, query: string): ReadonlyArray<MenuNode> => {
  const q = query.toLowerCase().trim()
  if (!q) {
    return nodes
  }
  return nodes.flatMap((node) => {
    const labelMatches = node.label.toLowerCase().includes(q)
    const children = node.children ? filterTree(node.children, query) : undefined
    return labelMatches || (children && children.length > 0)
      ? [{ ...node, children: node.children ? children : undefined }]
      : []
  })
}

// A menu lists its items up front: the kit drives the keyboard from them.
const entries = (nodes: ReadonlyArray<MenuNode>) => nodes.map((node) => ({ value: node.label, label: node.label }))

const Msg = UiSchema.TaggedEnum({
  ChangedOpened: { opened: Schema.Boolean },
  ChangedSub: { value: Schema.String, opened: Schema.Boolean },
  ChangedQuery: { query: Schema.String }
})
type Msg = typeof Msg.Type

export const Demo = Html.component({
  name: "MenuSearchNestedDemo",
  model: Schema.Struct({ opened: Schema.Boolean, subs: Schema.Array(Schema.String), query: Schema.String }),
  message: Msg
}).make({
  init: () => ({ opened: false, subs: [], query: "" }),
  update: {
    ChangedOpened: ($, { opened }) => $.evolve({ opened }),
    ChangedSub: ($, { value, opened }) =>
      $.evolve({ subs: (subs) => (opened ? [...subs, value] : subs.filter((sub) => sub !== value)) }),
    ChangedQuery: ($, { query }) => $.evolve({ query })
  },
  view: (h, model) => {
    const renderNode = (menu: MenuContext<Msg>, node: MenuNode): View.Content<Msg> => {
      if (node.children) {
        const children = node.children
        return MenuSub(menu, {
          value: node.label,
          opened: model.subs.includes(node.label),
          onChange: (opened) => Msg.ChangedSub({ value: node.label, opened }),
          items: entries(children),
          children: (sub) => [
            MenuSubItem(sub, {}).children(node.label),
            MenuSubDropdown(sub).children(children.map((child) => renderNode(sub, child)))
          ]
        })
      }
      return MenuItem(menu, { value: node.label }).children(node.label)
    }
    const items = filterTree(data, model.query)
    return Menu(h, {
      opened: model.opened,
      onChange: (opened) => Msg.ChangedOpened({ opened }),
      shadow: "md",
      width: 240,
      query: model.query,
      onQueryChange: (query) => Msg.ChangedQuery({ query }),
      items: entries(items),
      children: (menu) => [
        Button(h, { renderRoot: (root) => MenuTarget(menu, root) }).children("Toggle menu"),
        MenuDropdown(menu, { withSearch: true }).children(
          MenuSearch(menu, { placeholder: "Search items" }),
          items.length > 0
            ? items.map((node) => renderNode(menu, node))
            : Text(h, { c: "dimmed", size: "sm", ta: "center", py: "xs" }).children("Nothing found")
        )
      ]
    })
  }
})

export const meta = { centered: true, defaultExpanded: false }
