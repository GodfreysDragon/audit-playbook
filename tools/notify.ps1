# Shows a Windows notification when a Claude Code session started in the root is waiting for the user:
# at a permission prompt, at a question dialog, or when it has stopped and waits for the next message.
# The Notification hook in notify-hook.json, beside this file, runs it (DEFECT_AUDIT.md section 12.1).
# It reads the hook's JSON from standard input, shows the notification and writes nothing to disk.
# It needs Windows PowerShell 5.1 (powershell.exe).
$text = @($input) -join "`n"
if (-not $text) { $text = [Console]::In.ReadToEnd() }
$o = $null
try { $o = $text | ConvertFrom-Json } catch { }
if ($o -and $o.notification_type -eq 'auth_success') { exit 0 }
$what = 'is waiting for you'
if ($o -and $o.notification_type -eq 'permission_prompt') { $what = 'is asking a question or for a permission' }
elseif ($o -and $o.notification_type -eq 'idle_prompt') { $what = 'has stopped and is waiting for your next message' }
$where = ''
if ($o -and $o.cwd) { $where = ' (' + (Split-Path -Leaf $o.cwd) + ')' }
$title = 'Claude Code session waiting'
$body = 'A session' + $where + ' ' + $what + '.'
try {
  [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
  $xml = [Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent([Windows.UI.Notifications.ToastTemplateType]::ToastText02)
  $nodes = $xml.GetElementsByTagName('text')
  $nodes.Item(0).AppendChild($xml.CreateTextNode($title)) | Out-Null
  $nodes.Item(1).AppendChild($xml.CreateTextNode($body)) | Out-Null
  $app = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe'
  $toast = [Windows.UI.Notifications.ToastNotification]::new($xml)
  [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($app).Show($toast)
  'notification shown: ' + $body
} catch {
  [Console]::Beep(880, 300)
  'notification failed, so a beep was played: ' + $_.Exception.Message
}
exit 0
