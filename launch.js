import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const {version}=createRequire(import.meta.url)('../package.json');
const dir=fileURLToPath(new URL('../',import.meta.url));
const open=url=>spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true,stdio:'ignore'}).unref();
const port=Number(process.env.PORT||3000);
const url='http://localhost:'+port;
function launch(onPort){
 const child=spawn(process.execPath,[path.join(dir,'server','index.js')],{
  cwd:dir,stdio:['inherit','pipe','inherit'],env:{...process.env,PORT:String(onPort)}
 });
 let started=false,log='';
 child.stdout.on('data',b=>{
  process.stdout.write(b);
  if(started)return;
  log+=String(b);
  const match=log.match(/The Forgotten .*http:\/\/localhost:(\d+)\r?\n/);
  if(match){started=true;open('http://localhost:'+match[1]);}
 });
 child.on('exit',code=>process.exitCode=code||0);process.on('SIGINT',()=>child.kill());
}
// Never reuse a previous release's process or terminate someone else's session.
let onPort=port;
try{
 const response=await fetch(url+'/health',{redirect:'error',signal:AbortSignal.timeout(1100)});
 onPort=0;
 const info=await response.json();
 if(response.ok&&info.game==='the-forgotten'&&info.version===version){
  open(url);console.log(url);process.exit(0);
 }
}catch(error){
 if(error.name==='TimeoutError')onPort=0;
}
launch(onPort);

