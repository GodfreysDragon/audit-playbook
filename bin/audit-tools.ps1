# PowerShell changes some arguments on their way to a script, so the audit's commands run in the Bash tool only
# (DEFECT_AUDIT.md section 12.1). This file says so, and keeps PowerShell from opening the file beside it. The session
# check takes no arguments, so it is passed on: in a session that has no Bash tool, /audit can still say how to start.
if ($args.Count -eq 1 -and $args[0] -eq 'session') {
  if (-not (Get-Command node -CommandType Application -ErrorAction SilentlyContinue)) {
    Write-Output 'Node.js was not found, and the audit needs it, version 22 or later: https://nodejs.org'
    Write-Output 'Install it, then start Claude Code in a new terminal window and type /audit again.'
    exit 1
  }
  & node (Join-Path $PSScriptRoot '../tools/audit-tools.mjs') session
  exit $LASTEXITCODE
}
Write-Output 'audit-tools: call this command in the Bash tool, not in PowerShell. On Windows that tool comes with Git for Windows. Nothing was run.'
exit 2
