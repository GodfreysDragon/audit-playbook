---
name: audit
description: Starts a run of the audit playbook (a defect, improvements or master audit, or a fixing session from a result file) with the request typed after /audit. In a session the playbook's launcher did not start, it only says how to start one.
argument-hint: "[request, e.g. R-STANDARD on <folder>]"
disable-model-invocation: true
allowed-tools: Bash(audit-tools session), PowerShell(audit-tools session)
---

The session check, filled in as this skill loaded:

!`audit-tools session`

If the text above begins with `NO NODE.JS`, no audit can start yet, so nothing below applies: open no file and don't
work on the request. Say in a sentence or two what that text says, and ask the user whether to download Node.js for
the audit, with the question tool if you have it. Only after a yes, run `audit-tools get-node` in the Bash tool, or in
the PowerShell tool where there is no Bash tool, with the longest time limit it takes. Show the user what it prints,
which ends with the command that starts an audit. After a no, give them the link. Either way, stop there.

If it begins with anything else but `SESSION OK`, the audit's tool limits are not in place: show the user that text and
stop. Nothing below applies.

The user typed /audit, followed by this request: "$ARGUMENTS". An empty request asks for an audit without saying
which.

This is a plugin install (DEFECT_AUDIT.md, Two installs). The plan files and `tools/` are in the plan folder,
`${CLAUDE_PLUGIN_ROOT}`. The working folder is the root, and its `_audit/` folder holds the records. The audit
script is called in the Bash tool as `audit-tools <command>`, never through `node`; `audit-tools help` lists the
commands.
Until the plan says otherwise, look at files with Read, Glob and Grep, and run no shell command but `audit-tools`,
one per call with nothing joined to it: any other command makes Claude Code ask the user.

This skill states no rule of its own. Read `${CLAUDE_PLUGIN_ROOT}/AUDIT_RUNBOOK.md`, open the file its table names for
this request, and follow that file from its top. Where this text seems to differ from the plan files, they win.
