$Host.UI.RawUI.WindowTitle='AUDITORIA-DAT04'
$env:PHP_BIN='C:/2026-2/Auditoria/ketanolab-apps/runtime/tools/php/php.exe'
Set-Location 'C:\2026-2\Auditoria\ketanolab-apps\artifacts\CAPTURAS-REALES\2026-12-07T18-56-34Z\proyecto'
function Paso($c){Write-Host ''; Write-Host "PS> $c" -ForegroundColor Cyan; Invoke-Expression $c}
Start-Sleep -Seconds 6
Clear-Host
Write-Host "LC-DAT-04 | reproduccion en vivo | inicio $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss zzz') | entorno aislado, datos sinteticos" -ForegroundColor Yellow
Paso 'node scripts/lab.mjs backup --mode=vulnerable'
Paso 'node scripts/lab.mjs backup --mode=secure'
Paso 'Get-ChildItem backups -Recurse -Filter *.sqlite | ForEach-Object { "{0}  {1}" -f (Get-FileHash $_.FullName -Algorithm SHA256).Hash.ToLower(), $_.FullName.Substring($_.FullName.IndexOf("backups")) }'
Paso 'node ../pasos/verificar_copia.mjs backups'
Write-Host ''; Write-Host "Fin $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss zzz')" -ForegroundColor Yellow
