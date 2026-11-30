// Regenerates src/core/classes.ts and src/core/mantineVersion.ts from the
// installed @mantine/core and @mantine/notifications.
import { writeFileSync } from "node:fs"
import { installedVersion, readClassMaps, renderClassesModule } from "./classMaps.mjs"

writeFileSync(new URL("../src/core/classes.ts", import.meta.url), renderClassesModule(readClassMaps()))
writeFileSync(
  new URL("../src/core/mantineVersion.ts", import.meta.url),
  `/** The @mantine/core version whose CSS and DOM this port tracks (pinned in package.json). */\nexport const MANTINE_VERSION = "${installedVersion("@mantine/core")}"\n`
)
