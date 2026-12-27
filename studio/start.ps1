# Starts Faceless Studio if it isn't running, then opens its window. The Start menu shortcut from install.ps1 runs this.
$U = 'http://127.0.0.1:4977'
function Up { try { Invoke-WebRequest $U -UseBasicParsing -TimeoutSec 2 | Out-Null; $true } catch { $false } }
if (-not (Up)) {
  try { Start-Process node 'server.mjs' -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -RedirectStandardError "$PSScriptRoot\studio.log" } catch {}
  for ($i = 0; $i -lt 40 -and -not (Up); $i++) { Start-Sleep -Milliseconds 250 }
}
if (Up) { Start-Process msedge "--app=$U" }
else { Add-Type -AssemblyName System.Windows.Forms; [void][System.Windows.Forms.MessageBox]::Show('Check that Node.js is installed, then see studio.log in the studio folder.', 'Faceless Studio could not start') }
