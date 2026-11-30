import { Route } from "@effect/ui"
import { Schema } from "effect"

/**
 * Every page's URL is its path under `site/content`: `/core/badge` is
 * `content/core/badge.md`, `/getting-started` is `content/getting-started.md`.
 * mantine.dev uses the same paths, so `/core/badge` here is `/core/badge` there.
 */
export const DocsRoute = Route.union({
  Home: Route.make("/"),
  Section: Route.make("/:section/:slug", { params: { section: Schema.String, slug: Schema.String } }),
  Top: Route.make("/:slug", { params: { slug: Schema.String } }),
  NotFound: Route.make("/*")
})
export type DocsRoute = typeof DocsRoute.Type

export const pagePath = (route: DocsRoute): string | undefined =>
  route._tag === "Section"
    ? `${route.params.section}/${route.params.slug}`
    : route._tag === "Top"
    ? route.params.slug
    : undefined

export const pageHref = (path: string): string => {
  const [first, second] = path.split("/")
  return second === undefined
    ? DocsRoute.Top.href({ params: { slug: first! } })
    : DocsRoute.Section.href({ params: { section: first!, slug: second } })
}
