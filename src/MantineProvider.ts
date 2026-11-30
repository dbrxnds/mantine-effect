/**
 * MantineProvider — Mantine's provider on Effect UI.
 *
 * Upstream: `MantineProvider` + `MantineCssVariables` + `ColorSchemeScript` +
 * `useMantineColorScheme`. Here: a headless owner component that
 *
 * - sets `data-mantine-color-scheme` on `<html>` through the document head,
 *   so server HTML is right before any script runs,
 * - owns the color scheme preference (`light`, `dark` or `auto`), resolves
 *   `auto` with a `prefers-color-scheme` media query subscription, and
 *   shares `{ colorScheme, computedColorScheme }` with every component below.
 *
 * A descendant reads it with `reads: { mantine: MantineProvider }` and
 * changes it with `$.send(MantineProvider, MantineProviderMessage.RequestedColorScheme({ colorScheme }))`
 * (Mantine's `setColorScheme`) or `RequestedColorSchemeToggle()`
 * (`toggleColorScheme`).
 *
 *   MantineProvider(h, {
 *     props: { defaultColorScheme: "auto" },
 *     view: () => h.div(MantineStyles(h, mantine.css), App(h, {}))
 *   })
 *
 * The theme itself isn't shared: it holds functions, which a shared value
 * can't encode for hydration. Bind it to the components with
 * `createMantine(theme)`, and write its CSS variables with `MantineStyles`
 * (only what differs from the vendored `mantine.css`).
 *
 * Declared divergence: the preference isn't persisted to localStorage, and
 * there is no `ColorSchemeScript`: the head sets the attribute during server
 * rendering instead. To keep a choice across visits, store the shared
 * `colorScheme` in the app and pass it back as `defaultColorScheme`.
 */
import { UiSchema } from "@effect/ui"
import { Html, HtmlHead, HtmlSubscription } from "@effect/ui/html"
import { Schema } from "effect"

export const MantineColorSchemePreference = Schema.Literals(["light", "dark", "auto"])
export type MantineColorSchemePreference = typeof MantineColorSchemePreference.Type

export const MantineProviderProps = Schema.Struct({
  /** The scheme before the user picks one. `light` by default, as Mantine. */
  defaultColorScheme: Schema.optional(MantineColorSchemePreference),
  /** Forces a scheme and ignores requests, as Mantine's `forceColorScheme`. */
  forceColorScheme: Schema.optional(Schema.Literals(["light", "dark"])),
})
export type MantineProviderProps = typeof MantineProviderProps.Type

export const MantineProviderModel = Schema.Struct({
  colorScheme: Schema.NullOr(MantineColorSchemePreference),
  systemDark: Schema.Boolean
})
export type MantineProviderModel = typeof MantineProviderModel.Type

export const MantineProviderMessage = UiSchema.TaggedEnum({
  RequestedColorScheme: { colorScheme: MantineColorSchemePreference },
  RequestedColorSchemeToggle: {},
  RequestedColorSchemeClear: {},
  ChangedSystemColorScheme: { dark: Schema.Boolean }
})
export type MantineProviderMessage = typeof MantineProviderMessage.Type

const preference = (model: MantineProviderModel, props: MantineProviderProps): MantineColorSchemePreference =>
  props.forceColorScheme ?? model.colorScheme ?? props.defaultColorScheme ?? "light"

const computed = (model: MantineProviderModel, props: MantineProviderProps): "light" | "dark" => {
  const scheme = preference(model, props)
  return scheme === "auto" ? (model.systemDark ? "dark" : "light") : scheme
}

export const MantineProvider = Html.component({
  name: "MantineProvider",
  props: MantineProviderProps,
  model: MantineProviderModel,
  message: MantineProviderMessage,
  shares: {
    value: ({ model, props }) => ({
      colorScheme: preference(model, props),
      computedColorScheme: computed(model, props)
    }),
    receives: ["RequestedColorScheme", "RequestedColorSchemeToggle", "RequestedColorSchemeClear"]
  }
}).make({
  init: () => ({ colorScheme: null, systemDark: false }),
  update: ($, message) =>
    MantineProviderMessage.match(message, {
      RequestedColorScheme: ({ colorScheme }) =>
        $.props.forceColorScheme ? $.model : $.evolve({ colorScheme }),
      // Mantine's toggleColorScheme: from the computed scheme to the other one.
      RequestedColorSchemeToggle: () =>
        $.props.forceColorScheme
          ? $.model
          : $.evolve({ colorScheme: computed($.model, $.props) === "dark" ? "light" : "dark" }),
      RequestedColorSchemeClear: () => $.evolve({ colorScheme: null }),
      ChangedSystemColorScheme: ({ dark }) => $.evolve({ systemDark: dark })
    }),
  subscriptions: ({ model, props }) => [
    preference(model, props) === "auto" &&
    HtmlSubscription.onMediaQuery(
      "(prefers-color-scheme: dark)",
      (dark) => MantineProviderMessage.ChangedSystemColorScheme({ dark })
    )
  ],
  head: ({ model, props }) => [
    HtmlHead.htmlData("data-mantine-color-scheme", computed(model, props))
  ],
  // The consumer's closure reads the scheme, to draw a toggle in place.
  parts: (p, model) => ({
    colorScheme: preference(model, p.props),
    computedColorScheme: computed(model, p.props)
  })
})

/**
 * The theme's `<style data-mantine-styles>`, as `MantineCssVariables`. Place
 * it once, inside the provider's closure or anywhere in the page. Nothing
 * for the default theme. `<style>` isn't in Effect UI's typed vocabulary,
 * so this goes through `h.el`; the CSS is the theme's, never user input.
 */
export const MantineStyles = <Msg>(h: Html.H<Msg>, css: string) =>
  css === "" ? undefined : h.el("style").attr("data-mantine-styles", "true").children(css)
