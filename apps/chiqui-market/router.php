<?php
declare(strict_types=1);
require __DIR__.'/src/app.php';
if(getenv('VERCEL') || getenv('NODE_ENV')==='production') {http_response_code(503);exit('Laboratorio exclusivamente local.');}
if(vulnerable() && getenv('LAB_ALLOW_VULNERABLE')!=='1') {http_response_code(503);exit('Activación explícita del laboratorio requerida.');}
$peer=$_SERVER['REMOTE_ADDR']??'';$host=$_SERVER['HTTP_HOST']??'';
if(!preg_match('/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/D',$host) || (getenv('LAB_CONTAINER')!=='1' && !in_array($peer,['127.0.0.1','::1'],true))) {http_response_code(403);exit('Solo acceso local.');}
header('Cache-Control: no-store');header('X-Lab-System: LAB-A');
if(!vulnerable()) {
    header('X-Content-Type-Options: nosniff');header('Referrer-Policy: no-referrer');
    header("Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
    header('X-Frame-Options: DENY');
}
session_name('chiqui_session');
$sessionDir=dirname(database_path()).'/sessions';if(!is_dir($sessionDir))mkdir($sessionDir,0700,true);session_save_path($sessionDir);
session_set_cookie_params(['httponly'=>true,'samesite'=>vulnerable()?'Lax':'Strict','path'=>'/']);session_start();$_SESSION['csrf']??=bin2hex(random_bytes(24));
$path=parse_url($_SERVER['REQUEST_URI'],PHP_URL_PATH)?:'/';
try {
    if(str_starts_with($path,'/api/'))api($path);
    $root=realpath(__DIR__.'/public');$file=realpath($root.($path==='/'?'/index.html':$path));
    if(!$file || !is_file($file) || !str_starts_with($file,$root.DIRECTORY_SEPARATOR)) {http_response_code(404);exit('Recurso no encontrado.');}
    $types=['html'=>'text/html; charset=utf-8','css'=>'text/css; charset=utf-8','js'=>'text/javascript; charset=utf-8','svg'=>'image/svg+xml'];
    $ext=pathinfo($file,PATHINFO_EXTENSION);if(!isset($types[$ext])){http_response_code(404);exit;}
    header('Content-Type: '.$types[$ext]);readfile($file);
}catch(JsonException $e){fail('JSON inválido.');}
catch(Throwable $e){respond(['error'=>vulnerable()?$e->getMessage():'No se pudo completar la operación.'],500);}
