# Adds Faceless Studio to the Windows Start menu. Run again if the folder moves.
$s = (New-Object -ComObject WScript.Shell).CreateShortcut("$([Environment]::GetFolderPath('Programs'))\Faceless Studio.lnk")
$s.TargetPath = "$PSHOME\powershell.exe"
$s.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$PSScriptRoot\start.ps1`""
$s.WorkingDirectory = $PSScriptRoot; $s.IconLocation = "$PSScriptRoot\web\icon.ico"; $s.WindowStyle = 7
$s.Save(); "Installed: $($s.FullName)"
