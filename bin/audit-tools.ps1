# PowerShell changes some arguments on their way to a script, so the audit's commands run in the Bash tool only
# (DEFECT_AUDIT.md section 12.1). This file says so, and keeps PowerShell from opening the file beside it. Two commands
# take no arguments and are passed on: the session check, so that /audit can say how to start in a session that has no
# Bash tool, and get-node.
if ($args.Count -eq 1 -and $args[0] -in 'session', 'get-node') {
  $node = Get-Command node -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($args[0] -eq 'session' -and $node -and [int]("$(& $node --version)" -replace '^v(\d+).*$', '$1') -ge 22) {
    & $node (Join-Path $PSScriptRoot '../tools/audit-tools.mjs') session
    exit $LASTEXITCODE
  }
  # Without it, setup/node.sh asks or downloads, in the Bash that comes with Git: in bin, one or two folders above git.exe.
  $git = Get-Command git -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
  $bash = if ($git) { '..\bin\bash.exe', '..\..\bin\bash.exe' | ForEach-Object { Join-Path (Split-Path $git.Source) $_ } | Where-Object { Test-Path $_ } | Select-Object -First 1 }
  if ($bash) {
    & $bash (Join-Path $PSScriptRoot 'audit-tools') $args[0]
    exit $LASTEXITCODE
  }
  Write-Output 'The audit needs Git for Windows and Node.js 22 or later, and this computer lacks both.'
  Write-Output 'Install Git first: https://git-scm.com/downloads/win. Then start Claude Code in a new terminal window and type'
  Write-Output '/audit again: it can download Node.js itself, for the audit alone.'
  exit 1
}
Write-Output 'audit-tools: call this command in the Bash tool, not in PowerShell. On Windows that tool comes with Git for Windows. Nothing was run.'
exit 2
