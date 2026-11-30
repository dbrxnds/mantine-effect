/**
 * The demo: a Mantine kitchen sink on Effect UI. One component, `Showcase`,
 * owns every value; the root mounts it under MantineProvider (color scheme)
 * and Notifications (toasts), with a custom theme bound by `createMantine`.
 */
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  createMantine,
  MantineProvider,
  MantineProviderMessage,
  MantineStyles,
  MenuDivider,
  MenuDropdown,
  MenuItem,
  MenuLabel,
  MenuTarget,
  NotificationsProvider,
  showNotification
} from "../../src/index.ts"

export const mantine = createMantine({
  primaryColor: "violet",
  defaultRadius: "md",
  components: { Badge: { defaultProps: { variant: "light" } } }
})

const {
  Accordion,
  ActionIcon,
  Alert,
  Anchor,
  Avatar,
  AvatarGroup,
  Badge,
  Blockquote,
  Button,
  Card,
  Checkbox,
  Chip,
  Code,
  Container,
  Divider,
  Grid,
  GridCol,
  Group,
  Kbd,
  Loader,
  Menu,
  Modal,
  Notifications,
  Pagination,
  Paper,
  PasswordInput,
  Progress,
  Radio,
  RadioGroup,
  RingProgress,
  SegmentedControl,
  Select,
  SimpleGrid,
  Skeleton,
  Slider,
  Stack,
  Stepper,
  Switch,
  Table,
  Tabs,
  Text,
  TextInput,
  ThemeIcon,
  Timeline,
  Title,
  Tooltip
} = mantine

const ShowcaseModel = Schema.Struct({
  name: Schema.String,
  password: Schema.String,
  showPassword: Schema.Boolean,
  terms: Schema.Boolean,
  notify: Schema.Boolean,
  plan: Schema.String,
  framework: Schema.NullOr(Schema.String),
  frameworkOpen: Schema.Boolean,
  view: Schema.String,
  volume: Schema.Number,
  tab: Schema.String,
  faq: Schema.NullOr(Schema.String),
  modal: Schema.Boolean,
  menu: Schema.Boolean,
  tooltip: Schema.Boolean,
  page: Schema.Number,
  step: Schema.Number,
  chips: Schema.Array(Schema.String),
  lastAction: Schema.String,
  saved: Schema.Number
})
type ShowcaseModel = typeof ShowcaseModel.Type

const Msg = UiSchema.TaggedEnum({
  UpdatedName: { name: Schema.String },
  UpdatedPassword: { password: Schema.String },
  ToggledPasswordVisibility: { visible: Schema.Boolean },
  ToggledTerms: { checked: Schema.Boolean },
  ToggledNotify: { checked: Schema.Boolean },
  PickedPlan: { plan: Schema.String },
  PickedFramework: { value: Schema.NullOr(Schema.String) },
  RequestedOpenFramework: {},
  RequestedCloseFramework: {},
  PickedView: { view: Schema.String },
  MovedVolume: { volume: Schema.Number },
  SelectedTab: { value: Schema.String },
  ToggledFaq: { value: Schema.NullOr(Schema.String) },
  ClickedOpenModal: {},
  RequestedCloseModal: {},
  RequestedOpenMenu: {},
  RequestedCloseMenu: {},
  PickedMenuItem: { value: Schema.String },
  RequestedOpenTooltip: {},
  RequestedCloseTooltip: {},
  ChangedPage: { page: Schema.Number },
  ClickedStep: { step: Schema.Number },
  ClickedNextStep: {},
  ClickedPreviousStep: {},
  PickedChips: { chips: Schema.Array(Schema.String) },
  ClickedSave: {},
  ClickedToggleScheme: {}
})

const icon = (h: Html.H<any>, d: string) =>
  h.svg
    .attrs({
      viewBox: "0 0 24 24",
      width: "18",
      height: "18",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round"
    })
    .children(h.path.attr("d", d))

const SUN = "M12 4V2m0 20v-2m8-8h2M2 12h2m13.66-5.66 1.41-1.41M4.93 19.07l1.41-1.41m0-11.32L4.93 4.93m14.14 14.14-1.41-1.41M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z"
const MOON = "M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"
const BOLT = "M13 2 3 14h9l-1 8 10-12h-9l1-8z"
const HEART = "M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"
const INFO = "M12 16v-4m0-4h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z"
const SETTINGS = "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"

const Showcase = Html.component({
  name: "Showcase",
  model: ShowcaseModel,
  message: Msg,
  reads: { mantine: MantineProvider }
}).make({
  init: (): ShowcaseModel => ({
    name: "Ada Lovelace",
    password: "",
    showPassword: false,
    terms: true,
    notify: false,
    plan: "pro",
    framework: "Effect UI",
    frameworkOpen: false,
    view: "Grid",
    volume: 40,
    tab: "overview",
    faq: "what",
    modal: false,
    menu: false,
    tooltip: false,
    page: 3,
    step: 1,
    chips: ["effect"],
    lastAction: "nothing yet",
    saved: 0
  }),
  update: {
    UpdatedName: ($, { name }) => $.evolve({ name }),
    UpdatedPassword: ($, { password }) => $.evolve({ password }),
    ToggledPasswordVisibility: ($, { visible }) => $.evolve({ showPassword: visible }),
    ToggledTerms: ($, { checked }) => $.evolve({ terms: checked }),
    ToggledNotify: ($, { checked }) => $.evolve({ notify: checked }),
    PickedPlan: ($, { plan }) => $.evolve({ plan }),
    PickedFramework: ($, { value }) => $.evolve({ framework: value, frameworkOpen: false }),
    RequestedOpenFramework: ($) => $.evolve({ frameworkOpen: true }),
    RequestedCloseFramework: ($) => $.evolve({ frameworkOpen: false }),
    PickedView: ($, { view }) => $.evolve({ view }),
    MovedVolume: ($, { volume }) => $.evolve({ volume }),
    SelectedTab: ($, { value }) => $.evolve({ tab: value }),
    ToggledFaq: ($, { value }) => $.evolve({ faq: value }),
    ClickedOpenModal: ($) => $.evolve({ modal: true }),
    RequestedCloseModal: ($) => $.evolve({ modal: false }),
    RequestedOpenMenu: ($) => $.evolve({ menu: true }),
    RequestedCloseMenu: ($) => $.evolve({ menu: false }),
    PickedMenuItem: ($, { value }) => $.evolve({ menu: false, lastAction: `menu: ${value}` }),
    RequestedOpenTooltip: ($) => $.evolve({ tooltip: true }),
    RequestedCloseTooltip: ($) => $.evolve({ tooltip: false }),
    ChangedPage: ($, { page }) => $.evolve({ page }),
    ClickedStep: ($, { step }) => $.evolve({ step }),
    ClickedNextStep: ($) => $.evolve({ step: (step) => Math.min(step + 1, 3) }),
    ClickedPreviousStep: ($) => $.evolve({ step: (step) => Math.max(step - 1, 0) }),
    PickedChips: ($, { chips }) => $.evolve({ chips }),
    ClickedSave: ($) =>
      $.evolve({ saved: (n) => n + 1 }).send(
        NotificationsProvider,
        showNotification({
          id: `saved-${$.model.saved + 1}`,
          title: "Profile saved",
          message: `${$.model.name} is on the ${$.model.plan} plan.`,
          type: "success"
        })
      ),
    ClickedToggleScheme: ($) => $.send(MantineProvider, MantineProviderMessage.RequestedColorSchemeToggle())
  },
  view: (h, model) => {
    const dark = h.reads.mantine.computedColorScheme === "dark"
    return Container(h, { size: "lg", py: "xl" }).children(
      Stack(h, { gap: "xl" }).children(
        // Header
        Group(h, { justify: "space-between" }).children(
          Stack(h, { gap: 4 }).children(
            Title(h, { order: 1 }).children("mantine-effect"),
            Text(h, { c: "dimmed" }).children(
              "Mantine's components, theme and CSS, rendered by ",
              Code(h).children("@effect/ui"),
              ". No React."
            )
          ),
          Group(h, { gap: "xs" }).children(
            Badge(h, { size: "lg" }).children("Mantine 8.3"),
            ActionIcon(h, {
              variant: "default",
              size: "lg",
              onPress: Msg.ClickedToggleScheme(),
              attributes: { root: { "aria-label": "Toggle color scheme" } }
            }).children(icon(h, dark ? SUN : MOON))
          )
        ),
        // Buttons
        Paper(h, { withBorder: true, p: "lg" }).children(
          Stack(h).children(
            Title(h, { order: 3 }).children("Buttons and badges"),
            Group(h).children(
              ...(["filled", "light", "outline", "subtle", "default", "white"] as const).map((variant) =>
                Button(h, { variant }).children(variant)
              ),
              Button(h, { variant: "gradient", gradient: { from: "violet", to: "cyan", deg: 90 } }).children("gradient"),
              Button(h, { loading: true }).children("Loading"),
              Button(h, { leftSection: icon(h, HEART), color: "pink" }).children("With icon")
            ),
            Group(h).children(
              ...(["blue", "teal", "orange", "red", "grape"] as const).map((color) =>
                Badge(h, { color }).children(color)
              ),
              Badge(h, { variant: "dot" }).children("dot"),
              Badge(h, { variant: "outline", color: "gray" }).children("outline"),
              ThemeIcon(h, { variant: "light", radius: "xl" }).children(icon(h, BOLT)),
              Loader(h, { size: "sm" }),
              Loader(h, { size: "sm", type: "dots", color: "teal" }),
              Kbd(h).children("⌘ K")
            )
          )
        ),
        // Form + tabs
        Grid(h, { gutter: "lg" }).children(
          GridCol(h, { span: 6 }).children(
            Card(h, { withBorder: true, padding: "lg", h: "100%" }).children(
              Stack(h).children(
                Title(h, { order: 3 }).children("Form"),
                TextInput(h, {
                  label: "Name",
                  description: "Shown on your profile",
                  value: model.name,
                  onChange: (name) => Msg.UpdatedName({ name }),
                  error: model.name.trim() === "" ? "Name is required" : undefined,
                  withAsterisk: true
                }),
                PasswordInput(h, {
                  label: "Password",
                  placeholder: "At least 8 characters",
                  value: model.password,
                  onChange: (password) => Msg.UpdatedPassword({ password }),
                  visible: model.showPassword,
                  onVisibilityChange: (visible) => Msg.ToggledPasswordVisibility({ visible })
                }),
                Select(h, {
                  label: "Framework",
                  data: ["React", "Svelte", "Effect UI"],
                  value: model.framework,
                  onChange: (value) => Msg.PickedFramework({ value }),
                  dropdownOpened: model.frameworkOpen,
                  onDropdownOpen: Msg.RequestedOpenFramework(),
                  onDropdownClose: Msg.RequestedCloseFramework()
                }),
                RadioGroup(h, {
                  label: "Plan",
                  value: model.plan,
                  onChange: (plan) => Msg.PickedPlan({ plan }),
                  children: (group) =>
                    Group(h, { mt: "xs" }).children(
                      Radio(h, { label: "Free", ...group.item("free") }),
                      Radio(h, { label: "Pro", ...group.item("pro") }),
                      Radio(h, { label: "Team", ...group.item("team") })
                    )
                }),
                Checkbox(h, {
                  label: "I accept the terms",
                  checked: model.terms,
                  onChange: (checked) => Msg.ToggledTerms({ checked })
                }),
                Switch(h, {
                  label: "Email me about updates",
                  checked: model.notify,
                  onChange: (checked) => Msg.ToggledNotify({ checked })
                }),
                Group(h, { justify: "flex-end" }).children(
                  Button(h, {
                    disabled: !model.terms || model.name.trim() === "",
                    onPress: Msg.ClickedSave()
                  }).children("Save profile")
                )
              )
            )
          ),
          GridCol(h, { span: 6 }).children(
            Card(h, { withBorder: true, padding: "lg", h: "100%" }).children(
              Stack(h).children(
                Title(h, { order: 3 }).children("Controls"),
                SegmentedControl(h, {
                  data: ["Grid", "List", "Board"],
                  value: model.view,
                  onChange: (view) => Msg.PickedView({ view }),
                  fullWidth: true
                }),
                Text(h, { size: "sm", fw: 500 }).children(`Volume: ${model.volume}`),
                Slider(h, {
                  value: model.volume,
                  onChange: (volume) => Msg.MovedVolume({ volume }),
                  marks: [{ value: 0, label: "0" }, { value: 50, label: "50" }, { value: 100, label: "100" }],
                  mb: "md"
                }),
                Group(h, { gap: "xs" }).children(
                  ...["effect", "schema", "stream"].map((value) =>
                    Chip(h, {
                      value,
                      checked: model.chips.includes(value),
                      onChange: (checked) =>
                        Msg.PickedChips({
                          chips: checked ? [...model.chips, value] : model.chips.filter((chip) => chip !== value)
                        })
                    }).children(value)
                  )
                ),
                Tabs(h, {
                  value: model.tab,
                  onChange: (value) => Msg.SelectedTab({ value: value ?? model.tab }),
                  tabs: [{ value: "overview" }, { value: "activity" }, { value: "settings", disabled: true }],
                  view: (tabs) => [
                    tabs.list().children(
                      tabs.tab({ value: "overview" }).children("Overview"),
                      tabs.tab({ value: "activity" }).children("Activity"),
                      tabs.tab({ value: "settings" }).children("Settings")
                    ),
                    tabs.panel({ value: "overview" }).children(
                      Stack(h, { gap: "xs", pt: "sm" }).children(
                        Text(h, { size: "sm" }).children("Storage"),
                        Progress(h, { value: 68, size: "lg", striped: true, animated: true }),
                        Group(h).children(
                          RingProgress(h, {
                            size: 90,
                            thickness: 9,
                            sections: [{ value: 40, color: "violet" }, { value: 25, color: "cyan" }]
                          }),
                          Stack(h, { gap: 0 }).children(
                            Text(h, { fw: 700, size: "xl" }).children("65%"),
                            Text(h, { c: "dimmed", size: "xs" }).children("of quota used")
                          )
                        )
                      )
                    ),
                    tabs.panel({ value: "activity" }).children(
                      Timeline(h, {
                        mt: "sm",
                        active: 1,
                        bulletSize: 20,
                        lineWidth: 2,
                        items: [
                          { title: "Ported Button", children: Text(h, { size: "xs", c: "dimmed" }).children("Parity with React Mantine") },
                          { title: "Ported 120 more", children: Text(h, { size: "xs", c: "dimmed" }).children("Five agents in parallel") },
                          { title: "Ship it", children: Text(h, { size: "xs", c: "dimmed" }).children("Soon") }
                        ]
                      })
                    ),
                    tabs.panel({ value: "settings" }).children("Disabled")
                  ]
                })
              )
            )
          )
        ),
        // Disclosure + overlays
        SimpleGrid(h, { cols: 2, spacing: "lg" }).children(
          Paper(h, { withBorder: true, p: "lg" }).children(
            Stack(h).children(
              Title(h, { order: 3 }).children("Accordion"),
              Accordion(h, {
                value: model.faq,
                onChange: (value) => Msg.ToggledFaq({ value }),
                variant: "separated",
                view: (accordion) => [
                  accordion.item({ value: "what" }, (item) => [
                    item.control().children("What is this?"),
                    item.panel().children(
                      "Every component renders Mantine's DOM, so Mantine's own stylesheet styles it."
                    )
                  ]),
                  accordion.item({ value: "how" }, (item) => [
                    item.control().children("How is it tested?"),
                    item.panel().children(
                      "Each port is rendered to HTML next to real @mantine/core in React, and the trees are compared."
                    )
                  ]),
                  accordion.item({ value: "state" }, (item) => [
                    item.control().children("Where does state live?"),
                    item.panel().children("In the Model. Kit components own focus, ARIA and keyboard handling.")
                  ])
                ]
              })
            )
          ),
          Paper(h, { withBorder: true, p: "lg" }).children(
            Stack(h).children(
              Title(h, { order: 3 }).children("Overlays"),
              Group(h).children(
                Button(h, { variant: "light", onPress: Msg.ClickedOpenModal() }).children("Open modal"),
                Menu(h, {
                  opened: model.menu,
                  onChange: (opened) => opened ? Msg.RequestedOpenMenu() : Msg.RequestedCloseMenu(),
                  items: [
                    { value: "settings", label: "Settings" },
                    { value: "messages", label: "Messages" },
                    { value: "delete", label: "Delete account" }
                  ],
                  onItemClick: (value) => Msg.PickedMenuItem({ value }),
                  children: (menu) => [
                    MenuTarget(menu, h.button.class("mantine-focus-auto", "demo-plain-button").attr("type", "button").children("Menu ▾")),
                    MenuDropdown(menu).children(
                      MenuLabel(menu).children("Application"),
                      MenuItem(menu, { value: "settings", leftSection: icon(h, SETTINGS) }).children("Settings"),
                      MenuItem(menu, { value: "messages" }).children("Messages"),
                      MenuDivider(menu),
                      MenuItem(menu, { value: "delete", color: "red" }).children("Delete account")
                    )
                  ]
                }),
                Tooltip(h, {
                  label: "Tooltips use the top layer",
                  opened: model.tooltip,
                  onChange: (opened) => opened ? Msg.RequestedOpenTooltip() : Msg.RequestedCloseTooltip(),
                  children: h.button.attr("type", "button").class("mantine-focus-auto", "demo-plain-button").children("Hover me")
                })
              ),
              Text(h, { size: "sm", c: "dimmed" }).children(`Last menu action: ${model.lastAction}`),
              Alert(h, { title: "Heads up", icon: icon(h, INFO), color: "cyan" }).children(
                "Popovers, menus and tooltips are positioned by @effect/ui-kit instead of Floating UI."
              ),
              Blockquote(h, { cite: "– Mantine docs", color: "violet" }).children(
                "Build fully functional accessible web applications faster than ever."
              )
            )
          )
        ),
        // Data
        Paper(h, { withBorder: true, p: "lg" }).children(
          Stack(h).children(
            Group(h, { justify: "space-between" }).children(
              Title(h, { order: 3 }).children("Data"),
              AvatarGroup(h).children(
                Avatar(h, { withinGroup: true, name: "Ada Lovelace", color: "initials" }),
                Avatar(h, { withinGroup: true, name: "Alan Turing", color: "initials" }),
                Avatar(h, { withinGroup: true, name: "Grace Hopper", color: "initials" }),
                Avatar(h, { withinGroup: true }).children("+5")
              )
            ),
            Table(h, {
              striped: true,
              highlightOnHover: true,
              withTableBorder: true,
              data: {
                head: ["Component", "Built on", "Parity tests"],
                body: [
                  ["Button", "native <button>", "16"],
                  ["Tabs", "@effect/ui-kit Tabs", "13"],
                  ["Select", "@effect/ui-kit Combobox", "parity + behaviour"],
                  ["Modal", "@effect/ui-kit Dialog", "parity + behaviour"]
                ]
              }
            }),
            Group(h, { justify: "space-between" }).children(
              Pagination(h, { total: 12, value: model.page, onChange: (page) => Msg.ChangedPage({ page }) }),
              Text(h, { size: "sm", c: "dimmed" }).children(`Page ${model.page} of 12`)
            ),
            Divider(h, { label: "Stepper", labelPosition: "center" }),
            Stepper(h, {
              active: model.step,
              onStepClick: (step) => Msg.ClickedStep({ step }),
              steps: [
                { label: "Account", description: "Create an account", children: "Step 1: account details" },
                { label: "Verify", description: "Check your email", children: "Step 2: verify the email" },
                { label: "Done", description: "Get full access", children: "Step 3: all set" }
              ],
              completed: "Completed! Everything is set up."
            }),
            Group(h, { justify: "center" }).children(
              Button(h, { variant: "default", onPress: Msg.ClickedPreviousStep() }).children("Back"),
              Button(h, { onPress: Msg.ClickedNextStep() }).children("Next step")
            ),
            Group(h).children(
              Skeleton(h, { height: 12, width: "30%", radius: "xl" }),
              Skeleton(h, { height: 12, width: "50%", radius: "xl" })
            ),
            Text(h, { size: "xs", c: "dimmed", ta: "center" }).children(
              "Source: ",
              Anchor(h, { href: "https://mantine.dev", target: "_blank" }).children("mantine.dev"),
              " · ",
              Anchor(h, { href: "https://github.com/Effect-TS/ui", target: "_blank" }).children("Effect UI")
            )
          )
        ),
        Modal(h, {
          opened: model.modal,
          onClose: Msg.RequestedCloseModal(),
          title: "Edit profile",
          centered: true,
          children: Stack(h).children(
            Text(h, { size: "sm" }).children("A Mantine modal on the kit's Dialog: focus trap, Escape and the overlay click all ask the Showcase to close it."),
            TextInput(h, { label: "Name", value: model.name, onChange: (name) => Msg.UpdatedName({ name }) }),
            Group(h, { justify: "flex-end" }).children(
              Button(h, { variant: "default", onPress: Msg.RequestedCloseModal() }).children("Cancel"),
              Button(h, { onPress: Msg.RequestedCloseModal() }).children("Done")
            )
          )
        })
      )
    )
  }
})

export const App = Html.component({
  name: "App",
  model: Schema.Struct({}),
  message: Schema.Never
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    MantineProvider(h, {
      props: { defaultColorScheme: "light" },
      view: () =>
        Notifications(h, {
          position: "top-right",
          types: { success: { color: "teal" } },
          children: h.div(MantineStyles(h, mantine.css), Showcase(h, {}))
        })
    })
})
