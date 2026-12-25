// Łączy telefony bez kont: zaszyfrowany stan gry krąży przez publiczne serwery MQTT.
// Klucz jest tylko w linku do gry (część po #), więc serwery nie widzą imion ani wyników.
window.KalSync=(()=>{
  const BROKERS=window.KAL_BROKERS||['wss://broker.hivemq.com:8884/mqtt','wss://broker.emqx.io:8084/mqtt'];
  const enc=new TextEncoder(),dec=new TextDecoder();
  const rand=n=>crypto.getRandomValues(new Uint8Array(n));
  const sha=t=>crypto.subtle.digest('SHA-256',enc.encode(t));
  const newRoom=()=>[...rand(20)].map(b=>'abcdefghijklmnopqrstuvwxyz012345'[b&31]).join('');
  const open=async room=>{
    const topic='kalambury/'+[...new Uint8Array(await sha('topic:'+room))].slice(0,16).map(b=>b.toString(16).padStart(2,'0')).join('');
    const key=await crypto.subtle.importKey('raw',await sha('key:'+room),'AES-GCM',false,['encrypt','decrypt']);
    const up=topic+'/up';let hear=null;
    let latest=null,mine=null,packed=null,listen=null,closed=false,answered=false;
    const seal=async o=>{const iv=rand(12),ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(o)))),u=new Uint8Array(12+ct.length);u.set(iv);u.set(ct,12);return mqtt.Buffer?mqtt.Buffer.from(u):u};
    const emit=()=>listen?.({exists:!!latest,data:()=>latest||undefined,metadata:{fromCache:false}});
    const pub=c=>new Promise((ok,no)=>{if(!packed||!c.connected)return no();const t=setTimeout(no,4000);c.publish(topic,packed,{qos:1,retain:true},e=>{clearTimeout(t);e?no():ok()})});
    const all=BROKERS.map(url=>{
      const c=mqtt.connect(url,{clientId:'kal-'+newRoom(),clean:true,keepalive:30,reconnectPeriod:2000,connectTimeout:8000,queueQoSZero:false});
      c.on('error',()=>{});
      c.on('connect',()=>c.subscribe([topic,up],{qos:1},e=>{if(e||closed)return;
        // najpierw sprawdź, czy ktoś nie zmienił stanu, gdy nas nie było; dopiero potem ponów swój
        setTimeout(()=>{if(!closed&&mine&&latest?.at===mine.at)pub(c).catch(()=>{})},800);
        // zapamiętany stan przychodzi zaraz po subskrypcji; cisza oznacza, że gry jeszcze nie ma
        setTimeout(()=>{if(!closed&&!answered){answered=true;emit()}},1500)}));
      c.on('message',async(where,m)=>{try{
        const u=new Uint8Array(m),d=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12)},key,u.slice(12))));
        if(where===up){if(!closed)hear?.(d);return}
        if(closed||!(d.at>(latest?.at||0)))return;latest=d;answered=true;emit()}catch{}});
      return c});
    // prowadzący odnawia stan, gdyby serwer go zgubił
    const beat=setInterval(()=>{if(mine&&latest?.at===mine.at)all.forEach(c=>pub(c).catch(()=>{}))},20000);
    // po dłuższym uśpieniu telefonu stare połączenie bywa martwe, choć wygląda na żywe: zestaw je od nowa
    let slept=0;
    const wake=()=>{if(document.hidden){slept=Date.now();return}
      const long=slept&&Date.now()-slept>5000;slept=0;
      all.forEach(c=>{if(long)c.end(true,{},()=>{if(!closed)c.reconnect()});else if(!c.connected)c.reconnect()})};
    document.addEventListener('visibilitychange',wake);
    return{
      doc:()=>({
        set:async d=>{mine={...d,at:Math.max(d.at,(latest?.at||0)+1)};latest=mine;
          packed=await seal(mine);
          try{await Promise.any(all.map(pub))}catch{throw{code:'unavailable'}}},
        // wiadomość z telefonu do prowadzącego, bez zapamiętywania na serwerze
        say:async o=>{const m=await seal(o);all.forEach(c=>{if(c.connected)c.publish(up,m,{qos:1})})},
        onSay:f=>{hear=f},
        onSnapshot:f=>{listen=f;if(answered)emit()}}),
      close:()=>{closed=true;clearInterval(beat);document.removeEventListener('visibilitychange',wake);all.forEach(c=>c.end(true))}};
  };
  return{newRoom,open};
})();
