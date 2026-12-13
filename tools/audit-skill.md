---
name: audit
description: Starts a run of the audit plan in _audit/ (a defect, improvements or master audit, or a fixing session from a result file) with the request typed after /audit.
argument-hint: "[request, e.g. R-STANDARD on <folder>]"
disable-model-invocation: true
---

The user typed /audit, followed by this request: "$ARGUMENTS". An empty request asks for an audit without saying
which.

This skill states no rule of its own. Read `_audit/AUDIT_RUNBOOK.md`, open the file its table names for this
request, and follow that file from its top. Where this text seems to differ from the plan files, they win.
