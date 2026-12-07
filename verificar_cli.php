<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli'){exit;}
require __DIR__.'/lib/app.php';
$dir=__DIR__.'/evidencia';
if(!is_dir($dir)){mkdir($dir);}
$cases=[];
function result(bool $public, string $code):array{
 $_GET=['formato'=>'csv','codigo'=>$code]; ob_start(); serve($public); $csv=ob_get_clean();
 $fp=fopen('php://temp','r+'); fwrite($fp,$csv);rewind($fp);$rows=[];while(($r=fgetcsv($fp))!==false){$rows[]=$r;}fclose($fp);return [$rows,$csv];
}
for($i=0;$i<128;$i++){
 $code=sprintf('KL-%03d',$i+1);$flags=sprintf('%07b',$i);$missing=[];
 foreach(array_values(CHECKS) as $j=>$label){if($flags[$j]==='0'){$missing[]=$label;}}
 [$p]=result(true,$code);[$r]=result(false,$code);$decision=$i===127?'Liberar':'Retener';
 if(count($p)!==($i===127?2:1)||count($r)!==2||count($p[0])!==3||$r[1][0]!==$code||$r[1][3]!==$decision||$r[1][4]!==implode(', ',$missing)||($i===127&&$p[1]!==array_slice($r[1],0,3))){throw new RuntimeException($code);}
 $cases[]=['code'=>$code,'producto'=>$r[1][1],'version'=>$r[1][2],'flags'=>$flags,'missing'=>$missing,'publicas'=>count($p)-1,'internas'=>1,'decision'=>$decision];
}
foreach(['catalogo'=>true,'registro'=>false] as $name=>$public){[$rows,$csv]=result($public,'');if(count($rows)!==($public?2:129)){throw new RuntimeException($name);}file_put_contents("$dir/$name.csv",$csv);}
file_put_contents("$dir/casos.json",json_encode($cases,JSON_PRETTY_PRINT|JSON_UNESCAPED_UNICODE));
echo "128 pares conformes".PHP_EOL;
