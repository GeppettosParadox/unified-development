// Disposable local HTTP test; fake identity only, not production auth.
import http from 'node:http';
import assert from 'node:assert/strict';
const rows=[{id:1,owner:7,name:"A",internal:"private"}];
let writes=0;
const respond=(res,status,body)=>{res.writeHead(status,{"content-type":status>=400?"application/problem+json":"application/json"});res.end(JSON.stringify(body));};
const fail=(res,status,title)=>respond(res,status,{type:"about:blank",title,status});
const handler=async(req,res)=>{
 if(req.method!=="POST"||req.url!=="/item")return fail(res,404,"Not found");
 if(req.headers.authorization!=="Bearer lab-user-7"&&req.headers.authorization!=="Bearer lab-user-8")return fail(res,401,"Unauthorized");
 if(req.headers["content-type"]!=="application/json")return fail(res,415,"Unsupported media type");
 let bytes=0, chunks=[];
 for await(const c of req){bytes+=c.length;if(bytes<=128)chunks.push(c);}
 if(bytes>128)return fail(res,413,"Payload too large");
 let body;try{body=JSON.parse(Buffer.concat(chunks).toString("utf8"));}catch{return fail(res,400,"Invalid JSON");}
 if(body===null||typeof body!=="object"||Array.isArray(body)||Object.keys(body).length!==1||!Object.hasOwn(body,"id")||!Number.isSafeInteger(body.id)||body.id<1)return fail(res,422,"Invalid contract");
 const row=rows.find(r=>r.id===body.id);
 if(!row)return fail(res,404,"Not found");
 const actor=req.headers.authorization==="Bearer lab-user-7"?7:8;
 if(row.owner!==actor)return fail(res,403,"Forbidden");
 // In a real service use authorization/business logic separately, no write in read.
 return respond(res,200,{id:row.id,name:row.name});
};
const server=http.createServer((req,res)=>handler(req,res).catch(()=>fail(res,500,"Internal error")));
await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
try{
 const url="http://127.0.0.1:"+server.address().port+"/item";
 const req=(body,auth="Bearer lab-user-7",type="application/json")=>fetch(url,{method:"POST",headers:{authorization:auth,"content-type":type},body});
 const cases=[
 ["valid",'{"id":1}',"Bearer lab-user-7","application/json",200],
 ["unauthenticated",'{"id":1}',"","application/json",401],
 ["unauthorized valid shape",'{"id":1}',"Bearer lab-user-8","application/json",403],
 ["wrong content type",'{"id":1}',"Bearer lab-user-7","text/plain",415],
 ["oversized",' '.repeat(129),"Bearer lab-user-7","application/json",413],
 ["malformed",'{',"Bearer lab-user-7","application/json",400],
 ["wrong type",'{"id":"1"}',"Bearer lab-user-7","application/json",422],
 ["extra internal property",'{"id":1,"internal":"x"}',"Bearer lab-user-7","application/json",422],
 ["not found",'{"id":2}',"Bearer lab-user-7","application/json",404]
 ];
 for(const [name,body,auth,type,expected] of cases){const r=await req(body,auth,type);assert.equal(r.status,expected,name);const payload=await r.json();if(expected===200){assert.deepEqual(payload,{id:1,name:"A"});assert.ok(!Object.hasOwn(payload,"internal"));}else{assert.equal(payload.status,expected);assert.equal(r.headers.get("content-type"),"application/problem+json");}console.log("PASS",name,expected);}
 assert.equal(writes,0);
 console.log("PASS",cases.length,"HTTP boundary cases");
}finally{await new Promise(resolve=>server.close(resolve));}
