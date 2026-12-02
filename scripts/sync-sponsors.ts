import { access, readFile, writeFile } from "node:fs/promises"
import { fileURLToPath, pathToFileURL } from "node:url"
import { renderSponsorList } from "../lib/sponsors-readme"
import {
  BACKER_LEVEL,
  SPONSOR_URL,
  validateSponsors,
  type Sponsor,
} from "../lib/sponsors-shared"

const README_PATH = fileURLToPath(new URL("../README.md", import.meta.url))
const DATA_PATH = fileURLToPath(
  new URL("../app/data/sponsors.json", import.meta.url)
)

const START = "<!-- sponsors:start -->"
const END = "<!-- sponsors:end -->"
const GENERATED =
  "<!-- Generated from app/data/sponsors.json by `npm run sponsors`. Do not edit by hand. -->"

async function checkLogos(sponsors: Sponsor[]) {
  for (const sponsor of sponsors) {
    if (sponsor.level < BACKER_LEVEL) continue

    const logoPath = fileURLToPath(
      new URL(`../public${sponsor.logo}`, import.meta.url)
    )
    await access(logoPath).catch(() => {
      throw new Error(
        `Logo for "${sponsor.name}" not found at public${sponsor.logo}.`
      )
    })
  }
}

async function main() {
  const data = JSON.parse(await readFile(DATA_PATH, "utf8")) as {
    sponsors: Sponsor[]
  }
  const sponsors = validateSponsors(data.sponsors)
  await checkLogos(sponsors)

  const readme = await readFile(README_PATH, "utf8")
  const start = readme.indexOf(START)
  const end = readme.indexOf(END)
  if (start === -1 || end === -1 || end < start) {
    throw new Error(`README.md must contain "${START}" and "${END}".`)
  }

  const block = [START, GENERATED, renderSponsorList(sponsors), END].join("\n")
  const updated =
    readme.slice(0, start) + block + readme.slice(end + END.length)

  if (updated === readme) {
    console.log("README sponsors are up to date.")
  } else {
    await writeFile(README_PATH, updated)
    console.log("Updated the sponsors section in README.md.")
  }
}

const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href

if (isMain) {
  main().catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
}
