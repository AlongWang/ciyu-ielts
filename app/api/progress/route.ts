import {getChatGPTUser} from '../../chatgpt-auth'
import {env} from 'cloudflare:workers'
export const dynamic='force-dynamic'
function send(data:unknown,status=200){return Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})}
export async function GET(){
 const user=await getChatGPTUser()
 if(!user)return send({user:null})
 const row=await env.DB!.prepare('SELECT revision,payload FROM progress WHERE owner=?').bind(user.userId).first<{revision:number,payload:string}>()
 return send({user:user.userId,name:user.displayName,rev:row?.revision??0,data:row?JSON.parse(row.payload):null})
}
export async function POST(req:Request){
 const user=await getChatGPTUser()
 if(!user)return send({},401)
 if(req.headers.get('x-island-sync')!=='1'||req.headers.get('sec-fetch-site')==='cross-site')return send({},403)
 const raw=await req.text()
 if(raw.length>500000)return send({},413)
 const body=JSON.parse(raw),{rev,data}=body
 if(body.user!==user.userId)return send({},403)
 if(!Number.isSafeInteger(rev)||rev<0||!Number.isInteger(data?.start)||!Array.isArray(data.schedule)||data.schedule.length!==(data.length??90)+1||data.schedule.length>366||data.schedule.some((a:unknown)=>!Array.isArray(a))||!['tasks','errors','stars','pos'].every(k=>data[k]&&typeof data[k]==='object'))return send({},400)
 const words=data.schedule.flat()
 if(words.length!==3000||new Set(words).size!==3000||!words.every((n:unknown)=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<3000))return send({},400)
 const payload=JSON.stringify(data)
 const stmt=rev===0?env.DB!.prepare('INSERT OR IGNORE INTO progress(owner,revision,payload) VALUES (?,1,?)').bind(user.userId,payload):env.DB!.prepare('UPDATE progress SET revision=revision+1,payload=? WHERE owner=? AND revision=?').bind(payload,user.userId,rev)
 const result=await stmt.run()
 return result.meta.changes===1?send({rev:rev+1}):send({},409)
}
