# police-statement-timeline

A static, in-browser tool that lets a local reporter paste official police statements and upload a 911 CAD CSV, then renders one chronological, source-attributed timeline that flags timestamp conflicts and coverage gaps — reconstructing a police action's record after encrypted radio kills the live scanner feed.

## Interaction Surface

The page **is** the interface. There are no flags, no commands, and no network calls; every control is an in-page DOM element with a stable `id`. The user supplies input through two affordances, drives the work with one primary action plus three secondary actions, and reads everything from three result regions.

**Input affordances**

- **`#statement-input`** — a `<textarea>`. The user pastes one or more official police statements as free text. Multiple statements may be pasted together; each non-empty line that contains a parseable clock time is treated as one statement event. An optional incident-id token in a line (e.g. `#2026-0456`, `CAD 2026-0456`, `incident 2026-0456`) links that event to a CAD row.
- **`#cad-file`** — a `<input type="file" accept=".csv">`. The user selects one 911 CAD release CSV. The CSV must contain a recognized timestamp column; recognized headers (case-insensitive) are `timestamp`, `time`, `datetime`, `call_time`. Optional recognized columns: incident id (`incident_id`, `incident`, `cad_id`, `call_id`) and description (`description`, `nature`, `event`, `disposition`). Parsing reads the file in-page via the File API.

**Configuration affordances**

- **`#timezone-select`** — a `<select>` of IANA-style offset choices (e.g. `UTC`, `America/Los_Angeles`, `America/New_York`, `America/Chicago`, `America/Phoenix`). All parsed times are normalized to this single timezone before merging and sorting. Defaults to `America/Los_Angeles`.
- **`#gap-threshold`** — a `<input type="number">` (minutes, default `15`). A gap larger than this between two consecutive CAD events is flagged in the timeline.

**Actions**

- **`#build-timeline-btn`** — a `<button>` labeled "Build Timeline". Parses both inputs, normalizes timestamps to the selected timezone, merges all events into one ascending-by-time list, detects conflicts and gaps, and renders into the result regions. This is the primary path.
- **`#export-json-btn`** — a `<button>` labeled "Export JSON". Serializes the current timeline (entries, source attribution, raw timestamp strings, flags, and settings) to a downloadable `.json` file. Disabled until a timeline has been built.
- **`#export-md-btn`** — a `<button>` labeled "Export Markdown". Serializes the current timeline to a downloadable `.md` file as a human-readable table. Disabled until a timeline has been built.
- **`#import-json`** — a `<input type="file" accept=".json">`. Selecting a file previously produced by `#export-json-btn` rebuilds the timeline view from that file (no re-parsing of statements/CSV), reproducing the same ordering and source attributions.

**Result regions**

- **`#timeline`** — a `<table>`. Holds the merged timeline. One `<tr>` per event with columns: normalized time, raw timestamp string, source, incident id, description, flags. Empty until a successful build.
- **`#summary`** — a `<div>`. A one-line text summary of the built timeline (event counts per source, conflict count, gap count).
- **`#error`** — a `<div>` with `role="alert"`. Shows a specific, visible error message when input is rejected. When an error is shown, `#timeline` and `#summary` are cleared — no partial timeline is rendered.

## Output schema / format

The tool emits into the DOM (the result regions) and, on export, downloadable files.

**Rendered DOM (`#timeline`)** — a table whose header row is:

```
| Time (TZ) | Raw Timestamp | Source | Incident ID | Description | Flags |
```

Each data row is a `<tr>` carrying a `data-source` attribute (`statement` or `cad`). The Flags cell contains zero or more badges: `CONFLICT` (this entry's time disagrees with a same-incident-id entry from the other source) and/or `GAP` (a gap larger than `#gap-threshold` precedes this CAD event). Sample rendered rows for the bundled fixture:

```
| Time (PT)            | Raw Timestamp | Source    | Incident ID | Description                       | Flags    |
| 2026-03-31 22:40 PDT | 22:40         | statement | 2026-0456   | Officers dispatched to 3rd & Pine | CONFLICT |
| 2026-03-31 22:42 PDT | 03/31 22:42   | cad       | 2026-0456   | DISPATCH - disturbance            | CONFLICT |
| 2026-03-31 23:05 PDT | 23:05         | cad       | 2026-0456   | ON SCENE                          | GAP      |
```

`#summary` text for that build:

```
6 events (2 statement, 4 CAD) · 1 conflict · 1 gap (> 15 min)
```

**Exported JSON (`#export-json-btn`)** — the canonical machine record:

```json
{
  "version": 1,
  "timezone": "America/Los_Angeles",
  "gap_threshold_minutes": 15,
  "entries": [
    {
      "normalized_time": "2026-03-31T22:40:00-07:00",
      "raw_timestamp": "22:40",
      "source": "statement",
      "incident_id": "2026-0456",
      "description": "Officers dispatched to 3rd & Pine",
      "flags": ["conflict"]
    }
  ],
  "conflicts": [{ "incident_id": "2026-0456", "statement_time": "22:40", "cad_time": "22:42" }],
  "gaps": [{ "after": "2026-03-31T22:42:00-07:00", "before": "2026-03-31T23:05:00-07:00", "minutes": 23 }]
}
```

**Exported Markdown (`#export-md-btn`)** — the same content as a GitHub-flavored Markdown table mirroring the `#timeline` columns, preceded by the summary line.

## Default behavior

The primary path: the user loads the page, supplies the two inputs, and clicks **Build Timeline** with no other changes. Using the bundled fixture (`examples/sample-statement.txt` pasted into `#statement-input`, `examples/sample-cad.csv` selected in `#cad-file`), clicking `#build-timeline-btn` with the default timezone (`America/Los_Angeles`) and default gap threshold (`15`) renders the merged, ascending-by-time table shown in the Output section into `#timeline`, with each row attributed to `statement` or `cad`, the `CONFLICT` badge on the `2026-0456` statement/CAD pair, the `GAP` badge on the `23:05` CAD event, and the `#summary` line `6 events (2 statement, 4 CAD) · 1 conflict · 1 gap (> 15 min)`. This is the headline use case: scattered statement text + CAD CSV stitched into one source-attributed timeline that surfaces conflicts and gaps.

## Canonical invocations

1. **Headline build (default path).** Paste `examples/sample-statement.txt` into `#statement-input`, select `examples/sample-cad.csv` in `#cad-file`, click `#build-timeline-btn`. → `#timeline` renders 6 ascending rows with per-row `data-source`; `#summary` reads `6 events (2 statement, 4 CAD) · 1 conflict · 1 gap (> 15 min)`.

2. **Source attribution check.** After invocation 1, inspect any `#timeline` row. → Each row shows its Source cell (`statement` or `cad`) and its original Raw Timestamp string exactly as it appeared in the input (e.g. `03/31 22:42` for CAD, `22:40` for the statement).

3. **Conflict flagging.** With a statement line `22:40 #2026-0456 dispatched` and a CAD row `incident_id=2026-0456, timestamp=22:42`, click `#build-timeline-btn`. → Both rows for `2026-0456` carry a `CONFLICT` badge in their Flags cell and `#summary` reports `1 conflict`.

4. **Gap flagging with adjusted threshold.** Set `#gap-threshold` to `5`, click `#build-timeline-btn` on the fixture. → Every consecutive CAD pair more than 5 minutes apart shows a `GAP` badge; `#summary` gap count rises accordingly. Setting it to `60` removes the gap badge.

5. **Malformed CSV rejection.** Select a CSV with no recognized timestamp column in `#cad-file`, click `#build-timeline-btn`. → `#error` shows `CAD CSV is missing a recognized timestamp column (expected one of: timestamp, time, datetime, call_time).`; `#timeline` and `#summary` are empty.

6. **JSON round-trip.** After invocation 1, click `#export-json-btn` to download the record, then select that file in `#import-json`. → `#timeline` re-renders with identical row ordering and identical Source attribution to invocation 1.

## Acceptance criteria

Each criterion below binds to exactly one element of the Interaction Surface; every element appears in at least one criterion.

- [ ] **`#statement-input`** — When statement text containing at least one parseable clock time is pasted in, those lines become timeline events in the build.
- [ ] **`#cad-file`** — When a CSV with a recognized timestamp column is selected, its rows become timeline events in the build.
- [ ] **`#timezone-select`** — The normalized Time column reflects the selected timezone; changing the selection and rebuilding shifts the normalized times accordingly while the merged order stays consistent.
- [ ] **`#gap-threshold`** — A gap larger than this value (minutes) between consecutive CAD events produces a `GAP` badge; a value larger than the largest gap produces none.
- [ ] **`#build-timeline-btn`** — Clicking it with both inputs supplied renders `#timeline` as a single list ordered ascending by normalized time, merging statement and CAD events.
- [ ] **`#timeline`** — Each rendered row displays its source (`statement`/`cad`, also as `data-source`) and the original raw timestamp string, and shows `CONFLICT` / `GAP` badges where applicable.
- [ ] **`#summary`** — After a successful build it shows correct per-source event counts, conflict count, and gap count.
- [ ] **`#error`** — A CSV missing a recognized timestamp column yields a specific visible message in `#error`, and `#timeline`/`#summary` are left empty (no partial timeline).
- [ ] **`#export-json-btn`** — Produces a downloadable JSON record matching the documented schema, including entries, source attributions, raw timestamps, and flags.
- [ ] **`#export-md-btn`** — Produces a downloadable Markdown table mirroring the `#timeline` columns and preceded by the summary line.
- [ ] **`#import-json`** — Selecting a file produced by `#export-json-btn` reproduces the same timeline ordering and source attributions without re-parsing the original inputs.

## Coherence requirements (your design is REJECTED unless all hold)

(1) exactly one tool / one contract
(2) every criterion exercises THIS contract
(3) the default invocation demonstrates the headline
(4) NO second/competing contract or mode hiding

## Problem

A federal mandate is pushing most U.S. police departments to encrypted radio by Oct 2026 (Skagit County, Seattle, Phoenix, and Fairfax County are already transitioning), killing the real-time scanner record that journalists and copwatch groups relied on to follow a police action as it unfolded. The official replacement — post-hoc press statements plus delayed 911 CAD (computer-aided dispatch) releases — arrives as scattered free text and CSV with inconsistent, unaligned timestamps. To reconstruct an incident, reporters currently rebuild timelines by hand in spreadsheets, manually cross-referencing free-text statements against CAD rows with no tooling. This hurts local journalists, accountability/copwatch groups, and residents in the thousands of newsrooms facing this transition in the same window: without the live feed, they lose the ability to independently reconstruct what happened, and the manual stitching is slow, error-prone, and leaves conflicts and coverage gaps undetected.

## Goals / Non-goals

**Goals**

- Merge official statement text and a CAD CSV into one chronological timeline, normalized to a single user-chosen timezone.
- Attribute every timeline entry to its source and preserve each entry's original raw timestamp string.
- Detect and flag timestamp conflicts between a statement event and the CAD row sharing the same incident id.
- Flag coverage gaps larger than a configurable threshold between consecutive CAD events.
- Reject malformed CAD input (no recognized timestamp column) with a clear, specific error and no partial output.
- Export the timeline to JSON and Markdown, and re-import the JSON to reproduce the same timeline.
- Run entirely client-side in the browser with no network calls at runtime.

**Non-goals**

- No backend, server, database, accounts, or any network/API call at runtime.
- No OCR, PDF parsing, audio/scanner transcription, or image input — text paste and CSV upload only.
- No natural-language understanding beyond extracting clock times, optional incident-id tokens, and the remaining line as the description; no entity/geo extraction.
- No multi-incident graph reconciliation, fuzzy incident-id matching, or cross-department schema mapping — conflict detection requires an exact incident-id match.
- No editing, redaction, persistence, or sharing of timelines beyond the file exports.
- No date-only or relative-time inference; events without a parseable clock time are ignored (and counted as skipped in the summary), not guessed.
- No timezone DST-history database beyond the small fixed offset list in `#timezone-select`.

## Hermetic build constraints

- **Shape:** a static, client-side web app built to static assets (HTML/JS/CSS). It loads only its own bundled assets and makes **no network calls at runtime**.
- **Toolchain:** TypeScript + a standard static bundler (e.g. Vite) producing static files; tests with a JS test runner (e.g. Vitest) and e2e with headless Playwright. All dependencies are permissive-licensed (MIT/BSD/Apache-2.0); no paid services, no secrets, no real user data.
- **Offline:** `make check`, `make test`, `make build`, and `make run` all succeed with no network access at test time. CSV parsing, time normalization, and JSON/Markdown serialization use only bundled code.
- **License & docs:** ships an OSI license (MIT) and a README describing the inputs, the interaction, and the output formats.
- **Makefile honors the canonical contract:** `make check` = lint + test; `make test` = the unit/integration/e2e suite; `make build` = compile/bundle the static app; `make run` = build the app, serve it locally, and drive the ONE canonical interaction with **headless Playwright**, printing a PASS/FAIL summary plus the key DOM assertions to stdout.
- **Bundled fixture:** `examples/sample-statement.txt` (a short official statement with at least two timed lines, one carrying incident id `2026-0456`) and `examples/sample-cad.csv` (a CAD release with a `timestamp` column, an `incident_id` column including `2026-0456` at a conflicting time, and a row that opens a > 15-minute gap). These ship as part of the tool.
- **Canonical interaction `make run` drives:** load the page, paste `examples/sample-statement.txt` into `#statement-input`, select `examples/sample-cad.csv` in `#cad-file`, click `#build-timeline-btn`. **WORKS is defined by these DOM assertions printed to stdout:** `#timeline` contains 6 rows in ascending normalized-time order, each row exposes a `data-source` of `statement` or `cad`, at least one row carries a `CONFLICT` badge and at least one a `GAP` badge, and `#summary` reads `6 events (2 statement, 4 CAD) · 1 conflict · 1 gap (> 15 min)`. A run that builds and serves but leaves `#timeline` empty, or drives no interaction, is hollow.

## Test expectations

- **Unit** — CSV parser: recognizes each accepted timestamp/incident/description header alias; rejects a CSV with no recognized timestamp column. Statement parser: extracts clock times in 12h and 24h forms, captures an incident-id token when present, and skips lines with no parseable time. Time normalizer: converts a raw time string to the selected timezone offset and preserves the raw string. Conflict detector: flags a statement/CAD pair with the same incident id and differing times; does not flag matching times or differing incident ids. Gap detector: flags a consecutive-CAD gap above threshold, none at or below it. Serializers: JSON matches the documented schema; Markdown mirrors the `#timeline` columns.
- **Integration** — `#build-timeline-btn` over statement + CSV inputs produces a single ascending-ordered, source-attributed entry list with correct conflict/gap flags and a correct `#summary`; `#timezone-select` changes shift normalized times; `#gap-threshold` changes change the gap count; JSON export → `#import-json` round-trip reproduces identical ordering and source attributions (covers the `#export-json-btn` + `#import-json` pair); `#export-md-btn` emits a table matching the rendered columns.
- **e2e (headless Playwright)** — the canonical headline interaction renders the 6-row timeline with `CONFLICT` and `GAP` badges and the expected `#summary` (the `make run` smoke path); a malformed CSV shows the specific `#error` message with empty `#timeline`/`#summary`; an end-to-end export-then-import round-trip via the real download/upload controls reproduces the timeline.

Every acceptance criterion above is covered by at least one of these named tests.
