import {DatabaseSync} from 'node:sqlite';
import {readFileSync,statSync} from 'node:fs';
import {relative} from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('..',import.meta.url));
const rel=path=>relative(root,path).replaceAll('\\','/');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const sha=path=>digest(readFileSync(path));
const stable=value=>JSON.stringify(value);
export function snapshot(path,app){
    const db=new DatabaseSync(path,{readOnly:true});
    const queryLog=[];
    const all=(sql,...parameters)=>{queryLog.push({sql,parameters});return db.prepare(sql).all(...parameters);};
    const qi=value=>'"'+value.replaceAll('"','""')+'"';
    try{
        db.exec('PRAGMA query_only=ON; BEGIN');
        const sqlite=all('SELECT sqlite_version() AS version')[0].version;
        const integrity=all('PRAGMA integrity_check');
        const foreignKeys=all('PRAGMA foreign_key_check');
        const schema=all("SELECT type,name,tbl_name,sql FROM sqlite_schema WHERE name NOT LIKE 'sqlite_%' ORDER BY type,name");
        const tables=schema.filter(row=>row.type==='table').map(row=>row.name).sort();
        const tableChecks=tables.map(table=>{
            const columns=all(`PRAGMA table_info(${qi(table)})`);
            const order=columns.filter(column=>column.pk).sort((a,b)=>a.pk-b.pk).map(column=>qi(column.name)).join(',')||'rowid';
            const rows=all(`SELECT * FROM ${qi(table)} ORDER BY ${order}`);
            // The row digest covers every stored column. Password hashes are not written to evidence.
            return {table,count:rows.length,columns:columns.map(column=>column.name),rows_sha256:digest(stable(rows))};
        });
        let references;
        if(app==='chiqui'){
            references={
                products:all('SELECT id,price_cents,stock FROM products ORDER BY id'),
                orders:all('SELECT id,user_id,total_cents,status FROM orders ORDER BY id'),
                order_items:all('SELECT id,order_id,product_id,quantity,price_cents FROM order_items ORDER BY id'),
                totals:all('SELECT (SELECT COALESCE(SUM(total_cents),0) FROM orders) AS order_total_cents,(SELECT COALESCE(SUM(quantity*price_cents),0) FROM order_items) AS item_total_cents,(SELECT COALESCE(SUM(stock),0) FROM products) AS stock_units,(SELECT COALESCE(SUM(stock*price_cents),0) FROM products) AS stock_catalog_value_cents')[0],
                order_reconciliation:all('SELECT o.id,o.total_cents,COALESCE(SUM(i.quantity*i.price_cents),0) AS item_total_cents,o.total_cents-COALESCE(SUM(i.quantity*i.price_cents),0) AS difference_cents FROM orders o LEFT JOIN order_items i ON i.order_id=o.id GROUP BY o.id ORDER BY o.id'),
            };
        }else{
            references={
                accounts:all('SELECT id,role,balance_cents FROM users ORDER BY id'),
                vehicles:all('SELECT id,user_id,plate,category FROM vehicles ORDER BY id'),
                tariffs:all('SELECT id,category,price_cents FROM tariffs ORDER BY id'),
                crossings:all('SELECT id,event_id,vehicle_id,user_id,station,charged_cents FROM crossings ORDER BY id'),
                ledger:all('SELECT id,user_id,amount_cents,kind,reference FROM ledger ORDER BY id'),
                totals:all("SELECT (SELECT COALESCE(SUM(balance_cents),0) FROM users) AS account_balances_cents,(SELECT COALESCE(SUM(amount_cents),0) FROM ledger) AS ledger_net_cents,(SELECT COALESCE(SUM(charged_cents),0) FROM crossings) AS crossing_charges_cents,(SELECT -COALESCE(SUM(amount_cents),0) FROM ledger WHERE kind='paso') AS crossing_debits_cents")[0],
                balance_reconciliation:all('SELECT u.id,u.balance_cents,COALESCE(SUM(l.amount_cents),0) AS ledger_cents,u.balance_cents-COALESCE(SUM(l.amount_cents),0) AS difference_cents FROM users u LEFT JOIN ledger l ON l.user_id=u.id GROUP BY u.id ORDER BY u.id'),
            };
        }
        db.exec('ROLLBACK');
        const logical={schema,table_checks:tableChecks,references};
        return {captured_at:new Date().toISOString(),file:rel(path),sha256:sha(path),bytes:statSync(path).size,opened_read_only:true,sqlite,integrity,foreign_key_exceptions:foreignKeys,schema,table_checks:tableChecks,references,logical_sha256:digest(stable(logical)),queries:queryLog};
    }finally{db.close();}
}

