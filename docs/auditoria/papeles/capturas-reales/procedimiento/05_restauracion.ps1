$Host.UI.RawUI.WindowTitle='AUDITORIA-DAT05'
$env:PHP_BIN='C:/2026-2/Auditoria/ketanolab-apps/runtime/tools/php/php.exe'
Set-Location 'C:\2026-2\Auditoria\ketanolab-apps\artifacts\CAPTURAS-REALES\2026-12-07T18-56-34Z\proyecto'
function Paso($c){Write-Host ''; Write-Host "PS> $c" -ForegroundColor Cyan; Invoke-Expression $c}
Start-Sleep -Seconds 6
Clear-Host
Write-Host "LC-DAT-05 | reproduccion en vivo | inicio $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss zzz') | servidores detenidos, entorno aislado" -ForegroundColor Yellow
Paso '(Get-NetTCPConnection -LocalPort 8081,8082,8181,8182 -State Listen -ErrorAction SilentlyContinue | Measure-Object).Count'
Paso 'node ../pasos/verificar_copia.mjs runtime/vulnerable/chiqui.sqlite runtime/secure/chiqui.sqlite'
Paso '"vulnerable: {0} ms" -f [int](Measure-Command { node scripts/lab.mjs restore --mode=vulnerable --from=backups/vulnerable/2026-12-07T19-02-26-311Z --confirm=RESTORE | Out-Null }).TotalMilliseconds'
Paso '"secure: {0} ms" -f [int](Measure-Command { node scripts/lab.mjs restore --mode=secure --from=backups/secure/2026-12-07T19-02-26-702Z --confirm=RESTORE | Out-Null }).TotalMilliseconds'
Paso 'node ../pasos/verificar_copia.mjs runtime/vulnerable/chiqui.sqlite runtime/secure/chiqui.sqlite'
Paso 'foreach($m in "vulnerable","secure"){foreach($f in "chiqui","viapass"){$b=(Get-FileHash backups/$m/*/$f.sqlite).Hash;$r=(Get-FileHash runtime/$m/$f.sqlite).Hash;"{0}/{1}: copia={2}... restaurado={3}... {4}" -f $m,$f,$b.Substring(0,16),$r.Substring(0,16),$(if($b -eq $r){"IGUAL"}else{"DISTINTO"})}}'
Write-Host ''; Write-Host "Fin $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss zzz')" -ForegroundColor Yellow
