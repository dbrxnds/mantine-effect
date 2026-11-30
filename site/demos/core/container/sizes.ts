import type { Html } from "@effect/ui/html"
import { createMantine, rem } from "mantine-effect"

const CONTAINER_SIZES: Record<string, number> = {
  xxs: 300,
  xs: 400,
  sm: 500,
  md: 600,
  lg: 700,
  xl: 800,
  xxl: 900
}

const { Container } = createMantine({
  components: {
    Container: {
      vars: (_, { size, fluid }) => ({
        root: {
          "--container-size": fluid
            ? "100%"
            : size !== undefined && size in CONTAINER_SIZES
            ? rem(CONTAINER_SIZES[size])
            : rem(size)
        }
      })
    }
  }
})

export const view = <Msg>(h: Html.H<Msg>) =>
  Container(h, { size: "xxs", bg: "var(--mantine-color-blue-light)" }).children("Container with custom size")
