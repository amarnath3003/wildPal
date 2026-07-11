param(
  [switch]$UninstallFirst
)

$ErrorActionPreference = "Stop"

$apk = Join-Path $PSScriptRoot "WildPal-release.apk"
$packageName = "com.wildpal.app"
$log = Join-Path $PSScriptRoot "wildpal-adb-install.log"

function Write-Step($message) {
  $line = "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] $message"
  Write-Host $line
  Add-Content -Path $log -Value $line
}

if (!(Test-Path $apk)) {
  throw "APK not found: $apk"
}

"" | Set-Content -Path $log
Write-Step "APK: $apk"
Write-Step "Package: $packageName"
Write-Step "APK size: $((Get-Item $apk).Length) bytes"
Write-Step "SHA256: $((Get-FileHash $apk -Algorithm SHA256).Hash)"

$adbCommand = Get-Command adb -ErrorAction SilentlyContinue
if ($adbCommand) {
  $adb = $adbCommand.Source
} else {
  $defaultAdb = Join-Path $env:LOCALAPPDATA "Android\Sdk\platform-tools\adb.exe"
  if (Test-Path $defaultAdb) {
    $adb = $defaultAdb
  } else {
    throw "adb was not found in PATH or at $defaultAdb. Install Android platform-tools or open Android Studio once to install the SDK."
  }
}

Write-Step "adb: $adb"
Write-Step "Connected devices:"
(& $adb devices) 2>&1 | Tee-Object -FilePath $log -Append

if ($UninstallFirst) {
  Write-Step "Uninstalling existing $packageName, if present"
  (& $adb uninstall $packageName) 2>&1 | Tee-Object -FilePath $log -Append
}

Write-Step "Installing APK"
(& $adb install -r $apk) 2>&1 | Tee-Object -FilePath $log -Append

if ($LASTEXITCODE -ne 0) {
  Write-Step "Install failed with exit code $LASTEXITCODE"
  exit $LASTEXITCODE
}

Write-Step "Install completed"
