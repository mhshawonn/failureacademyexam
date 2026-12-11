# SSC / HSC: MCQ and Written examinations

The SSC and HSC accounts open a dashboard with two modes:

| Mode | What it is | Data |
|---|---|---|
| **MCQ Examination** | Timed MCQ exams in the shared exam engine (timer, palette, review, auto-submit). No negative marking unless an exam sets `negative_marks`. | `exams` table, imported with `npm run import:exams` |
| **Written Examination** | Question papers (PDF) to **read online** only. There is no answer input, upload or submission of any kind. | Private Storage bucket `question-papers`, imported with `npm run import:papers` |

Navigation: **Level → Mode → Subject → Exams / Question papers**. The groups (General, Science, Business
Studies, Humanities) are filters; a student is never forced to choose one.

## Subject catalog

`lib/exams/subjects.ts` holds the SSC and HSC subject lists (Bengali name, English name, paper, group).
An exam or paper names its subject with the catalog **key** (`physics`, `physics-1`), the **Bengali**
name or the **English** name. A subject that is not in the catalog still appears, under
"Other subjects". To add a subject permanently, add one line to the catalog.

Every catalog subject is listed with its real count; subjects with nothing published say
"No exams available yet." and are not clickable.

## Importing MCQ exams (unchanged format)

Questions: `question-bank/ssc/*.json` or `question-bank/hsc/*.json` with `"exam_category": "ssc"`.
Exams: `question-bank/exams/ssc/*.json` with `"category": "ssc"`, `"subject"` and optionally `"chapter"`.
Chapter exams are grouped by `chapter` on the subject page. The importer warns when a subject is not
in the catalog.

```bash
npm run import:questions -- question-bank/ssc
npm run import:exams -- question-bank/exams/ssc
```

## Importing written question papers

Put the PDF and a JSON file next to each other in `question-bank/papers/ssc/` or `question-bank/papers/hsc/`:

```json
{
  "slug": "ssc-physics-model-test-1",
  "title": "পদার্থবিজ্ঞান মডেল টেস্ট ১",
  "subject": "physics",
  "file": "ssc-physics-model-test-1.pdf",
  "chapter": null,
  "description": null,
  "total_marks": 50,
  "duration_minutes": 150,
  "instructions": ["ডান পাশের সংখ্যা প্রশ্নের পূর্ণমান জ্ঞাপক।"],
  "published": true
}
```

A file may also hold an array of papers. Only `slug`, `title`, `subject` and `file` are required.

```bash
npm run import:papers -- --dry-run   # validate everything, write nothing
npm run import:papers                # upload
```

- Creates the **private** bucket on first run (and refuses to run if it was made public).
- Idempotent: papers are matched by `slug`; PDFs are stored content-addressed, so re-running uploads
  nothing that has not changed. Changing a PDF uploads the new version and switches to it.
- Hide a paper with `"published": false`. The importer never deletes anything.
- The portal picks up changes within about a minute.
- Checks: slug format and uniqueness, the file is really a PDF (≤ 25 MB) and opens, the page count.

Bengali and mathematics render exactly as they appear in the PDF: export papers to PDF with fonts
embedded (Word, Google Docs and browsers do this by default). The viewer is pdf.js, served from this
site (`public/pdfjs/`, copied from `pdfjs-dist` on every `dev`/`build`).
