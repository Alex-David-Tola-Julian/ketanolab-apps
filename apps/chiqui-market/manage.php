<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
require __DIR__.'/src/app.php';
$command=$argv[1]??'init';$path=database_path();
if($command==='init') {database();echo json_encode(['system'=>'LAB-A','php'=>PHP_VERSION,'sqlite'=>database()->query('SELECT sqlite_version()')->fetchColumn(),'database'=>$path],JSON_PRETTY_PRINT).PHP_EOL;}
elseif($command==='backup') {
    $target=$argv[2]??'';if($target==='')throw new RuntimeException('Destino requerido.');
    database()->exec('VACUUM INTO '.database()->quote($target));echo 'Copia SQLite creada'.PHP_EOL;
} else {fwrite(STDERR,'Comando no reconocido'.PHP_EOL);exit(1);}
