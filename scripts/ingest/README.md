# Ingestion scripts

This directory contains scripts to transform external materials (e.g., GPTo3 output) into zettelkasten-ready markdown notes for this project.

- `generateNotes.ts` — main CLI to convert source files or raw text through a model (Gemini) and emit `.md` files under `content/notes/`.
- `templates/` — prompt templates and frontmatter schemas.
- `input/` — put your raw materials here (txt, md, yaml). Subdirectories are allowed.
- `output/` — intermediate outputs (debug JSON, logs). Final markdown goes to `content/notes`.

Run:

```bash
# one-off install
npm i

# convert all files under scripts/ingest/input
npm run ingest

# convert a single file
npm run ingest:one -- --file scripts/ingest/input/sample.txt
```
