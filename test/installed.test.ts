// The port doesn't copy Mantine's CSS: styles.css imports it from the pinned
// packages. The class maps can't be imported without loading React, so
// src/core/classes.ts is generated; these checks fail when it drifts from
// the installed packages (run `pnpm gen`).
import { assert, describe, it } from "@effect/vitest"
import { readFileSync } from "node:fs"
// @ts-expect-error: plain ESM script without types
import { installedVersion, readClassMaps, renderClassesModule } from "../scripts/classMaps.mjs"
import { MANTINE_VERSION } from "../src/core/mantineVersion.ts"

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"))

describe("installed Mantine", () => {
  it("is the pinned version the port tracks", () => {
    assert.strictEqual(installedVersion("@mantine/core"), MANTINE_VERSION)
    for (const name of ["@mantine/core", "@mantine/hooks", "@mantine/notifications"]) {
      assert.strictEqual(pkg.dependencies[name], MANTINE_VERSION, `${name} must be pinned to ${MANTINE_VERSION}`)
      assert.strictEqual(installedVersion(name), MANTINE_VERSION)
    }
  })

  it("class maps match the installed packages", () => {
    const generated = readFileSync(new URL("../src/core/classes.ts", import.meta.url), "utf8")
    assert.strictEqual(generated, renderClassesModule(readClassMaps()))
  })

  it("styles.css imports Mantine's CSS from the packages", () => {
    const styles = readFileSync(new URL("../src/styles/styles.css", import.meta.url), "utf8")
    assert.include(styles, `@import "@mantine/core/styles.css";`)
    assert.include(styles, `@import "@mantine/notifications/styles.css";`)
  })
})
