import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  ActionIcon,
  Avatar,
  Badge,
  Box,
  Button,
  Card,
  Group,
  Indicator,
  ScrollArea,
  Stack,
  Switch,
  Table,
  TableTbody,
  TableTd,
  TableTh,
  TableThead,
  TableTr,
  Tabs,
  Text,
  TextInput,
  Tour,
  TourStep
} from "mantine-effect"
import { BellIcon, GearSixIcon, MagnifyingGlassIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({
  ClickedStartTour: {},
  RequestedStep: { step: Schema.Number },
  RequestedCloseTour: {},
  PickedTab: { tab: Schema.NullOr(Schema.String) },
  ToggledEmail: { checked: Schema.Boolean },
  ToggledPush: { checked: Schema.Boolean },
  ToggledDigest: { checked: Schema.Boolean }
})

const activity = [
  { user: "Alice", action: "Created project", status: "Complete", color: "green" },
  { user: "Bob", action: "Updated settings", status: "In progress", color: "blue" },
  { user: "Carol", action: "Deleted file", status: "Failed", color: "red" },
  { user: "Dave", action: "Uploaded report", status: "Complete", color: "green" },
  { user: "Eve", action: "Reviewed PR", status: "Pending", color: "yellow" }
]

export const Demo = Html.component({
  name: "TourComplexDemo",
  model: Schema.Struct({
    active: Schema.Boolean,
    step: Schema.Number,
    tab: Schema.NullOr(Schema.String),
    email: Schema.Boolean,
    push: Schema.Boolean,
    digest: Schema.Boolean
  }),
  message: Msg
}).make({
  init: () => ({ active: false, step: 0, tab: "overview", email: true, push: false, digest: true }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedStartTour: () => $.evolve({ step: 0, active: true }),
      RequestedStep: ({ step }) => $.evolve({ step }),
      RequestedCloseTour: () => $.evolve({ active: false }),
      PickedTab: ({ tab }) => $.evolve({ tab }),
      ToggledEmail: ({ checked }) => $.evolve({ email: checked }),
      ToggledPush: ({ checked }) => $.evolve({ push: checked }),
      ToggledDigest: ({ checked }) => $.evolve({ digest: checked })
    }),
  view: (h, model) =>
    h.div.children(
      Card(h, { withBorder: true }).children(
        Group(h, { justify: "space-between", mb: "md" }).children(
          Group(h).children(
            Avatar(h, { color: "blue", radius: "xl", attributes: { root: { id: "complex-avatar" } } }).children("JD"),
            h.div.children(
              Text(h, { size: "sm", fw: 500 }).children("John Doe"),
              Text(h, { size: "xs", c: "dimmed" }).children("Admin")
            )
          ),
          Group(h, { gap: "xs" }).children(
            TextInput(h, {
              id: "complex-search",
              placeholder: "Search...",
              size: "xs",
              leftSection: MagnifyingGlassIcon(h, { size: 14 }),
              w: 200
            }),
            Indicator(h, { processing: true, attributes: { root: { id: "complex-notifications" } } }).children(
              ActionIcon(h, { variant: "default", size: "lg" }).children(BellIcon(h, { size: 18 }))
            ),
            ActionIcon(h, { variant: "default", size: "lg", attributes: { root: { id: "complex-settings" } } })
              .children(GearSixIcon(h, { size: 18 }))
          )
        ),
        Tabs(h, {
          id: "complex-tabs",
          value: model.tab,
          onChange: (tab) => Msg.PickedTab({ tab }),
          mb: "md",
          view: (tabs) =>
            tabs.list().children(
              tabs.tab({ value: "overview" }).children("Overview"),
              tabs.tab({ value: "analytics" }).children("Analytics"),
              tabs.tab({ value: "reports" }).children("Reports"),
              tabs.tab({ value: "settings" }).children("Settings")
            )
        }),
        ScrollArea(h, {
          h: 200,
          type: "always",
          children: Stack(h, { gap: "md" }).children(
            Group(h, { justify: "space-between" }).children(
              Text(h, { fw: 500 }).children("Recent activity"),
              Badge(h, { variant: "light", color: "green", attributes: { root: { id: "complex-badge" } } })
                .children("12 new")
            ),
            Table(h, { attributes: { table: { id: "complex-table" } } }).children(
              TableThead(h).children(
                TableTr(h).children(
                  TableTh(h).children("User"),
                  TableTh(h).children("Action"),
                  TableTh(h).children("Status")
                )
              ),
              TableTbody(h).children(
                ...activity.map((row) =>
                  TableTr(h).children(
                    TableTd(h).children(row.user),
                    TableTd(h).children(row.action),
                    TableTd(h).children(
                      Badge(h, { color: row.color, variant: "light", size: "sm" }).children(row.status)
                    )
                  )
                )
              )
            ),
            Box(h, {
              p: "md",
              style: {
                border: "1px solid var(--mantine-color-default-border)",
                borderRadius: "var(--mantine-radius-default)"
              }
            }).attr("id", "complex-preferences").children(
              Text(h, { fw: 500, mb: "xs" }).children("Preferences"),
              Stack(h, { gap: "xs" }).children(
                Switch(h, {
                  label: "Email notifications",
                  checked: model.email,
                  onChange: (checked) => Msg.ToggledEmail({ checked })
                }),
                Switch(h, {
                  label: "Push notifications",
                  checked: model.push,
                  onChange: (checked) => Msg.ToggledPush({ checked })
                }),
                Switch(h, {
                  label: "Weekly digest",
                  checked: model.digest,
                  onChange: (checked) => Msg.ToggledDigest({ checked })
                })
              )
            )
          )
        })
      ),
      Button(h, { mt: "md", onPress: Msg.ClickedStartTour() }).children("Start tour"),
      Tour(h, {
        active: model.active,
        step: model.step,
        onStepChange: (step) => Msg.RequestedStep({ step }),
        onClose: Msg.RequestedCloseTour(),
        closeOnOverlayClick: true,
        steps: [
          TourStep({
            title: "Welcome to the dashboard",
            children:
              "Let us show you around! This tour will walk you through the main features of your new dashboard."
          }),
          TourStep({
            target: "#complex-avatar",
            title: "Your profile",
            position: "bottom-start",
            children:
              "This is your profile section. Click on your avatar to manage account settings, change your role, or sign out."
          }),
          TourStep({
            target: "#complex-search",
            title: "Search",
            position: "bottom",
            children:
              "Use the search bar to quickly find projects, users, reports, and settings across the entire application."
          }),
          TourStep({
            target: "#complex-notifications",
            title: "Notifications",
            position: "bottom-end",
            children:
              "The notification bell shows real-time alerts. The pulsing indicator means you have unread notifications."
          }),
          TourStep({
            target: "#complex-tabs",
            title: "Navigation tabs",
            position: "bottom",
            children:
              "Switch between different sections of your dashboard using these tabs. Each tab provides a different view of your data."
          }),
          TourStep({
            target: "#complex-table",
            title: "Activity feed",
            position: "top",
            spotlightPadding: 16,
            children:
              "The activity table shows recent actions by your team members. Each row displays the user, their action, and the current status. This element is inside a scroll area – the tour scrolls it into view automatically."
          }),
          TourStep({
            target: "#complex-preferences",
            title: "Preferences",
            position: "top",
            spotlightPadding: 0,
            children:
              "Scroll down to find your notification preferences. Customize which alerts you receive and how often. You are all set!"
          })
        ]
      })
    )
})

export const meta = { defaultExpanded: false }
