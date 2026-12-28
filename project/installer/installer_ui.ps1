#requires -Version 5.1
param(
    [ValidateSet("UI", "InstallMod", "OfflineInstallAndMod", "DisableMod")]
    [string]$Action = "UI",
    [string]$CursorDir = "",
    [string]$StatusFile = ""
)

$ErrorActionPreference = "Stop"

# --- Resolve Paths ---
$AssetsDir   = $PSScriptRoot
$AniSrcDir   = Join-Path $AssetsDir "cursors"
$WhDir       = Join-Path $AssetsDir "windhawk"
$WhSrcCpp    = Join-Path $WhDir "gemini-extra-cursors.wh.cpp"
$PrebuiltDir = Join-Path $WhDir "prebuilt"
$OfflineExe  = Join-Path $AssetsDir "windhawk_setup_offline.exe"
$DefaultDest = Join-Path $env:LOCALAPPDATA "GeminiCursors"
if ([string]::IsNullOrWhiteSpace($CursorDir)) {
    $CursorDir = $DefaultDest
}

$Base17Map = [ordered]@{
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

$Extra15Names = @(
    'PanCenter', 'PanUp', 'PanDown', 'PanLeft', 'PanRight',
    'Grab', 'Grabbing', 'ZoomIn', 'ZoomOut',
    'Cell', 'VerticalText', 'Alias', 'Copy', 'ColResize', 'RowResize'
)

# --- Win32 Helper (Cursor apply + SoftCursor HDR fix + DPI Awareness) ---
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class GeminiWin32 {
    [DllImport("user32.dll", SetLastError = true)]
    public static extern bool SystemParametersInfo(uint uiAction, uint uiParam, IntPtr pvParam, uint fWinIni);

    [DllImport("user32.dll", SetLastError = true)]
    public static extern bool SystemParametersInfo(uint uiAction, uint uiParam, ref int pvParam, uint fWinIni);

    [DllImport("user32.dll")]
    public static extern bool SetProcessDPIAware();
}
"@

function Set-SoftwareCursor([bool]$Enable) {
    # SPI_SETMOUSETRAILS = 0x005D, SPIF_UPDATEINIFILE = 0x01
    # -1 enables software cursor without visible trails (SoftCursor method by ToastyX)
    $val = if ($Enable) { [uint32]::Parse("4294967295") } else { [uint32]0 }
    [GeminiWin32]::SystemParametersInfo(0x005D, $val, [IntPtr]::Zero, 1) | Out-Null
}

function Get-SoftwareCursorEnabled {
    # SPI_GETMOUSETRAILS = 0x005E
    $v = 0
    [GeminiWin32]::SystemParametersInfo(0x005E, 0, [ref]$v, 0) | Out-Null
    return ($v -lt 0)
}

function Get-WindhawkInfo {
    $installDir = $null
    $candidates = @()

    # Check uninstall registry keys
    $uninstPaths = @(
        "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*",
        "HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*"
    )
    foreach ($up in $uninstPaths) {
        $hit = Get-ItemProperty $up -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -like "*Windhawk*" } | Select-Object -First 1
        if ($hit -and $hit.InstallLocation) {
            $candidates += $hit.InstallLocation.TrimEnd('\')
        }
    }
    $candidates += "C:\Program Files\Windhawk"
    $candidates += "C:\Program Files (x86)\Windhawk"

    foreach ($dir in ($candidates | Select-Object -Unique)) {
        if ($dir -and (Test-Path (Join-Path $dir "windhawk.exe"))) {
            $installDir = $dir
            break
        }
    }

    $dataDir = "C:\ProgramData\Windhawk"
    $installed = ($null -ne $installDir) -or (Test-Path "HKLM:\SOFTWARE\Windhawk\Engine")
    $clangPath = if ($installDir) { Join-Path $installDir "Compiler\bin\clang++.exe" } else { "C:\Program Files\Windhawk\Compiler\bin\clang++.exe" }
    $hasCompiler = Test-Path $clangPath

    $engineDir = $null
    if ($installDir) {
        $engRoot = Join-Path $installDir "Engine"
        if (Test-Path $engRoot) {
            $vers = Get-ChildItem $engRoot -Directory -ErrorAction SilentlyContinue | Sort-Object Name
            if ($vers) { $engineDir = $vers[-1].FullName }
        }
    }

    $modEnabled = $false
    $modReg = "HKLM:\SOFTWARE\Windhawk\Engine\Mods\local@gemini-extra-cursors"
    if (Test-Path $modReg) {
        $dis = (Get-ItemProperty $modReg -Name "Disabled" -ErrorAction SilentlyContinue).Disabled
        if ($dis -eq 0) { $modEnabled = $true }
    }

    return [PSCustomObject]@{
        Installed    = $installed
        InstallDir   = $installDir
        DataDir      = $dataDir
        ClangPath    = $clangPath
        HasCompiler  = $hasCompiler
        EngineDir    = $engineDir
        ModEnabled   = $modEnabled
    }
}

function Parse-ModHeader([string]$CppPath) {
    $lines = Get-Content $CppPath -TotalCount 80 -Encoding UTF8
    $id = "gemini-extra-cursors"
    $ver = "1.1.0"
    foreach ($line in $lines) {
        if ($line -match '^//\s*@id\s+(\S+)')      { $id  = $Matches[1] }
        if ($line -match '^//\s*@version\s+(\S+)') { $ver = $Matches[1] }
    }
    if (-not $id.StartsWith("local@")) { $id = "local@$id" }
    return @{ Id = $id; Version = $ver }
}

function Apply-Base17Cursors([int]$BaseSize, [bool]$EnableHdrSoftCursor) {
    New-Item -ItemType Directory -Force -Path $CursorDir | Out-Null
    Copy-Item -Path (Join-Path $AniSrcDir "*.ani") -Destination $CursorDir -Force

    $reg = 'HKCU:\Control Panel\Cursors'
    Set-ItemProperty -Path $reg -Name 'CursorBaseSize' -Type DWord -Value $BaseSize
    foreach ($k in $Base17Map.Keys) {
        Set-ItemProperty -Path $reg -Name $k -Value (Join-Path $CursorDir $Base17Map[$k])
    }

    # Apply cursor size & reload system cursors
    [GeminiWin32]::SystemParametersInfo(0x2029, 0, [IntPtr]$BaseSize, 3) | Out-Null
    [GeminiWin32]::SystemParametersInfo(0x0057, 0, [IntPtr]::Zero, 2) | Out-Null

    # Apply or clear HDR software cursor fix
    Set-SoftwareCursor -Enable $EnableHdrSoftCursor
}

function Restore-SystemDefaultCursors {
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
    [GeminiWin32]::SystemParametersInfo(0x2029, 0, [IntPtr]32, 3) | Out-Null
    [GeminiWin32]::SystemParametersInfo(0x0057, 0, [IntPtr]::Zero, 2) | Out-Null
    Set-SoftwareCursor -Enable $false
}

function Deploy-WindhawkMod([string]$TargetCursorDir) {
    $wh = Get-WindhawkInfo
    if (-not $wh.Installed) {
        throw "未检测到 Windhawk 安装目录，请先安装 Windhawk。"
    }

    $meta = Parse-ModHeader $WhSrcCpp
    $modId  = $meta.Id
    $modVer = $meta.Version
    $seq    = [int]((Get-Date -UFormat %s) -replace '\..*','') % 1000000
    $dllName = "${modId}_${modVer}_${seq}.dll"

    $modsSrcDir = Join-Path $wh.DataDir "ModsSource"
    New-Item -ItemType Directory -Force -Path $modsSrcDir | Out-Null
    $dstCpp = Join-Path $modsSrcDir "$modId.wh.cpp"
    Copy-Item -Path $WhSrcCpp -Destination $dstCpp -Force

    $compiledOk = $false
    if ($wh.HasCompiler -and $wh.EngineDir) {
        $compilerDir = Join-Path $wh.InstallDir "Compiler"
        $targets = @(
            @{ Arch = "64"; Triple = "x86_64-w64-mingw32" },
            @{ Arch = "32"; Triple = "i686-w64-mingw32" }
        )
        $allBuilt = $true
        foreach ($t in $targets) {
            $whLib  = Join-Path $wh.EngineDir "$($t.Arch)\windhawk.lib"
            $outDir = Join-Path $wh.DataDir "Engine\Mods\$($t.Arch)"
            New-Item -ItemType Directory -Force -Path $outDir | Out-Null
            $outDll = Join-Path $outDir $dllName

            if (-not (Test-Path $whLib)) {
                $allBuilt = $false
                break
            }

            $argsList = @(
                "-std=c++23", "-O2", "-shared",
                "-DUNICODE", "-D_UNICODE",
                "-DWINVER=0x0A00", "-D_WIN32_WINNT=0x0A00", "-D_WIN32_IE=0x0A00", "-DNTDDI_VERSION=0x0A000008",
                "-D__USE_MINGW_ANSI_STDIO=0",
                "-DWH_MOD",
                "-DWH_MOD_ID=L`"$modId`"",
                "-DWH_MOD_VERSION=L`"$modVer`"",
                $whLib,
                "-x", "c++", $dstCpp,
                "-include", "windhawk_api.h",
                "-target", $t.Triple,
                "-Wl,--export-all-symbols",
                "-o", $outDll,
                "-lgdi32", "-luser32", "-ladvapi32"
            )
            $p = Start-Process -FilePath $wh.ClangPath -ArgumentList $argsList -WorkingDirectory $compilerDir -NoNewWindow -Wait -PassThru
            if ($p.ExitCode -ne 0 -or -not (Test-Path $outDll)) {
                $allBuilt = $false
                break
            }
        }
        $compiledOk = $allBuilt
    }

    if (-not $compiledOk) {
        # Fallback to bundled prebuilt 64/32 DLLs
        foreach ($arch in @("64", "32")) {
            $preDll = Get-ChildItem (Join-Path $PrebuiltDir $arch) -Filter "*.dll" -ErrorAction SilentlyContinue | Select-Object -First 1
            if (-not $preDll) {
                throw "本机 Windhawk 未安装本地编译器，且安装包内缺少 $arch 位预编译插件。"
            }
            $outDir = Join-Path $wh.DataDir "Engine\Mods\$arch"
            New-Item -ItemType Directory -Force -Path $outDir | Out-Null
            Copy-Item -Path $preDll.FullName -Destination (Join-Path $outDir $dllName) -Force
        }
    }

    # Write Windhawk Engine Mod Registry (triggers smooth hot-reload)
    $regBase = "HKLM:\SOFTWARE\Windhawk\Engine\Mods\$modId"
    New-Item -Path $regBase -Force | Out-Null
    Set-ItemProperty -Path $regBase -Name "LibraryFileName"    -Type String -Value $dllName
    Set-ItemProperty -Path $regBase -Name "Disabled"           -Type DWord  -Value 0
    Set-ItemProperty -Path $regBase -Name "Include"            -Type String -Value "*"
    Set-ItemProperty -Path $regBase -Name "Exclude"            -Type String -Value ""
    Set-ItemProperty -Path $regBase -Name "Architecture"       -Type String -Value ""
    Set-ItemProperty -Path $regBase -Name "Version"            -Type String -Value $modVer
    $nowUnix = [int][double]::Parse((Get-Date -UFormat %s))
    Set-ItemProperty -Path $regBase -Name "SettingsChangeTime" -Type DWord  -Value $nowUnix

    $regSet = "$regBase\Settings"
    New-Item -Path $regSet -Force | Out-Null
    Set-ItemProperty -Path $regSet -Name "CursorSizeOverride" -Type DWord -Value 0
    foreach ($name in $Extra15Names) {
        Set-ItemProperty -Path $regSet -Name "$name.curFile"      -Type String -Value (Join-Path $TargetCursorDir "$name.ani")
        Set-ItemProperty -Path $regSet -Name "$name.keepOriginal" -Type DWord  -Value 0
    }

    # Ensure Windhawk service is running
    $svc = Get-Service -Name "Windhawk" -ErrorAction SilentlyContinue
    if ($svc -and $svc.Status -ne "Running") {
        try { Start-Service -Name "Windhawk" -ErrorAction SilentlyContinue } catch {}
    }

    # Best-effort cleanup of stale old DLLs
    Start-Sleep -Seconds 2
    foreach ($arch in @("64", "32")) {
        $outDir = Join-Path $wh.DataDir "Engine\Mods\$arch"
        Get-ChildItem $outDir -Filter "${modId}_*.dll" -ErrorAction SilentlyContinue | Where-Object { $_.Name -ne $dllName } | ForEach-Object {
            try { Remove-Item $_.FullName -Force -ErrorAction SilentlyContinue } catch {}
        }
    }
}

function Disable-WindhawkMod {
    $regBase = "HKLM:\SOFTWARE\Windhawk\Engine\Mods\local@gemini-extra-cursors"
    if (Test-Path $regBase) {
        Set-ItemProperty -Path $regBase -Name "Disabled" -Type DWord -Value 1
        $nowUnix = [int][double]::Parse((Get-Date -UFormat %s))
        Set-ItemProperty -Path $regBase -Name "SettingsChangeTime" -Type DWord -Value $nowUnix
    }
}

# --- Elevated Background Actions ---
if ($Action -ne "UI") {
    try {
        if ($Action -eq "OfflineInstallAndMod") {
            if (-not (Test-Path $OfflineExe)) {
                throw "未找到内置离线安装包：$OfflineExe"
            }
            $p = Start-Process -FilePath $OfflineExe -ArgumentList "/S" -Wait -PassThru
            if ($p.ExitCode -ne 0) {
                throw "Windhawk 离线安装返回错误码：$($p.ExitCode)"
            }
            # Wait up to 20s for Windhawk files & service to initialize
            for ($i = 0; $i -lt 20; $i++) {
                $info = Get-WindhawkInfo
                if ($info.Installed) { break }
                Start-Sleep -Seconds 1
            }
            Deploy-WindhawkMod -TargetCursorDir $CursorDir
        }
        elseif ($Action -eq "InstallMod") {
            Deploy-WindhawkMod -TargetCursorDir $CursorDir
        }
        elseif ($Action -eq "DisableMod") {
            Disable-WindhawkMod
        }

        if ($StatusFile) {
            Set-Content -Path $StatusFile -Value "OK" -Encoding UTF8
        }
        exit 0
    }
    catch {
        if ($StatusFile) {
            Set-Content -Path $StatusFile -Value ("ERR:" + $_.Exception.Message) -Encoding UTF8
        }
        exit 1
    }
}

# --- Helper to run elevated sub-action ---
function Invoke-ElevatedAction([string]$SubAction) {
    $tmpStatus = Join-Path $env:TEMP ("gemini_cursor_status_" + [Guid]::NewGuid().ToString("N") + ".txt")
    $argStr = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$PSCommandPath`" -Action $SubAction -CursorDir `"$CursorDir`" -StatusFile `"$tmpStatus`""
    try {
        $proc = Start-Process -FilePath "powershell.exe" -ArgumentList $argStr -Verb RunAs -Wait -PassThru
    }
    catch {
        return @{ Ok = $false; Msg = "已取消管理员权限授权。" }
    }
    $resText = if (Test-Path $tmpStatus) { (Get-Content $tmpStatus -Raw -Encoding UTF8).Trim() } else { "" }
    Remove-Item $tmpStatus -Force -ErrorAction SilentlyContinue
    if ($proc.ExitCode -eq 0 -and $resText -eq "OK") {
        return @{ Ok = $true; Msg = "" }
    }
    if ($resText.StartsWith("ERR:")) {
        return @{ Ok = $false; Msg = $resText.Substring(4) }
    }
    return @{ Ok = $false; Msg = "执行扩展包操作失败（退出码 $($proc.ExitCode)）。" }
}

# --- Build Clean Single-Page WinForms GUI (DPI-Aware Responsive Scaling) ---
[GeminiWin32]::SetProcessDPIAware() | Out-Null
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()

$dpiTmp = [System.Drawing.Graphics]::FromHwnd([IntPtr]::Zero)
$script:DpiScale = [Math]::Max(1.0, $dpiTmp.DpiX / 96.0)
$dpiTmp.Dispose()

function S([double]$v) {
    return [int][Math]::Round($v * $script:DpiScale)
}
function Pt([double]$x, [double]$y) {
    return New-Object System.Drawing.Point((S $x), (S $y))
}
function Sz([double]$w, [double]$h) {
    return New-Object System.Drawing.Size((S $w), (S $h))
}

$fontTitle  = New-Object System.Drawing.Font("Microsoft YaHei UI", 13, [System.Drawing.FontStyle]::Bold)
$fontSub    = New-Object System.Drawing.Font("Microsoft YaHei UI", 9)
$fontBold   = New-Object System.Drawing.Font("Microsoft YaHei UI", 9.5, [System.Drawing.FontStyle]::Bold)
$fontNormal = New-Object System.Drawing.Font("Microsoft YaHei UI", 9.5)
$fontSmall  = New-Object System.Drawing.Font("Microsoft YaHei UI", 8.5)

$form = New-Object System.Windows.Forms.Form
$form.Text = "Gemini娘 32件动态像素鼠标指针 · 一键安装"
$form.ClientSize = Sz 550 444
$form.StartPosition = "CenterScreen"
$form.FormBorderStyle = "FixedDialog"
$form.MaximizeBox = $false
$form.BackColor = [System.Drawing.Color]::FromArgb(247, 248, 253)

# Header Banner
$hdrPanel = New-Object System.Windows.Forms.Panel
$hdrPanel.Location = Pt 0 0
$hdrPanel.Size = Sz 550 74
$hdrPanel.BackColor = [System.Drawing.Color]::FromArgb(46, 49, 88)
$form.Controls.Add($hdrPanel)

$lblTitle = New-Object System.Windows.Forms.Label
$lblTitle.Text = "Gemini娘 · 32种猫猫形态动态像素指针"
$lblTitle.Font = $fontTitle
$lblTitle.ForeColor = [System.Drawing.Color]::White
$lblTitle.Location = Pt 22 14
$lblTitle.AutoSize = $true
$hdrPanel.Controls.Add($lblTitle)

$lblSub = New-Object System.Windows.Forms.Label
$lblSub.Text = "免费开源 · 17 件系统标准 + 15 件浏览器/软件扩展包"
$lblSub.Font = $fontSub
$lblSub.ForeColor = [System.Drawing.Color]::FromArgb(204, 212, 248)
$lblSub.Location = Pt 24 44
$lblSub.AutoSize = $true
$hdrPanel.Controls.Add($lblSub)

# Section 1: Mode Selection (32 vs 17)
$grpMode = New-Object System.Windows.Forms.GroupBox
$grpMode.Text = " 1. 安装模式 "
$grpMode.Font = $fontBold
$grpMode.ForeColor = [System.Drawing.Color]::FromArgb(46, 49, 88)
$grpMode.Location = Pt 20 88
$grpMode.Size = Sz 510 118
$form.Controls.Add($grpMode)

$rbFull32 = New-Object System.Windows.Forms.RadioButton
$rbFull32.Text = "完整 32 件套（基础 17 件 + 浏览器/软件 15 件扩展包）"
$rbFull32.Font = $fontNormal
$rbFull32.Location = Pt 16 26
$rbFull32.Size = Sz 480 24
$rbFull32.Checked = $true
$grpMode.Controls.Add($rbFull32)

$lblWhStatus = New-Object System.Windows.Forms.Label
$lblWhStatus.Font = $fontSmall
$lblWhStatus.Location = Pt 36 52
$lblWhStatus.Size = Sz 460 22
$grpMode.Controls.Add($lblWhStatus)

$rbBase17 = New-Object System.Windows.Forms.RadioButton
$rbBase17.Text = "仅基础 17 件（不装任何第三方工具，免管理员权限，1 秒生效）"
$rbBase17.Font = $fontNormal
$rbBase17.Location = Pt 16 80
$rbBase17.Size = Sz 480 24
$grpMode.Controls.Add($rbBase17)

# Section 2: Cursor Size
$grpSize = New-Object System.Windows.Forms.GroupBox
$grpSize.Text = " 2. 指针大小 "
$grpSize.Font = $fontBold
$grpSize.ForeColor = [System.Drawing.Color]::FromArgb(46, 49, 88)
$grpSize.Location = Pt 20 216
$grpSize.Size = Sz 510 62
$form.Controls.Add($grpSize)

$rbSize48 = New-Object System.Windows.Forms.RadioButton
$rbSize48.Text = "中 (48px)"
$rbSize48.Font = $fontNormal
$rbSize48.Location = Pt 20 26
$rbSize48.Size = Sz 115 24
$grpSize.Controls.Add($rbSize48)

$rbSize64 = New-Object System.Windows.Forms.RadioButton
$rbSize64.Text = "大 (64px · 推荐)"
$rbSize64.Font = $fontNormal
$rbSize64.Location = Pt 160 26
$rbSize64.Size = Sz 165 24
$rbSize64.Checked = $true
$grpSize.Controls.Add($rbSize64)

$rbSize80 = New-Object System.Windows.Forms.RadioButton
$rbSize80.Text = "超大 (80px)"
$rbSize80.Font = $fontNormal
$rbSize80.Location = Pt 350 26
$rbSize80.Size = Sz 135 24
$grpSize.Controls.Add($rbSize80)

# Section 3: HDR SoftCursor Fix
$grpHdr = New-Object System.Windows.Forms.GroupBox
$grpHdr.Text = " 3. HDR 显示器选项 "
$grpHdr.Font = $fontBold
$grpHdr.ForeColor = [System.Drawing.Color]::FromArgb(46, 49, 88)
$grpHdr.Location = Pt 20 288
$grpHdr.Size = Sz 510 70
$form.Controls.Add($grpHdr)

$chkHdrFix = New-Object System.Windows.Forms.CheckBox
$chkHdrFix.Text = "开启 HDR 防发白修复（切换软件光标，还原最准原色）"
$chkHdrFix.Font = $fontNormal
$chkHdrFix.Location = Pt 16 24
$chkHdrFix.Size = Sz 480 22
$chkHdrFix.Checked = (Get-SoftwareCursorEnabled)
$grpHdr.Controls.Add($chkHdrFix)

$lblHdrTip = New-Object System.Windows.Forms.Label
$lblHdrTip.Text = "仅在 Windows 开启 HDR 且指针颜色发白时勾选；不常驻后台，恢复默认时自动还原。"
$lblHdrTip.Font = $fontSmall
$lblHdrTip.ForeColor = [System.Drawing.Color]::FromArgb(110, 114, 138)
$lblHdrTip.Location = Pt 34 47
$lblHdrTip.Size = Sz 466 18
$grpHdr.Controls.Add($lblHdrTip)

# Action Buttons
$btnInstall = New-Object System.Windows.Forms.Button
$btnInstall.Text = "一键安装 / 应用"
$btnInstall.Font = $fontBold
$btnInstall.BackColor = [System.Drawing.Color]::FromArgb(78, 92, 208)
$btnInstall.ForeColor = [System.Drawing.Color]::White
$btnInstall.FlatStyle = "Flat"
$btnInstall.FlatAppearance.BorderSize = 0
$btnInstall.Location = Pt 20 370
$btnInstall.Size = Sz 330 42
$form.Controls.Add($btnInstall)

$btnRestore = New-Object System.Windows.Forms.Button
$btnRestore.Text = "恢复系统默认"
$btnRestore.Font = $fontNormal
$btnRestore.BackColor = [System.Drawing.Color]::White
$btnRestore.ForeColor = [System.Drawing.Color]::FromArgb(72, 76, 102)
$btnRestore.FlatStyle = "Flat"
$btnRestore.FlatAppearance.BorderColor = [System.Drawing.Color]::FromArgb(196, 200, 224)
$btnRestore.Location = Pt 364 370
$btnRestore.Size = Sz 166 42
$form.Controls.Add($btnRestore)

# Bottom Status Bar
$lblFoot = New-Object System.Windows.Forms.Label
$lblFoot.Text = "就绪。选择配置后点击「一键安装 / 应用」即可。"
$lblFoot.Font = $fontSmall
$lblFoot.ForeColor = [System.Drawing.Color]::FromArgb(92, 96, 126)
$lblFoot.Location = Pt 22 418
$lblFoot.Size = Sz 508 20
$form.Controls.Add($lblFoot)

$RefreshWhStatus = {
    $wh = Get-WindhawkInfo
    $hasOffline = Test-Path $OfflineExe
    if ($wh.Installed) {
        $lblWhStatus.Text = "已检测到 Windhawk，点击安装将自动启用全部 32 件（约 5 秒，无需联网）"
        $lblWhStatus.ForeColor = [System.Drawing.Color]::FromArgb(24, 138, 66)
    }
    elseif ($hasOffline) {
        $lblWhStatus.Text = "未检测到 Windhawk，已内置离线安装包，点击安装将自动配置（全程无需联网）"
        $lblWhStatus.ForeColor = [System.Drawing.Color]::FromArgb(32, 102, 198)
    }
    else {
        $lblWhStatus.Text = "未检测到 Windhawk，点击安装后将引导前往官网 windhawk.net 下载"
        $lblWhStatus.ForeColor = [System.Drawing.Color]::FromArgb(196, 106, 16)
    }
}
& $RefreshWhStatus

# Official Website Guidance Dialog (when Windhawk not installed & no offline bundle)
function Show-WindhawkGuideDialog {
    $dlg = New-Object System.Windows.Forms.Form
    $dlg.Text = "需要安装免费开源工具 Windhawk"
    $dlg.ClientSize = Sz 456 226
    $dlg.StartPosition = "CenterParent"
    $dlg.FormBorderStyle = "FixedDialog"
    $dlg.MaximizeBox = $false
    $dlg.MinimizeBox = $false
    $dlg.BackColor = [System.Drawing.Color]::FromArgb(247, 248, 253)

    $lbl = New-Object System.Windows.Forms.Label
    $lbl.Text = "基础 17 件猫猫指针已经生效！`r`n`r`n要解锁剩余 15 件扩展包（浏览器抓手、放大镜、中键滚动等），需要先安装免费开源工具 Windhawk。装好后回到本窗口点下方按钮即可自动启用，无需手动配置。"
    $lbl.Font = $fontNormal
    $lbl.Location = Pt 20 16
    $lbl.Size = Sz 416 96
    $dlg.Controls.Add($lbl)

    $lblWait = New-Object System.Windows.Forms.Label
    $lblWait.Text = "等待检测 Windhawk 安装完成..."
    $lblWait.Font = $fontSmall
    $lblWait.ForeColor = [System.Drawing.Color]::FromArgb(196, 106, 16)
    $lblWait.Location = Pt 20 116
    $lblWait.Size = Sz 416 20
    $dlg.Controls.Add($lblWait)

    $btnSite = New-Object System.Windows.Forms.Button
    $btnSite.Text = "打开 Windhawk 官网下载"
    $btnSite.Font = $fontBold
    $btnSite.BackColor = [System.Drawing.Color]::FromArgb(78, 92, 208)
    $btnSite.ForeColor = [System.Drawing.Color]::White
    $btnSite.FlatStyle = "Flat"
    $btnSite.FlatAppearance.BorderSize = 0
    $btnSite.Location = Pt 20 146
    $btnSite.Size = Sz 202 38
    $dlg.Controls.Add($btnSite)

    $btnCont = New-Object System.Windows.Forms.Button
    $btnCont.Text = "已装好，继续启用 15 件"
    $btnCont.Font = $fontBold
    $btnCont.Enabled = $false
    $btnCont.BackColor = [System.Drawing.Color]::FromArgb(204, 210, 224)
    $btnCont.ForeColor = [System.Drawing.Color]::White
    $btnCont.FlatStyle = "Flat"
    $btnCont.FlatAppearance.BorderSize = 0
    $btnCont.Location = Pt 234 146
    $btnCont.Size = Sz 202 38
    $dlg.Controls.Add($btnCont)

    $btnSkip = New-Object System.Windows.Forms.LinkLabel
    $btnSkip.Text = "暂不安装，先只用基础 17 件"
    $btnSkip.Font = $fontSmall
    $btnSkip.Location = Pt 144 196
    $btnSkip.AutoSize = $true
    $dlg.Controls.Add($btnSkip)

    $script:guideResult = "Skip"

    $btnSite.Add_Click({
        Start-Process "https://windhawk.net/"
        $lblWait.Text = "已打开 windhawk.net，下载并安装完成后下方按钮会自动亮起。"
    })
    $btnCont.Add_Click({
        $script:guideResult = "Continue"
        $dlg.Close()
    })
    $btnSkip.Add_LinkClicked({
        $script:guideResult = "Skip"
        $dlg.Close()
    })

    $timer = New-Object System.Windows.Forms.Timer
    $timer.Interval = 1000
    $timer.Add_Tick({
        $info = Get-WindhawkInfo
        if ($info.Installed) {
            $lblWait.Text = "已检测到 Windhawk 安装完成！点击右侧按钮即可启用全部 32 件。"
            $lblWait.ForeColor = [System.Drawing.Color]::FromArgb(24, 138, 66)
            $btnCont.Enabled = $true
            $btnCont.BackColor = [System.Drawing.Color]::FromArgb(24, 154, 78)
            $timer.Stop()
        }
    })
    $timer.Start()

    $dlg.ShowDialog($form) | Out-Null
    $timer.Stop()
    $timer.Dispose()
    return $script:guideResult
}

$btnInstall.Add_Click({
    $btnInstall.Enabled = $false
    $btnRestore.Enabled = $false
    try {
        $size = if ($rbSize48.Checked) { 48 } elseif ($rbSize80.Checked) { 80 } else { 64 }
        $hdrOn = $chkHdrFix.Checked

        # Step 1: Always apply Base 17 immediately (no UAC needed, instant feedback)
        $lblFoot.Text = "正在应用基础 17 件猫猫指针..."
        $form.Refresh()
        Apply-Base17Cursors -BaseSize $size -EnableHdrSoftCursor $hdrOn

        if ($rbBase17.Checked) {
            $lblFoot.Text = "完成！基础 17 件动态像素指针已生效。"
            [System.Windows.Forms.MessageBox]::Show(
                "基础 17 件猫猫指针已生效（${size}px）！`r`n以后想解锁完整 32 件，随时重新打开本工具勾选完整版即可。",
                "安装完成",
                [System.Windows.Forms.MessageBoxButtons]::OK,
                [System.Windows.Forms.MessageBoxIcon]::Information
            ) | Out-Null
            return
        }

        # Step 2: Handle 15 Extra Windhawk Pack
        $wh = Get-WindhawkInfo
        $hasOffline = Test-Path $OfflineExe

        if ($wh.Installed) {
            $lblFoot.Text = "正在部署 15 件扩展包（约 5 秒，请在弹窗中允许管理员权限）..."
            $form.Refresh()
            $res = Invoke-ElevatedAction -SubAction "InstallMod"
            if ($res.Ok) {
                $lblFoot.Text = "完成！全部 32 种猫猫形态已生效。"
                [System.Windows.Forms.MessageBox]::Show(
                    "全部 32 种猫猫形态已生效！`r`n如果已打开的浏览器抓手或中键滚轮暂未刷新，重开浏览器即可看到效果。",
                    "32 件全套安装完成",
                    [System.Windows.Forms.MessageBoxButtons]::OK,
                    [System.Windows.Forms.MessageBoxIcon]::Information
                ) | Out-Null
            }
            else {
                $lblFoot.Text = "基础 17 件已生效；扩展包未完成：$($res.Msg)"
                [System.Windows.Forms.MessageBox]::Show(
                    "基础 17 件已生效，但 15 件扩展包未完成：`r`n$($res.Msg)",
                    "扩展包提示",
                    [System.Windows.Forms.MessageBoxButtons]::OK,
                    [System.Windows.Forms.MessageBoxIcon]::Warning
                ) | Out-Null
            }
        }
        elseif ($hasOffline) {
            $ans = [System.Windows.Forms.MessageBox]::Show(
                "基础 17 件已生效！`r`n`r`n接下来将使用内置离线包自动安装免费开源工具 Windhawk（约 20~30 秒，全程无需联网），并自动启用剩余 15 件扩展包。是否继续？",
                "离线安装扩展包环境",
                [System.Windows.Forms.MessageBoxButtons]::YesNo,
                [System.Windows.Forms.MessageBoxIcon]::Question
            )
            if ($ans -eq [System.Windows.Forms.DialogResult]::Yes) {
                $lblFoot.Text = "正在离线安装 Windhawk 并启用 15 件扩展包（约 20~30 秒，请稍候）..."
                $form.Refresh()
                $res = Invoke-ElevatedAction -SubAction "OfflineInstallAndMod"
                & $RefreshWhStatus
                if ($res.Ok) {
                    $lblFoot.Text = "完成！全部 32 种猫猫形态已生效。"
                    [System.Windows.Forms.MessageBox]::Show(
                        "Windhawk 与全部 32 种猫猫形态均已生效！`r`n如果已打开的浏览器抓手或中键滚轮暂未刷新，重开浏览器即可看到效果。",
                        "32 件全套安装完成",
                        [System.Windows.Forms.MessageBoxButtons]::OK,
                        [System.Windows.Forms.MessageBoxIcon]::Information
                    ) | Out-Null
                }
                else {
                    $lblFoot.Text = "基础 17 件已生效；扩展包安装失败：$($res.Msg)"
                    [System.Windows.Forms.MessageBox]::Show(
                        "基础 17 件已生效，但离线安装扩展包失败：`r`n$($res.Msg)",
                        "安装提示",
                        [System.Windows.Forms.MessageBoxButtons]::OK,
                        [System.Windows.Forms.MessageBoxIcon]::Warning
                    ) | Out-Null
                }
            }
            else {
                $lblFoot.Text = "已应用基础 17 件，已跳过扩展包安装。"
            }
        }
        else {
            $choice = Show-WindhawkGuideDialog
            & $RefreshWhStatus
            if ($choice -eq "Continue") {
                $lblFoot.Text = "正在部署 15 件扩展包（约 5 秒）..."
                $form.Refresh()
                $res = Invoke-ElevatedAction -SubAction "InstallMod"
                if ($res.Ok) {
                    $lblFoot.Text = "完成！全部 32 种猫猫形态已生效。"
                    [System.Windows.Forms.MessageBox]::Show(
                        "全部 32 种猫猫形态已生效！`r`n如果已打开的浏览器抓手或中键滚轮暂未刷新，重开浏览器即可看到效果。",
                        "32 件全套安装完成",
                        [System.Windows.Forms.MessageBoxButtons]::OK,
                        [System.Windows.Forms.MessageBoxIcon]::Information
                    ) | Out-Null
                }
                else {
                    $lblFoot.Text = "基础 17 件已生效；扩展包未完成：$($res.Msg)"
                    [System.Windows.Forms.MessageBox]::Show(
                        "基础 17 件已生效，但 15 件扩展包未完成：`r`n$($res.Msg)",
                        "扩展包提示",
                        [System.Windows.Forms.MessageBoxButtons]::OK,
                        [System.Windows.Forms.MessageBoxIcon]::Warning
                    ) | Out-Null
                }
            }
            else {
                $lblFoot.Text = "基础 17 件已生效，已暂跳过 15 件扩展包。"
            }
        }
    }
    catch {
        $lblFoot.Text = "发生错误：$($_.Exception.Message)"
        [System.Windows.Forms.MessageBox]::Show($_.Exception.Message, "安装出错", [System.Windows.Forms.MessageBoxButtons]::OK, [System.Windows.Forms.MessageBoxIcon]::Error) | Out-Null
    }
    finally {
        $btnInstall.Enabled = $true
        $btnRestore.Enabled = $true
    }
})

$btnRestore.Add_Click({
    $btnInstall.Enabled = $false
    $btnRestore.Enabled = $false
    try {
        $lblFoot.Text = "正在恢复 Windows 默认指针与硬件光标..."
        $form.Refresh()
        Restore-SystemDefaultCursors
        $chkHdrFix.Checked = $false

        $wh = Get-WindhawkInfo
        if ($wh.ModEnabled) {
            $lblFoot.Text = "正在停用 Windhawk 15 件扩展包..."
            $form.Refresh()
            $res = Invoke-ElevatedAction -SubAction "DisableMod"
            if (-not $res.Ok) {
                [System.Windows.Forms.MessageBox]::Show(
                    "系统基础指针已恢复默认，但停用 Windhawk 扩展包未完成：`r`n$($res.Msg)",
                    "恢复提示",
                    [System.Windows.Forms.MessageBoxButtons]::OK,
                    [System.Windows.Forms.MessageBoxIcon]::Warning
                ) | Out-Null
                return
            }
        }
        $lblFoot.Text = "已恢复 Windows 默认鼠标指针。"
        [System.Windows.Forms.MessageBox]::Show(
            "已恢复 Windows 默认鼠标指针与硬件光标设置。",
            "恢复完成",
            [System.Windows.Forms.MessageBoxButtons]::OK,
            [System.Windows.Forms.MessageBoxIcon]::Information
        ) | Out-Null
    }
    finally {
        $btnInstall.Enabled = $true
        $btnRestore.Enabled = $true
    }
})

[void]$form.ShowDialog()
