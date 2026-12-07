<?php
declare(strict_types=1);

// Training defects are explicit branches. The default is the corrected mode.
function vulnerable(): bool { return getenv('LAB_MODE') === 'vulnerable'; }
function database_path(): string {
    return getenv('LAB_DB_PATH') ?: dirname(__DIR__, 3).'/runtime/secure/chiqui.sqlite';
}
function database(): PDO {
    static $db;
    if ($db instanceof PDO) return $db;
    $path = database_path();
    if (!is_dir(dirname($path))) mkdir(dirname($path), 0700, true);
    $db = new PDO('sqlite:'.$path, null, null, [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
    $db->exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
    $db->exec(file_get_contents(dirname(__DIR__).'/database/schema.sql'));
    if ((int)$db->query('SELECT COUNT(*) FROM users')->fetchColumn() === 0) seed($db);
    return $db;
}
function seed(PDO $db): void {
    $db->beginTransaction();
    $stmt=$db->prepare('INSERT INTO users VALUES (?,?,?,?,?)');
    foreach ([[1,'Lucía Demo','lucia@example.test','buyer'],[2,'Mateo Demo','mateo@example.test','buyer'],[3,'Tienda Semilla','tienda@example.test','seller'],[4,'Administración Demo','admin@example.test','admin']] as $u) {
        $stmt->execute([$u[0],$u[1],$u[2],password_hash('Practica-2026!', PASSWORD_DEFAULT),$u[3]]);
    }
    $products=[
        [1,'Taza de cerámica','Hogar','Tierra Taller',6500,18,'cup'],
        [2,'Café de los Yungas','Alimentos','Semilla Local',4800,25,'coffee'],
        [3,'Bolso de algodón','Accesorios','Tierra Taller',9500,12,'bag'],
        [4,'Miel de altura','Alimentos','Semilla Local',4200,20,'honey'],
        [5,'Cuaderno artesanal','Papelería','Tierra Taller',3500,30,'book'],
        [6,'Chocolate amazónico','Alimentos','Semilla Local',2800,40,'chocolate'],
        [7,'Maceta de barro','Hogar','Tierra Taller',5500,15,'plant'],
        [8,'Granola de quinua','Alimentos','Semilla Local',3800,24,'granola'],
        [9,'Vela botánica','Hogar','Tierra Taller',4500,16,'candle'],
        [10,'Infusión andina','Alimentos','Semilla Local',2500,32,'tea'],
        [11,'Estuche textil','Accesorios','Tierra Taller',3200,19,'pouch'],
        [12,'Mermelada de mora','Alimentos','Semilla Local',3000,21,'jam']
    ];
    $stmt=$db->prepare('INSERT INTO products VALUES (?,?,?,?,?,?,?)');
    foreach($products as $p) $stmt->execute($p);
    $db->exec("INSERT INTO orders VALUES (1001,1,11300,'Preparando','2026-12-01T10:00:00Z'),(1002,2,9500,'Entregado','2026-12-02T11:00:00Z');
        INSERT INTO order_items VALUES(1,1001,1,1,6500),(2,1001,2,1,4800),(3,1002,3,1,9500);
        INSERT INTO reviews VALUES(1,2,1,'Una pieza bonita y hecha con mucho cuidado.','2026-12-01T15:00:00Z');");
    $db->commit();
}
function query(string $sql, array $args=[]): array { $s=database()->prepare($sql);$s->execute($args);return $s->fetchAll(); }
function public_user(array $u): array { unset($u['password_hash']);return $u; }
function respond($data, int $status=200): void { http_response_code($status);header('Content-Type: application/json; charset=utf-8');echo json_encode($data,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);exit; }
function fail(string $message,int $status=400): void { respond(['error'=>$message],$status); }
function current_user(): ?array { $id=$_SESSION['uid']??null;return $id ? (query('SELECT * FROM users WHERE id=?',[$id])[0]??null) : null; }
function require_user(): array { $u=current_user();if(!$u)fail('Inicia sesión para continuar.',401);return $u; }
function event(?int $actor,string $action,string $resource): void {
    $s=database()->prepare('INSERT INTO audit_events(actor_id,action,resource,created_at) VALUES(?,?,?,?)');$s->execute([$actor,$action,$resource,gmdate('c')]);
}
function body(): array { $raw=file_get_contents('php://input');$data=json_decode($raw?:'{}',true,32,JSON_THROW_ON_ERROR);if(!is_array($data))fail('Objeto JSON requerido.');return $data; }
function mutation_guard(): void {
    if(!vulnerable() && !hash_equals($_SESSION['csrf'],$_SERVER['HTTP_X_CSRF_TOKEN']??''))fail('Token CSRF inválido.',403);
}
function api(string $path): void {
    $method=$_SERVER['REQUEST_METHOD'];
    if(in_array($method,['POST','PUT','PATCH','DELETE'],true))mutation_guard();
    if($path==='/api/session' && $method==='GET') {
        $u=current_user();respond(['user'=>$u?public_user($u):null,'csrf'=>$_SESSION['csrf'],'mode'=>vulnerable()?'vulnerable':'secure','system'=>'LAB-A']);
    }
    if($path==='/api/health' && $method==='GET')respond(['ok'=>true,'system'=>'LAB-A','database'=>database()->query('PRAGMA integrity_check')->fetchColumn()]);
    if($path==='/api/login' && $method==='POST') {
        $b=body();$email=(string)($b['email']??'');$password=(string)($b['password']??'');
        // CM-01: concatenation permits a local authentication-bypass exercise.
        if(vulnerable())$u=database()->query("SELECT * FROM users WHERE email = '$email'")->fetch()?:null;
        else $u=query('SELECT * FROM users WHERE email=?',[$email])[0]??null;
        $injected=vulnerable() && preg_match('/(?:--|\bor\b)/i',$email);
        if(!$u || (!$injected && !password_verify($password,$u['password_hash']))) {event(null,'login_failed','session');fail('Correo o contraseña incorrectos.',401);}
        session_regenerate_id(true);$_SESSION['uid']=$u['id'];$_SESSION['csrf']=bin2hex(random_bytes(24));event((int)$u['id'],'login','session');respond(['user'=>public_user($u),'csrf'=>$_SESSION['csrf']]);
    }
    if($path==='/api/logout' && $method==='POST') {$_SESSION=[];session_regenerate_id(true);$_SESSION['csrf']=bin2hex(random_bytes(24));respond(['ok'=>true]);}
    if($path==='/api/products' && $method==='GET') {
        $term=(string)($_GET['q']??'');
        // CM-01b: second SQL concatenation surface, restricted to synthetic DB.
        $rows=vulnerable()?database()->query("SELECT * FROM products WHERE name LIKE '%$term%' ORDER BY id")->fetchAll():query('SELECT * FROM products WHERE name LIKE ? ORDER BY id',['%'.$term.'%']);
        respond(['items'=>$rows]);
    }
    if($path==='/api/orders' && $method==='GET') {$u=require_user();respond(['items'=>query('SELECT * FROM orders WHERE user_id=? ORDER BY id DESC',[$u['id']])]);}
    if(preg_match('~^/api/orders/(\d+)$~',$path,$m) && $method==='GET') {
        $u=require_user();$o=query('SELECT o.*,u.name AS customer,u.email FROM orders o JOIN users u ON u.id=o.user_id WHERE o.id=?',[(int)$m[1]])[0]??null;
        if(!$o)fail('Pedido no encontrado.',404);
        // CM-02: object ownership intentionally omitted in vulnerable mode.
        if(!vulnerable() && (int)$o['user_id']!==(int)$u['id'] && $u['role']!=='admin')fail('No puedes consultar este pedido.',403);
        $o['items']=query('SELECT i.*,p.name FROM order_items i JOIN products p ON p.id=i.product_id WHERE i.order_id=?',[$o['id']]);respond($o);
    }
    if($path==='/api/checkout' && $method==='POST') {
        $u=require_user();$b=body();$items=$b['items']??[];
        if(!is_array($items)||count($items)<1||count($items)>20)fail('El carrito no es válido.');
        $db=database();$db->beginTransaction();$total=0;$lines=[];
        try {
            foreach($items as $i) {
                $p=query('SELECT * FROM products WHERE id=?',[(int)($i['id']??0)])[0]??null;$qty=filter_var($i['quantity']??0,FILTER_VALIDATE_INT);
                if(!$p || !$qty || $qty<1 || $qty>20)throw new RuntimeException('Producto o cantidad inválidos.');
                // CM-04: browser-supplied price is trusted in the training branch.
                $price=vulnerable()?(int)($i['price_cents']??$p['price_cents']):(int)$p['price_cents'];
                if($price<0)throw new RuntimeException('Precio inválido.');
                $s=$db->prepare('UPDATE products SET stock=stock-? WHERE id=? AND stock>=?');$s->execute([$qty,$p['id'],$qty]);
                if($s->rowCount()!==1)throw new RuntimeException('Stock insuficiente.');
                $total+=$qty*$price;$lines[]=[$p['id'],$qty,$price];
            }
            $s=$db->prepare('INSERT INTO orders(user_id,total_cents,status,created_at) VALUES(?,?,?,?)');$s->execute([$u['id'],$total,'Confirmado',gmdate('c')]);$id=(int)$db->lastInsertId();
            foreach($lines as $line){$s=$db->prepare('INSERT INTO order_items(order_id,product_id,quantity,price_cents) VALUES(?,?,?,?)');$s->execute([$id,...$line]);}
            event((int)$u['id'],'checkout','order:'.$id);$db->commit();respond(['id'=>$id,'total_cents'=>$total],201);
        } catch(Throwable $e){$db->rollBack();fail($e->getMessage(),409);}
    }
    if($path==='/api/reviews' && $method==='GET') {
        $rows=query('SELECT r.*,u.name FROM reviews r JOIN users u ON u.id=r.user_id ORDER BY r.id DESC');respond(['items'=>$rows,'render_html'=>vulnerable()]);
    }
    if($path==='/api/reviews' && $method==='POST') {
        $u=require_user();$b=body();$text=trim((string)($b['body']??''));if($text===''||strlen($text)>2000)fail('Escribe una reseña de hasta 2000 caracteres.');
        $pid=(int)($b['product_id']??1);if(!query('SELECT id FROM products WHERE id=?',[$pid]))fail('Producto no encontrado.',404);
        $s=database()->prepare('INSERT INTO reviews(user_id,product_id,body,created_at) VALUES(?,?,?,?)');$s->execute([$u['id'],$pid,$text,gmdate('c')]);event((int)$u['id'],'review_created','product:'.$pid);respond(['ok'=>true],201);
    }
    // CM-05: state-changing GET can be triggered by top-level navigation.
    if($path==='/api/profile/email' && $method==='GET') {
        if(!vulnerable())fail('Utiliza PATCH con token CSRF.',405);
        $u=require_user();$email=(string)($_GET['email']??'');if(!filter_var($email,FILTER_VALIDATE_EMAIL))fail('Correo inválido.');
        $s=database()->prepare('UPDATE users SET email=? WHERE id=?');$s->execute([$email,$u['id']]);respond(['ok'=>true]);
    }
    if($path==='/api/profile' && $method==='PATCH') {
        $u=require_user();$b=body();$name=trim((string)($b['name']??$u['name']));$email=(string)($b['email']??$u['email']);
        if(strlen($name)<2||strlen($name)>100||!filter_var($email,FILTER_VALIDATE_EMAIL))fail('Nombre o correo inválidos.');
        $s=database()->prepare('UPDATE users SET name=?,email=? WHERE id=?');$s->execute([$name,$email,$u['id']]);event((int)$u['id'],'profile_updated','user:'.$u['id']);respond(['user'=>public_user(require_user())]);
    }
    if($path==='/api/reports' && $method==='GET') {
        $u=current_user();if(!vulnerable() && (!$u || $u['role']!=='admin'))fail('Acceso de administración requerido.',403);
        respond(['items'=>query('SELECT o.*,u.email FROM orders o JOIN users u ON u.id=o.user_id ORDER BY o.id DESC')]);
    }
    if($path==='/api/debug' && $method==='GET') {
        if(!vulnerable())fail('Ruta no disponible.',404);
        respond(['database'=>'chiqui.sqlite','users'=>query('SELECT id,name,email,role,password_hash FROM users'),'settings'=>['payment'=>'SIMULATED','support_token'=>'SYNTHETIC-NOT-A-SECRET']]);
    }
    if($path==='/api/events' && $method==='GET') {
        $u=require_user();if($u['role']!=='admin')fail('Acceso de administración requerido.',403);respond(['items'=>query('SELECT * FROM audit_events ORDER BY id DESC LIMIT 100')]);
    }
    fail('Recurso no encontrado.',404);
}
