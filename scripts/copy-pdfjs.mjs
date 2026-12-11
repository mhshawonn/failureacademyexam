// Copies the pdf.js worker, character maps, standard fonts and wasm decoders from the
// installed pdfjs-dist into public/pdfjs, so they are served from this origin (CSP: 'self')
// and always match the library version. Runs before dev and build; output is git-ignored.
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'

const require = createRequire(import.meta.url)
const root = path.dirname(require.resolve('pdfjs-dist/package.json'))
const out = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'public', 'pdfjs')
rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
cpSync(path.join(root, 'build', 'pdf.worker.min.mjs'), path.join(out, 'pdf.worker.min.mjs'))
for (const dir of ['cmaps', 'standard_fonts', 'wasm']) if (existsSync(path.join(root, dir))) cpSync(path.join(root, dir), path.join(out, dir), { recursive: true })
console.log('pdf.js assets copied to public/pdfjs')
