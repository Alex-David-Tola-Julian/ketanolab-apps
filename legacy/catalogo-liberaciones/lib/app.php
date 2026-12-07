<?php
declare(strict_types=1);
const CHECKS = ['requisitos'=>'Requisitos aprobados','revision'=>'Revisión independiente','pruebas'=>'Pruebas aceptadas','dependencias'=>'Dependencias revisadas','respaldo'=>'Restauración verificada','privacidad'=>'Datos publicables','autorizacion'=>'Autorización de entrega'];
const SHORT = ['requisitos'=>'REQ','revision'=>'REV','pruebas'=>'PRU','dependencias'=>'DEP','respaldo'=>'RES','privacidad'=>'PRI','autorizacion'=>'AUT'];
function db(): PDO {
    $path = dirname(__DIR__).'/data/releases.sqlite';
    if (!is_file($path)) { throw new RuntimeException('Inicialice el conjunto de datos.'); }
    $db = new PDO('sqlite:'.$path, null, null, [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
    $db->exec('PRAGMA query_only=ON');
    return $db;
}
function queryRows(bool $public): array {
    $code = $_GET['codigo'] ?? '';
    if (!is_string($code) || ($code !== '' && !preg_match('/^KL-[0-9]{3}$/D',$code))) {
        http_response_code(400); exit('Código inválido. Utilice KL-001 a KL-128.');
    }
    $where = $public ? implode(' AND ',array_map(fn($key)=>$key.'=1',array_keys(CHECKS))) : '1=1';
    $sql = 'SELECT * FROM releases WHERE '.$where;
    if ($code !== '') { $sql .= ' AND codigo = :codigo'; }
    $stmt = db()->prepare($sql.' ORDER BY codigo');
    $stmt->execute($code === '' ? [] : ['codigo'=>$code]);
    return $stmt->fetchAll(PDO::FETCH_ASSOC);
}
function safe(string $value): string { return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE,'UTF-8'); }
function pending(array $r): array {
    return array_values(array_filter(array_keys(CHECKS),fn($key)=>(int)$r[$key] !== 1));
}
/** Indicadores del registro completo (solo vista interna). */
function stats(): array {
    $s = ['total'=>0,'liberadas'=>0,'checks'=>array_fill_keys(array_keys(CHECKS),0),'niveles'=>array_fill(0,count(CHECKS)+1,0)];
    foreach (db()->query('SELECT * FROM releases')->fetchAll(PDO::FETCH_ASSOC) as $r) {
        $s['total']++;
        $met = count(CHECKS) - count(pending($r));
        $s['niveles'][$met]++;
        if ($met === count(CHECKS)) { $s['liberadas']++; }
        foreach (array_keys(CHECKS) as $k) { if ((int)$r[$k] === 1) { $s['checks'][$k]++; } }
    }
    return $s;
}
function serve(bool $public): void {
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
    try { $rows=queryRows($public); } catch (Throwable $e) { http_response_code(503); exit('Servicio de datos no disponible.'); }
    $headers=$public ? ['Código','Producto','Versión'] : ['Código','Producto','Versión','Decisión','Controles pendientes'];
    $data=[];
    foreach ($rows as $r) {
        $row=[$r['codigo'],$r['producto'],$r['version']];
        if (!$public) {
            $missing=pending($r); $row[]=$missing ? 'Retener' : 'Liberar';
            $row[]=implode(', ',array_map(fn($key)=>CHECKS[$key],$missing));
        }
        $data[]=$row;
    }
    if (($_GET['formato'] ?? '') === 'csv') {
        header('Content-Type: text/csv; charset=UTF-8');
        header('Content-Disposition: attachment; filename="reporte.csv"');
        $fp=fopen('php://output','w'); fputcsv($fp,$headers);
        foreach ($data as $row) { fputcsv($fp,$row); } return;
    }
    try { $stats = $public ? null : stats(); } catch (Throwable $e) { http_response_code(503); exit('Servicio de datos no disponible.'); }
    echo page($public, $rows, (string)($_GET['codigo'] ?? ''), $stats);
}

/* ---------- Presentación HTML ---------- */

function icon(string $name): string {
    $p = [
        'search'=>'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
        'download'=>'<path d="M12 3v12m0 0-5-5m5 5 5-5M4 21h16"/>',
        'check'=>'<path d="m5 12 5 5L20 7"/>',
        'x'=>'<path d="M6 6l12 12M18 6 6 18"/>',
        'shield'=>'<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
        'lock'=>'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
        'box'=>'<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
        'pause'=>'<circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/>',
        'chart'=>'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
        'reset'=>'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    ][$name] ?? '';
    return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">'.$p.'</svg>';
}

function styles(): string {
    return <<<'CSS'
:root{--ink:#0f2a27;--muted:#5b6f6c;--line:#e3e9e8;--bg:#f5f8f7;--card:#fff;--brand:#0f5f56;--brand-2:#14806f;--ok:#15803d;--ok-bg:#e8f6ec;--warn:#b45309;--warn-bg:#fdf3e4;--bad:#b42318;--bad-bg:#fdecea;--radius:14px}
*{box-sizing:border-box}
body{margin:0;font:15px/1.55 "Segoe UI",system-ui,-apple-system,Roboto,sans-serif;color:var(--ink);background:var(--bg)}
.i{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.top{background:linear-gradient(120deg,#0b3f39,var(--brand) 55%,var(--brand-2));color:#fff}
.top .wrap{display:flex;align-items:center;gap:14px;padding:18px 24px}
.logo{width:40px;height:40px;border-radius:11px;background:rgba(255,255,255,.14);display:grid;place-items:center;font-weight:800;font-size:19px;letter-spacing:-.5px;border:1px solid rgba(255,255,255,.25)}
.brand b{display:block;font-size:16px}.brand span{font-size:13px;opacity:.8}
.tag{margin-left:auto;font-size:12px;padding:5px 11px;border-radius:999px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.25);display:flex;gap:6px;align-items:center}
.tag .i{width:14px;height:14px}
.hero .wrap{padding:28px 24px 8px}
.eyebrow{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--brand-2)}
h1{margin:4px 0 6px;font-size:28px;letter-spacing:-.02em}
.lead{margin:0;color:var(--muted);max-width:62ch}
.wrap{max-width:1180px;margin:0 auto}
main.wrap{padding:16px 24px 40px}
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);box-shadow:0 1px 2px rgba(16,40,36,.04),0 6px 20px rgba(16,40,36,.04)}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin:18px 0}
.kpi{padding:16px 18px;display:flex;gap:14px;align-items:center}
.kpi .ic{width:42px;height:42px;border-radius:11px;display:grid;place-items:center;background:#e9f3f1;color:var(--brand)}
.kpi.ok .ic{background:var(--ok-bg);color:var(--ok)}.kpi.warn .ic{background:var(--warn-bg);color:var(--warn)}
.kpi small{display:block;color:var(--muted);font-size:12.5px}.kpi strong{font-size:24px;letter-spacing:-.02em}
.grid2{display:grid;grid-template-columns:1.3fr 1fr;gap:14px;margin-bottom:18px}
@media(max-width:860px){.grid2{grid-template-columns:1fr}}
.panel{padding:18px 20px}.panel h2{font-size:15px;margin:0 0 2px;display:flex;gap:8px;align-items:center}
.panel p.sub{margin:0 0 14px;color:var(--muted);font-size:13px}
.bar{display:grid;grid-template-columns:170px 1fr 54px;gap:10px;align-items:center;margin:9px 0;font-size:13.5px}
.track{height:9px;border-radius:9px;background:#edf2f1;overflow:hidden}.fill{height:100%;border-radius:9px;background:linear-gradient(90deg,var(--brand),var(--brand-2))}
.bar em{font-style:normal;color:var(--muted);text-align:right;font-variant-numeric:tabular-nums}
.hist{display:flex;align-items:flex-end;gap:8px;height:150px;padding-top:6px}
.hist div{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end;font-size:12px;color:var(--muted)}
.hist span.col{width:100%;border-radius:7px 7px 3px 3px;background:#cfe3df}.hist .full span.col{background:var(--ok)}
.hist b{color:var(--ink);font-size:12px}
.toolbar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:14px 16px;border-bottom:1px solid var(--line)}
.field{display:flex;align-items:center;gap:8px;border:1px solid #cfdad8;border-radius:10px;padding:0 12px;background:#fff;min-width:240px;flex:1;max-width:340px}
.field:focus-within{border-color:var(--brand-2);box-shadow:0 0 0 3px rgba(20,128,111,.15)}
.field input{border:0;outline:0;padding:10px 0;font:inherit;width:100%}
.btn{display:inline-flex;gap:7px;align-items:center;border-radius:10px;padding:9px 14px;font-family:inherit;font-weight:600;font-size:14px;border:1px solid transparent;cursor:pointer;text-decoration:none;white-space:nowrap}
.btn.primary{background:var(--brand);color:#fff}.btn.primary:hover{background:#0b4c45}
.btn.ghost{background:#fff;color:var(--ink);border-color:#cfdad8}.btn.ghost:hover{border-color:var(--brand-2);color:var(--brand)}
.count{margin-left:auto;color:var(--muted);font-size:13.5px}
.count b{color:var(--ink)}
.tablewrap{overflow-x:auto}
table{border-collapse:collapse;width:100%;font-size:14px}
th{background:#f8fbfa;text-align:left;font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);font-weight:700;padding:11px 14px;border-bottom:1px solid var(--line);position:sticky;top:0;white-space:nowrap}
td{padding:11px 14px;border-bottom:1px solid #eef2f1;vertical-align:middle}
tr:last-child td{border-bottom:0}tbody tr:hover{background:#fafcfc}
th.c,td.c{text-align:center;padding-left:6px;padding-right:6px}
.code{font-family:ui-monospace,"Cascadia Code",Consolas,monospace;font-weight:700;color:var(--brand)}
.ver{font-family:ui-monospace,Consolas,monospace;font-size:13px;background:#eef3f2;padding:2px 8px;border-radius:6px}
.dot{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%}
.dot .i{width:13px;height:13px;stroke-width:3}
.dot.y{background:var(--ok-bg);color:var(--ok)}.dot.n{background:var(--bad-bg);color:var(--bad)}
.badge{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;padding:4px 10px;border-radius:999px;white-space:nowrap}
.badge .i{width:14px;height:14px}
.badge.ok{background:var(--ok-bg);color:var(--ok)}.badge.warn{background:var(--warn-bg);color:var(--warn)}
.prog{display:flex;align-items:center;gap:8px;min-width:110px}.prog .track{flex:1;height:7px}
.prog small{font-variant-numeric:tabular-nums;color:var(--muted);width:28px}
.pend{color:var(--muted);font-size:13px;min-width:300px}
.empty{padding:48px 20px;text-align:center;color:var(--muted)}
.empty .i{width:40px;height:40px;color:#9fb5b1;margin-bottom:8px}
.empty b{display:block;color:var(--ink);font-size:16px;margin-bottom:4px}
.policy{padding:18px 20px;margin:18px 0}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.chip{display:inline-flex;gap:6px;align-items:center;font-size:13px;padding:6px 11px;border-radius:999px;background:#eef6f4;color:#0b4c45;border:1px solid #d5e8e4}
.chip .i{width:14px;height:14px;color:var(--ok)}
.legend{display:flex;flex-wrap:wrap;gap:6px 16px;padding:12px 16px;border-top:1px solid var(--line);font-size:12.5px;color:var(--muted)}
.legend b{color:var(--ink);font-family:ui-monospace,Consolas,monospace}
footer{color:var(--muted);font-size:12.5px;text-align:center;padding:0 24px 30px}
@media print{body{background:#fff}.top{background:#0f5f56!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}.toolbar form,.toolbar .btn,.no-print{display:none!important}.card{box-shadow:none}th{position:static}}
CSS;
}

function page(bool $public, array $rows, string $code, ?array $stats): string {
    $n = count(CHECKS);
    $title = $public ? 'Catálogo de entregas publicadas' : 'Registro de revisiones y liberaciones';
    $csv = '?'.http_build_query(['formato'=>'csv','codigo'=>$code]);
    $h = '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
       .'<title>'.safe($title).' · Ketanolab</title><style>'.styles().'</style></head><body>';
    $h .= '<header class="top"><div class="wrap"><div class="logo">K</div><div class="brand"><b>Ketanolab S.R.L.</b><span>'
       .($public ? 'Portal de entregas' : 'Control de liberaciones · Uso interno').'</span></div>'
       .'<span class="tag">'.icon($public ? 'shield' : 'lock').'Entorno académico · datos ficticios</span></div></header>';
    $h .= '<section class="hero"><div class="wrap"><div class="eyebrow">'.($public ? 'Catálogo público' : 'Registro interno').'</div><h1>'.safe($title).'</h1><p class="lead">'
       .($public
          ? 'Versiones de software autorizadas para su publicación. Solo aparecen las entregas que acreditan las siete condiciones del Manual de Desarrollo Seguro KL-MDS-01.'
          : 'Estado de cada entrega frente a las siete condiciones de liberación. Una versión se libera solo cuando todas están acreditadas; en caso contrario queda retenida y se indican los controles pendientes.')
       .'</p></div></section><main class="wrap">';

    if ($public) {
        $h .= '<section class="card policy"><div class="panel" style="padding:0"><h2>'.icon('shield').'Política de publicación</h2>'
           .'<p class="sub">Cada versión de este catálogo cumplió todas estas condiciones antes de publicarse.</p></div><div class="chips">';
        foreach (CHECKS as $label) { $h .= '<span class="chip">'.icon('check').safe($label).'</span>'; }
        $h .= '</div></section>';
    } else {
        $ret = $stats['total'] - $stats['liberadas'];
        $avg = $stats['total'] ? array_sum($stats['checks']) / ($stats['total'] * $n) * 100 : 0;
        $h .= '<section class="kpis">'
           .kpi('box','','Entregas registradas',(string)$stats['total'])
           .kpi('check','ok','Liberadas',(string)$stats['liberadas'])
           .kpi('pause','warn','Retenidas',(string)$ret)
           .kpi('chart','','Cumplimiento promedio',number_format($avg,1,',','.').' %')
           .'</section><section class="grid2">';
        $h .= '<div class="card panel"><h2>'.icon('chart').'Aprobación por condición</h2><p class="sub">Entregas que acreditan cada condición sobre el total registrado.</p>';
        foreach (CHECKS as $k=>$label) {
            $v = $stats['checks'][$k]; $pct = $stats['total'] ? round($v / $stats['total'] * 100) : 0;
            $h .= '<div class="bar"><span>'.safe($label).'</span><div class="track"><div class="fill" style="width:'.$pct.'%"></div></div><em>'.$v.'</em></div>';
        }
        $h .= '</div><div class="card panel"><h2>'.icon('box').'Entregas según condiciones cumplidas</h2><p class="sub">Solo la columna 7/7 puede liberarse.</p><div class="hist">';
        $max = max($stats['niveles']) ?: 1;
        foreach ($stats['niveles'] as $lvl=>$cnt) {
            $h .= '<div'.($lvl === $n ? ' class="full"' : '').'><b>'.$cnt.'</b><span class="col" style="height:'.max(3, (int)round($cnt / $max * 100)).'%"></span>'.$lvl.'/'.$n.'</div>';
        }
        $h .= '</div></div></section>';
    }

    $h .= '<section class="card"><div class="toolbar"><form class="no-print" style="display:contents"><label class="field">'.icon('search')
       .'<input name="codigo" placeholder="Buscar código, p. ej. KL-128" value="'.safe($code).'" pattern="KL-[0-9]{3}" title="Formato KL-001 a KL-128" aria-label="Código de entrega"></label>'
       .'<button class="btn primary">Consultar</button>'.($code !== '' ? '<a class="btn ghost" href="?">'.icon('reset').'Ver todo</a>' : '').'</form>'
       .'<a class="btn ghost" href="'.safe($csv).'">'.icon('download').'Descargar CSV</a>'
       .'<span class="count"><b>'.count($rows).'</b> '.(count($rows) === 1 ? 'resultado' : 'resultados').($code !== '' ? ' para <b>'.safe($code).'</b>' : '').'</span></div>';

    if (!$rows) {
        $h .= '<div class="empty">'.icon('search').'<b>'.($public ? 'No hay una versión publicada con ese código' : 'No existe una entrega con ese código').'</b>'
           .($public ? 'El catálogo solo muestra entregas autorizadas para publicación.' : 'Revise el código; el registro contiene KL-001 a KL-128.').'</div>';
    } elseif ($public) {
        $h .= '<div class="tablewrap"><table><thead><tr><th>Código</th><th>Producto</th><th>Versión</th><th>Estado</th></tr></thead><tbody>';
        foreach ($rows as $r) {
            $h .= '<tr><td class="code">'.safe($r['codigo']).'</td><td>'.safe($r['producto']).'</td><td><span class="ver">'.safe($r['version']).'</span></td>'
               .'<td><span class="badge ok">'.icon('shield').'Publicada · '.$n.'/'.$n.' controles</span></td></tr>';
        }
        $h .= '</tbody></table></div>';
    } else {
        $h .= '<div class="tablewrap"><table><thead><tr><th>Código</th><th>Producto</th><th>Versión</th>';
        foreach (CHECKS as $k=>$label) { $h .= '<th class="c" title="'.safe($label).'">'.SHORT[$k].'</th>'; }
        $h .= '<th>Avance</th><th>Decisión</th><th>Controles pendientes</th></tr></thead><tbody>';
        foreach ($rows as $r) {
            $miss = pending($r); $met = $n - count($miss);
            $h .= '<tr><td class="code">'.safe($r['codigo']).'</td><td>'.safe($r['producto']).'</td><td><span class="ver">'.safe($r['version']).'</span></td>';
            foreach (CHECKS as $k=>$label) {
                $ok = (int)$r[$k] === 1;
                $h .= '<td class="c"><span class="dot '.($ok ? 'y' : 'n').'" title="'.safe($label.($ok ? ': acreditada' : ': pendiente')).'">'.icon($ok ? 'check' : 'x').'</span></td>';
            }
            $h .= '<td><div class="prog"><small>'.$met.'/'.$n.'</small><div class="track"><div class="fill" style="width:'.round($met / $n * 100).'%"></div></div></div></td>'
               .'<td>'.($miss ? '<span class="badge warn">'.icon('pause').'Retener</span>' : '<span class="badge ok">'.icon('check').'Liberar</span>').'</td>'
               .'<td class="pend">'.($miss ? safe(implode(', ', array_map(fn($k)=>CHECKS[$k], $miss))) : '—').'</td></tr>';
        }
        $h .= '</tbody></table></div><div class="legend">';
        foreach (CHECKS as $k=>$label) { $h .= '<span><b>'.SHORT[$k].'</b> '.safe($label).'</span>'; }
        $h .= '</div>';
    }
    $h .= '</section></main><footer>Ketanolab S.R.L. · Auditoría académica de desarrollo seguro (ISO/IEC 27001:2022) · Datos ficticios con fines de demostración'
       .($public ? '' : ' · Consulta de un solo operador, sin autenticación').'</footer></body></html>';
    return $h;
}

function kpi(string $icon, string $tone, string $label, string $value): string {
    return '<div class="card kpi '.$tone.'"><div class="ic">'.icon($icon).'</div><div><small>'.safe($label).'</small><strong>'.safe($value).'</strong></div></div>';
}
