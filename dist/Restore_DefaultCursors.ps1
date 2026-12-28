$reg = 'HKCU:\Control Panel\Cursors'
Set-ItemProperty -Path $reg -Name 'CursorBaseSize' -Type DWord -Value 32
$sys = "$env:SystemRoot\Cursors"
$defaults = @{
    Arrow       = "$sys\aero_arrow.cur"
    Help        = "$sys\aero_helpsel.cur"
    AppStarting = "$sys\aero_working.ani"
    Wait        = "$sys\aero_busy.ani"
    Crosshair   = ""
    IBeam       = ""
    NWPen       = "$sys\aero_pen.cur"
    No          = "$sys\aero_unavail.cur"
    SizeNS      = "$sys\aero_ns.cur"
    SizeWE      = "$sys\aero_ew.cur"
    SizeNWSE    = "$sys\aero_nwse.cur"
    SizeNESW    = "$sys\aero_nesw.cur"
    SizeAll     = "$sys\aero_move.cur"
    UpArrow     = "$sys\aero_up.cur"
    Hand        = "$sys\aero_link.cur"
    Person      = "$sys\aero_person.cur"
    Pin         = "$sys\aero_pin.cur"
}
foreach ($k in $defaults.Keys) {
    Set-ItemProperty -Path $reg -Name $k -Value $defaults[$k]
}
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class CursorRestoreHelper {
    [DllImport("user32.dll", SetLastError = true)]
    public static extern bool SystemParametersInfo(uint uiAction, uint uiParam, IntPtr pvParam, uint fWinIni);
}
"@
[CursorRestoreHelper]::SystemParametersInfo(0x2029, 0, [IntPtr]32, 3) | Out-Null
[CursorRestoreHelper]::SystemParametersInfo(0x0057, 0, [IntPtr]::Zero, 2) | Out-Null
Write-Host "已恢复 Windows 默认鼠标指针！"
