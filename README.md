# police-statement-timeline

A static, in-browser tool that merges official police statements and 911 CAD (Computer-Aided Dispatch) records into a single chronological, source-attributed timeline that flags timestamp conflicts and coverage gaps.

## Purpose

As police departments transition to encrypted radio systems, the real-time scanner record that journalists and accountability groups relied on is disappearing. The replacement — post-hoc press statements and delayed CAD releases — arrives as scattered free text and CSV files with inconsistent, unaligned timestamps.

This tool reconstructs a complete incident timeline by merging statement text and CAD records into one chronological view, with:
- **Source attribution**: every entry shows whether it came from a statement or CAD
- **Conflict detection**: flags when a statement and CAD entry for the same incident have different timestamps
- **Gap detection**: highlights periods of more than a configured threshold between CAD events
- **Timezone normalization**: converts all times to a single timezone for accurate sequencing

## Inputs

### Police Statements
The **Statement Input** (`#statement-input`) is a text area where you paste official police statements as free text. The tool extracts any line containing a parseable clock time (12h or 24h format) as a timeline event. Optionally, you can include an incident ID token in a line (e.g. `#2026-0456`, `CAD 2026-0456`, or `incident 2026-0456`) to link that statement event to a CAD record.

### CAD CSV
The **CAD File** (`#cad-file`) accepts a standard 911 CAD CSV. The file must have a recognized timestamp column; accepted header names (case-insensitive) are:
- `timestamp`, `time`, `datetime`, `call_time`

Optional recognized columns:
- Incident ID: `incident_id`, `incident`, `cad_id`, `call_id`
- Description: `description`, `nature`, `event`, `disposition`

The CSV is parsed entirely in your browser using the File API — no data leaves your computer.

## Configuration

### Timezone Selection
The **Timezone Select** (`#timezone-select`) normalizes all parsed times to a single timezone before merging. Choose from IANA-style offsets:
- `UTC`
- `America/Los_Angeles` (default)
- `America/New_York`
- `America/Chicago`
- `America/Phoenix`

### Gap Threshold
The **Gap Threshold** (`#gap-threshold`) is a number in minutes (default: 15). Any gap between two consecutive CAD events larger than this value is flagged in the timeline.

## Actions

### Build Timeline
Click **Build Timeline** (`#build-timeline-btn`) to parse both inputs, normalize all timestamps to the selected timezone, merge all events into a single ascending-by-time list, detect conflicts and gaps, and render the result.

### Export JSON
Click **Export JSON** (`#export-json-btn`) to download the timeline as a `.json` file containing all entries, source attributions, raw timestamp strings, flags, and settings. This button is enabled only after a timeline has been successfully built. The JSON is the canonical machine-readable format.

### Export Markdown
Click **Export Markdown** (`#export-md-btn`) to download the timeline as a `.md` file with the events in a human-readable table format, preceded by a summary line. This button is enabled only after a timeline has been successfully built.

### Import JSON
Use **Import JSON** (`#import-json`) to select a `.json` file previously created by the Export JSON action. Importing rebuilds the timeline view from that file, reproducing the exact same ordering and source attributions without re-parsing the original statement and CSV inputs.

## Result Regions

### Timeline Table
The **Timeline** (`#timeline`) is a table showing the merged, chronological event list. Each row represents one event with columns:
- **Time (TZ)**: the event's normalized time in the selected timezone
- **Raw Timestamp**: the original timestamp string exactly as it appeared in the input
- **Source**: `statement` or `cad`
- **Incident ID**: the incident identifier if present
- **Description**: the event description
- **Flags**: zero or more badges:
  - `CONFLICT`: this entry's time conflicts with the same-incident-id entry from the other source
  - `GAP`: a gap larger than the threshold precedes this CAD event

The table is empty until a timeline is successfully built.

### Summary
The **Summary** (`#summary`) shows a one-line text summary of the built timeline:
- Total event count, broken down by source (statement and CAD)
- Number of timestamp conflicts
- Number of gaps flagged as exceeding the threshold

Example: `6 events (2 statement, 4 CAD) · 1 conflict · 1 gap (> 15 min)`

### Error Display
The **Error** (`#error`) is an alert region that displays a specific, visible error message if input is rejected (e.g., a CSV missing a recognized timestamp column). When an error is shown, the Timeline and Summary are cleared — no partial results are rendered.

## Output Formats

### JSON Format
The JSON export is the canonical machine record of the timeline:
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
  "conflicts": [
    {
      "incident_id": "2026-0456",
      "statement_time": "22:40",
      "cad_time": "22:42"
    }
  ],
  "gaps": [
    {
      "after": "2026-03-31T22:42:00-07:00",
      "before": "2026-03-31T23:05:00-07:00",
      "minutes": 23
    }
  ]
}
```

### Markdown Format
The Markdown export is a GitHub-flavored Markdown table mirroring the Timeline columns, preceded by the summary line. This is suitable for sharing, pasting into documents, or further editing in a text editor.

## Running the Tool

### Prerequisites
Node.js and npm are required to build and run the tool.

### Build for Production
```bash
make build
```
This installs dependencies and compiles the tool to static assets in the `dist/` directory. You can then serve the static files with any web server.

### Run Tests
```bash
make check
```
This runs type checking and the full test suite (unit, integration, and end-to-end).

```bash
make test
```
This runs just the unit and integration test suite.

### Run the Canonical Interaction
```bash
make run
```
This builds the tool, installs the headless browser, and runs a smoke test that:
1. Loads the page
2. Pastes the bundled sample statement into the Statement Input
3. Selects the bundled sample CAD CSV
4. Clicks Build Timeline with default settings
5. Verifies the timeline renders with the expected rows, sources, flags, and summary

The output prints a PASS/FAIL summary and DOM assertions to stdout.

### Develop Locally
```bash
npm install
npm run dev
```
This starts a development server with hot-module reloading. The tool runs entirely in your browser with no network calls at runtime.

## Example Workflow

1. **Load the tool** in your browser
2. **Paste a police statement** into the Statement Input (e.g., a press release with timed events)
3. **Upload a CAD CSV** from a public records request
4. **Adjust the timezone** if needed (defaults to Pacific Time)
5. **Adjust the gap threshold** if you want to detect smaller gaps (defaults to 15 minutes)
6. **Click Build Timeline** to merge and visualize
7. **Review the timeline table** for conflicts and gaps
8. **Export to JSON or Markdown** for sharing or further analysis
9. **Import JSON** later to restore your work without re-parsing the original inputs

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
