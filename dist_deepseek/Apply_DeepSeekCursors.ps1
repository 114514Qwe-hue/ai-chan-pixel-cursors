param(
    [ValidateSet("SDR", "HDR")]
    [string]$Mode = "SDR",
    [ValidateRange(32, 128)]
    [int]$BaseSize = 64
)
$srcDir = Join-Path $PSScriptRoot ("DeepSeekChan_" + $Mode)
$destDir = Join-Path $env:LOCALAPPDATA ("DeepSeekCursors_" + $Mode)
New-Item -ItemType Directory -Force -Path $destDir | Out-Null
Copy-Item -Path (Join-Path $srcDir "*.ani") -Destination $destDir -Force

$reg = 'HKCU:\Control Panel\Cursors'
Set-ItemProperty -Path $reg -Name 'CursorBaseSize' -Type DWord -Value $BaseSize
$map = @{
    Arrow       = 'Normal.ani'
    Help        = 'Help.ani'
    AppStarting = 'Working.ani'
    Wait        = 'Busy.ani'
    Crosshair   = 'Precision.ani'
    IBeam       = 'Text.ani'
    NWPen       = 'Handwriting.ani'
    No          = 'Unavailable.ani'
    SizeNS      = 'Vertical.ani'
    SizeWE      = 'Horizontal.ani'
    SizeNWSE    = 'Diagonal1.ani'
    SizeNESW    = 'Diagonal2.ani'
    SizeAll     = 'Move.ani'
    UpArrow     = 'Alternate.ani'
    Hand        = 'Link.ani'
    Person      = 'Person.ani'
    Pin         = 'Pin.ani'
}
foreach ($k in $map.Keys) {
    Set-ItemProperty -Path $reg -Name $k -Value (Join-Path $destDir $map[$k])
}
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class DeepSeekCursorApply {
    [DllImport("user32.dll", SetLastError = true)]
    public static extern bool SystemParametersInfo(uint uiAction, uint uiParam, IntPtr pvParam, uint fWinIni);
}
"@
[DeepSeekCursorApply]::SystemParametersInfo(0x2029, 0, [IntPtr]$BaseSize, 3) | Out-Null
[DeepSeekCursorApply]::SystemParametersInfo(0x0057, 0, [IntPtr]::Zero, 2) | Out-Null
Write-Host ("已应用 DeepSeek娘 全套 17 件 Q 版动态表情指针 (" + $Mode + " 版, BaseSize=" + $BaseSize + ")！")
