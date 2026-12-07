param([string]$Out,[string]$Match='perfil-edge',[string]$ProcName='msedge',[string]$Title='',[switch]$MaxOnly)
Add-Type -AssemblyName System.Windows.Forms,System.Drawing
Add-Type -TypeDefinition @'
using System;using System.Runtime.InteropServices;
public class W{
[DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
[DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
[DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h,int c);
[DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
[DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h,out uint pid);
[DllImport("user32.dll")] public static extern void keybd_event(byte k,byte s,uint f,UIntPtr e);
}
'@
[void][W]::SetProcessDPIAware()
if($Title){$p=Get-Process | ?{$_.MainWindowTitle -like "*$Title*"} | select -First 1;if($p){$p=[pscustomobject]@{ProcessId=$p.Id}}}else{$p=Get-CimInstance Win32_Process -Filter "Name='$ProcName.exe'" | ?{$_.CommandLine -like "*$Match*" -and $_.CommandLine -notlike '*--type=*'} | select -First 1}
if(-not $p){throw 'No se encontro el proceso del navegador/terminal de auditoria'}
$proc=Get-Process -Id $p.ProcessId;$h=$proc.MainWindowHandle
if($h -eq [IntPtr]::Zero){throw 'Sin ventana principal'}
function Foreground{[void][W]::ShowWindow($h,9);[W]::keybd_event(0x12,0,0,[UIntPtr]::Zero);[void][W]::ShowWindow($h,3);[void][W]::SetForegroundWindow($h);[W]::keybd_event(0x12,0,2,[UIntPtr]::Zero);Start-Sleep -Milliseconds 700}
function Fg{$f=[W]::GetForegroundWindow();$o=[uint32]0;[void][W]::GetWindowThreadProcessId($f,[ref]$o);return $o}
[void][W]::ShowWindow($h,3);Start-Sleep -Milliseconds 500
for($i=0;$i -lt 5 -and (Fg) -ne $p.ProcessId;$i++){Foreground}
if($MaxOnly){return}
if((Fg) -ne $p.ProcessId){throw "La ventana de auditoria no esta al frente (pid $(Fg)); no se captura"}
[System.Windows.Forms.Cursor]::Position=New-Object System.Drawing.Point(1700,700);Start-Sleep -Milliseconds 900
$b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$bmp=New-Object System.Drawing.Bitmap $b.Width,$b.Height
$g=[System.Drawing.Graphics]::FromImage($bmp);$g.CopyFromScreen($b.Location,[System.Drawing.Point]::Empty,$b.Size)
if((Fg) -ne $p.ProcessId){throw 'Perdio el foco durante la captura'}
$bmp.Save($Out,[System.Drawing.Imaging.ImageFormat]::Png);$g.Dispose();$bmp.Dispose()
Write-Output "$($b.Width)x$($b.Height) pid=$($p.ProcessId)"
