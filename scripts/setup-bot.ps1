$ErrorActionPreference = 'Stop'

$repo = Split-Path -Parent $PSScriptRoot
$node = (Get-Command node -ErrorAction Stop).Source
$taskName = 'UstaGoo Telegram Bot'

$action = New-ScheduledTaskAction `
  -Execute $node `
  -Argument 'bot/index.js' `
  -WorkingDirectory $repo

$atLogOn = New-ScheduledTaskTrigger -AtLogOn -User $env:USERDOMAIN\$env:USERNAME
$atStartup = New-ScheduledTaskTrigger -AtStartup

$settings = New-ScheduledTaskSettingsSet `
  -AllowStartIfOnBatteries `
  -DontStopIfGoingOnBatteries `
  -StartWhenAvailable `
  -RestartCount 999 `
  -RestartInterval (New-TimeSpan -Minutes 1)

$principal = New-ScheduledTaskPrincipal `
  -UserId $env:USERDOMAIN\$env:USERNAME `
  -LogonType Interactive `
  -RunLevel Limited

Register-ScheduledTask `
  -TaskName $taskName `
  -Action $action `
  -Trigger @($atLogOn, $atStartup) `
  -Settings $settings `
  -Principal $principal `
  -Description 'Runs the UstaGoo Telegram bot independently of VS Code.' `
  -Force | Out-Null

Start-ScheduledTask -TaskName $taskName
Write-Output "Bot Windows taskga ulandi: $taskName"
