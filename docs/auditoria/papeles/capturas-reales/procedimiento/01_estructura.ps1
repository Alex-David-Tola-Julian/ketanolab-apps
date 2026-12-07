$Host.UI.RawUI.WindowTitle='AUDITORIA-DAT01'
Set-Location 'C:\2026-2\Auditoria\ketanolab-apps\artifacts\CAPTURAS-REALES\2026-12-07T18-56-34Z\proyecto'
function Paso($c){Write-Host ''; Write-Host "PS> $c" -ForegroundColor Cyan; Invoke-Expression $c}
Start-Sleep -Seconds 6
Clear-Host
Write-Host "LC-DAT-01 | reproduccion en vivo | $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss zzz') | entorno aislado, datos sinteticos" -ForegroundColor Yellow
Paso 'node ../pasos/estructura.mjs'
Paso 'node ../pasos/verificar_copia.mjs runtime/vulnerable/viapass.sqlite runtime/secure/viapass.sqlite'
Write-Host ''; Write-Host "Fin $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss zzz')" -ForegroundColor Yellow
