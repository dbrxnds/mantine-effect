import type { Html } from "@effect/ui/html"
import { DataList, DataListItem, DataListItemLabel, DataListItemValue } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  DataList(h, { orientation: "vertical", withDivider: true }).children(
    DataListItem(h).children(
      DataListItemLabel(h).children("Name"),
      DataListItemValue(h).children("John Doe")
    ),
    DataListItem(h).children(
      DataListItemLabel(h).children("Email"),
      DataListItemValue(h).children("john@example.com")
    ),
    DataListItem(h).children(
      DataListItemLabel(h).children("Role"),
      DataListItemValue(h).children("Software Engineer")
    )
  )
