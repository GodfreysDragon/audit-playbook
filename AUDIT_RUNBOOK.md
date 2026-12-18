# Audit runbook

Version: 2026-12-18.1

An index to `MASTER_AUDIT.md`, `DEFECT_AUDIT.md` and `IMPROVEMENTS_AUDIT.md`. It says which of the three files a
request starts from, and it states no rule of its own: the file's instructions and reading map say what to read and
do, and where this file seems to differ from them, they win. A session that isn't sure which file fits a request
starts here, and so does one the user starts with `/audit` and the request, since that skill hands it to this file
(`DEFECT_AUDIT.md` 12.1); one already in the right file needs nothing from this one. **Nothing here runs unless the
user asks for it.** The audit's own files live in `_audit/` under the root. Where the audit is installed as a
plugin, this file, the three it points to and `tools/` live in the plugin's folder instead, and `_audit/` holds only
the records. Each project's audit files and records live in that project's git-excluded `<docs>/audit/` folder (see
the Terms and Two installs notes at the top of `DEFECT_AUDIT.md`, and `DEFECT_AUDIT.md` 9.1).

## Which file a request starts from
Open the file the table names and start at its top. Its instructions say whether the request is complete, what to
ask and what to offer; its reading map says what to read for the run.

| The request | Start from |
|---|---|
| Names an R- run, an execution mode, or a check, track or goal of the defect audit, or asks for a profile, a health check, a full audit, a self-check or a trend report | `DEFECT_AUDIT.md` |
| Names an I- run or a track of the improvements audit, or asks for improvements | `IMPROVEMENTS_AUDIT.md` |
| Names an M- run, asks for both audits, or asks for an audit without saying which (naming only UX, a track in both audits, counts as that) | `MASTER_AUDIT.md` |
| Asks to fix findings or implement proposals from a result file | The file's own "For the session using this file" steps, then the "Fixing from a result file" row of the reading map in `DEFECT_AUDIT.md` or, for proposals, the "Implementing proposals" row of the one in `IMPROVEMENTS_AUDIT.md` |
| Asks to work pairs from a master backlog | The "Working pairs from a backlog" row of the reading map in `MASTER_AUDIT.md` |
| Asks to edit a plan file | `DEFECT_AUDIT.md` 12.9, which has all four files read in full |
| Asks how the audit works, what it can do or what to ask for, or is `help` | No run: answer from `_audit/README.md` ("Starting a run", "What to ask for", "The runs", "Fixing from a report" and "Safety rules, in short"), in plain words and briefly, with two or three requests that fit the user's projects; then ask whether to start one |
