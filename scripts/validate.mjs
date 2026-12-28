import { catalog, terms } from '../src/lib/catalog.mjs'
const papers = catalog()
console.log(
  papers.length +
    ' published original reading notes, ' +
    terms.length +
    ' terms validated. Manuscript reuse permissions must be checked separately.',
)
