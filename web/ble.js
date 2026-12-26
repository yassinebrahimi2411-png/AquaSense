const SVC='7a1e0001-5c3b-4f0e-9a51-a9a5e5a50001', CMD=SVC.replace('0001-','0002-'), RES=SVC.replace('0001-','0003-');
let dev, cmd, seq=0, buf='', waiting={};
const say=x=>$('#blestate').textContent=x;
async function connect(){
  if(!navigator.bluetooth)return say('Web Bluetooth is not available in this browser. Use Chrome or Edge.');
  try{
    dev=await navigator.bluetooth.requestDevice({filters:[{services:[SVC]}]});
    say('Connecting…');
    dev.ongattserverdisconnected=()=>{cmd=null;say('Disconnected')};
    const svc=await (await dev.gatt.connect()).getPrimaryService(SVC);
    const res=await svc.getCharacteristic(RES); buf='';
    res.addEventListener('characteristicvaluechanged',e=>{
      buf+=new TextDecoder().decode(e.target.value);
      let i; while((i=buf.indexOf('\n'))>=0){const line=buf.slice(0,i);buf=buf.slice(i+1);try{const m=JSON.parse(line);waiting[m.id]?.(m)}catch{}}
    });
    await res.startNotifications(); cmd=await svc.getCharacteristic(CMD);
    await send('PING'); say('Connected: '+dev.name);
  }catch(e){dev?.gatt.disconnect();say('Bluetooth: '+e.message)}
}
async function send(name){
  if(!cmd)throw new Error('Not connected');
  const id=++seq, reply=new Promise((ok,no)=>{const timer=setTimeout(()=>no(new Error('Timeout')),5000);waiting[id]=m=>{clearTimeout(timer);m.ok?ok(m):no(new Error(m.error))}});
  await cmd.writeValueWithResponse(new TextEncoder().encode(id+':'+name));
  return reply;
}
$('#bconnect').onclick=connect;
$('#bdis').onclick=()=>dev?.gatt.disconnect();
$('#braw').onclick=async()=>{try{const m=await send('READ_RAW');$('#raw').textContent='Raw channels (not a concentration): '+m.raw.join(', ')}catch(e){$('#raw').textContent=e.message}};
