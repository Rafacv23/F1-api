// Reads one BBC results table into plain rows. Pure scraping: no DB access.
//
// Every value is rendered twice: a visually-hidden span for screen readers and
// the aria-hidden one that is displayed. Read just the displayed one, otherwise
// innerText concatenates both ("AlbonALB", "2525"). Cells can also carry
// aria-hidden icon wrappers with no text, so take the last non-empty one.
//
// `columns` maps an output key to `[cellIndex, kind]`, where kind is "name" for
// the visible full name (no aria-hidden twin) or anything else for the shown
// value. Cell indexes are over `td div`, matching the BBC markup.
export const readTable = (page, label, columns) =>
  page.evaluate(
    ({ label, columns }) => {
      const table = document.querySelector(`table[aria-label="${label}"]`)
      if (!table) throw new Error(`table not found: ${label}`)

      const shown = (cell) => {
        const spans = [...(cell?.querySelectorAll('span[aria-hidden="true"]') ?? [])]
        return spans.map((span) => span.innerText.trim()).filter(Boolean).pop() || null
      }
      const fullName = (cell) =>
        cell?.querySelector("span:not([aria-hidden])")?.innerText.trim().toLowerCase() || null

      return [...table.querySelectorAll("tbody tr")].map((row) => {
        const cells = row.querySelectorAll("td div")
        return Object.fromEntries(
          Object.entries(columns).map(([key, [index, kind]]) => [
            key,
            kind === "name" ? fullName(cells[index]) : shown(cells[index]),
          ]),
        )
      })
    },
    { label, columns },
  )

export const toNumber = (value) => (value === null || value === undefined || value === "" ? null : Number(value))
