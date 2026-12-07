<?php
declare(strict_types=1);
const CHECKS = ['requisitos'=>'Requisitos aprobados','revision'=>'Revisión independiente','pruebas'=>'Pruebas aceptadas','dependencias'=>'Dependencias revisadas','respaldo'=>'Restauración verificada','privacidad'=>'Datos publicables','autorizacion'=>'Autorización de entrega'];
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
    $title=$public?'Catálogo de entregas publicadas':'Registro de revisiones y liberaciones';
    $code=safe((string)($_GET['codigo'] ?? ''));
    echo '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>'.$title.'</title><style>body{font:17px system-ui;max-width:68rem;margin:3rem auto;padding:1rem;color:#153d37}table{border-collapse:collapse;width:100%}td,th{padding:.6rem;border-bottom:1px solid #aaa;text-align:left}input,button{padding:.5rem}a{color:#175f57}@media print{form,a{display:none}}</style><main><p>Ketanolab · Entorno académico local</p><h1>'.$title.'</h1><form><label>Código de entrega <input name="codigo" placeholder="KL-128" value="'.$code.'"></label> <button>Consultar</button></form><p>'.count($rows).' resultados · <a href="?formato=csv&amp;codigo='.$code.'">Descargar reporte CSV</a></p><table><tr>';
    foreach ($headers as $h) { echo '<th>'.safe($h).'</th>'; } echo '</tr>';
    foreach ($data as $row) { echo '<tr>'; foreach ($row as $cell) {echo '<td>'.safe($cell).'</td>';} echo '</tr>'; }
    echo '</table></main></html>';
}
