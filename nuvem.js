import {firebaseConfig} from './firebase-config.js';
const $=i=>document.getElementById(i),txt=t=>{$('nvTxt').textContent=t},gmsg=t=>{$('gateMsg').textContent=t};
if(!firebaseConfig.apiKey||firebaseConfig.apiKey.startsWith('COLE')){$('cNuvem').hidden=true;$('gate').hidden=true;window.mfOnbAuto&&window.mfOnbAuto()}
else{
  $('nvEntrar').hidden=true;$('gateEntrar').disabled=true;
  try{
  const V='10.12.2',B='https://www.gstatic.com/firebasejs/'+V+'/';
  const [{initializeApp},A,F]=await Promise.all([import(B+'firebase-app.js'),import(B+'firebase-auth.js'),import(B+'firebase-firestore.js')]);
  const app=initializeApp(firebaseConfig),auth=A.getAuth(app),db=(()=>{try{return F.initializeFirestore(app,{localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})})}catch(e){return F.getFirestore(app)}})(),prov=new A.GoogleAuthProvider();
  prov.setCustomParameters({prompt:'select_account'});
  let ref=null,tm=null,pronto=false,quem=null;
  window.mfNuvem=t=>{if(!ref||!pronto)return;clearTimeout(tm);tm=setTimeout(()=>{F.setDoc(ref,{dados:t,atualizado:Date.now()}).catch(e=>txt('Não consegui salvar na nuvem: '+e.message));window.mfOff&&window.mfOff()},800)};
  /* quando a internet volta, manda o que foi mudado sem internet */
  addEventListener('online',()=>{if(ref&&pronto)window.mfNuvem(window.mfDados())});
  const entrar=()=>{gmsg('Abrindo o Google...');A.signInWithPopup(auth,prov).catch(e=>{if(['auth/popup-blocked','auth/operation-not-supported-in-environment','auth/cancelled-popup-request'].includes(e.code))A.signInWithRedirect(auth,prov);else if(e.code==='auth/popup-closed-by-user')gmsg('Toque em Entrar com Google para continuar.');else gmsg('Não consegui entrar: '+e.message)})};
  $('gateEntrar').onclick=entrar;
  $('nvSair').onclick=async()=>{clearTimeout(tm);if(ref&&pronto)try{await F.setDoc(ref,{dados:window.mfDados(),atualizado:Date.now()})}catch(e){}await A.signOut(auth);window.mfLimpar();location.reload()};
  /* sai sozinho depois de 30 minutos sem uso; salva antes e mostra o aviso na tela de entrar */
  window.mfSairInativo=async()=>{if(!auth.currentUser)return;clearTimeout(tm);if(ref&&pronto)try{await F.setDoc(ref,{dados:window.mfDados(),atualizado:Date.now()})}catch(e){}
    try{sessionStorage.removeItem('mf-intro');sessionStorage.setItem('mf-saiu','1')}catch(e){}await A.signOut(auth);window.mfLimpar();location.reload()};
  /* lembrete semanal por e-mail: fica em lembretes/{uid}, só com "ativo" e "atualizado"; o e-mail vem da conta Google, nunca é digitado */
  const LT='Domingo e segunda de manhã, no seu e-mail. Dá pra desligar quando quiser.';
  let lref=null;const lTxt=t=>{$('cLembTxt').textContent=t||LT};
  const lMostra=on=>{$('cLembOn').checked=!!on;const bt=$('sinoBt');bt.setAttribute('aria-checked',on?'true':'false');bt.setAttribute('aria-label','Lembrete por e-mail '+(on?'ligado':'desligado'));$('sino').classList.toggle('on',!!on)};
  const lGrava=async on=>{if(!lref)return false;try{await F.setDoc(lref,{ativo:!!on,atualizado:Date.now()});lMostra(on);lTxt(on?'Pronto! 🔔 Lembrete ligado: domingo e segunda de manhã.':'Lembrete desligado. Você não vai mais receber esse e-mail.');return true}
    catch(e){lMostra(!on);lTxt('O lembrete ainda não está disponível. Tente de novo mais tarde.');return false}};
  $('cLembOn').onchange=e=>lGrava(e.target.checked);
  $('sinoBt').onclick=async()=>{const on=$('sinoBt').getAttribute('aria-checked')!=='true';const ok=await lGrava(on);window.mfToast&&window.mfToast(ok?(on?'🔔 Lembrete ligado: domingo e segunda de manhã, no seu e-mail.':'Lembrete desligado.'):'O lembrete ainda não está disponível. Tente de novo mais tarde.',4000)};
  const lAbre=async u=>{lref=F.doc(db,'lembretes',u.uid);$('cLemb').hidden=false;$('sino').hidden=false;lTxt();
    let sair=false;try{const q=new URLSearchParams(location.search);sair=q.get('lembrete')==='sair';if(sair){q.delete('lembrete');history.replaceState(null,'',location.pathname+(q.toString()?'?'+q:'')+location.hash)}}catch(e){}
    try{const d=await F.getDoc(lref);lMostra(!!(d.exists()&&d.data().ativo))}catch(e){lMostra(false)}
    if(sair){const ok=await lGrava(false);window.mfToast&&window.mfToast(ok?'Pronto, você não vai mais receber o lembrete semanal.':'Não consegui desligar o lembrete agora. Tente em Configurações.',5000)}};
  /* Notificações no celular. Ficam em notificacoes/{uid} com "ativo", "tokens" (o código de cada aparelho, até 5)
     e "atualizado". Só recebe quem tocou em Ativar e permitiu. Depois de instalar o app, aparece um convite. */
  /* Contas novas (criadas a partir desta data) recebem o aviso de baixar o app e o convite de notificações.
     Quem já tinha conta não vê aviso nenhum: acha as duas opções no botão + e em Configurações.
     Para testar com uma conta antiga: ?notificacoes=teste no endereço ou 5 toques no título "Minhas finanças". */
  const NOVOS_DESDE=Date.parse('2026-12-20T19:00:00-03:00');
  const contaNova=u=>{let t=0,te=false;try{t=Date.parse(u.metadata&&u.metadata.creationTime)||0}catch(e){}try{te=localStorage.getItem('mf-notif-teste')==='1'}catch(e){}return te||t>=NOVOS_DESDE};
  let nref=null,nUser=null,nMsg=null,nNova=false;const nTxt=t=>{$('cNotifTxt').textContent=t};
  const nBotoes=(on,off,te)=>{$('cNotifOn').hidden=!on;$('cNotifOff').hidden=!off;$('cNotifTeste').hidden=!te};
  const ehIOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const instalado=()=>{try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(e){return false}};
  const nSuporta=()=>'Notification' in window&&'serviceWorker' in navigator&&'PushManager' in window;
  const nPrim=()=>{const n=((nUser&&nUser.displayName)||'').trim().split(/\s+/)[0]||'';return n?n[0].toLocaleUpperCase('pt-BR')+n.slice(1).toLocaleLowerCase('pt-BR'):''};
  const nMensagem=async()=>{if(nMsg)return nMsg;const M=await import(B+'firebase-messaging.js');if(!(await M.isSupported()))throw new Error('sem suporte');nMsg={M,m:M.getMessaging(app)};return nMsg};
  const nLer=async()=>{try{const d=await F.getDoc(nref);return d.exists()?d.data():{}}catch(e){return null}};
  const nMostra=async()=>{if(!nref)return;
    if(ehIOS&&!instalado()){nBotoes(0,0,0);nTxt('No iPhone, primeiro coloque o site na Tela de Início: toque em Compartilhar e depois em Adicionar à Tela de Início. Abra pelo ícone novo e volte aqui.');return}
    if(!nSuporta()){nBotoes(0,0,0);nTxt('Este navegador não recebe notificações.');return}
    if(Notification.permission==='denied'){nBotoes(0,0,0);nTxt(ehIOS?'As notificações estão bloqueadas. Para liberar: Ajustes do iPhone > Notificações > Finanças.':'As notificações estão bloqueadas neste navegador. Libere nas configurações do site e recarregue.');return}
    const d=await nLer();if(d===null){nBotoes(0,0,0);nTxt('As notificações ainda não estão disponíveis. Tente de novo mais tarde.');return}
    let tk='';try{tk=localStorage.getItem('mf-notif-token')||''}catch(e){}
    const on=Notification.permission==='granted'&&!!d.ativo&&!!tk&&Array.isArray(d.tokens)&&d.tokens.includes(tk);
    nBotoes(!on,on,on);nConvite(on);$('fNotif').hidden=on;nTxt(on?'Ligadas neste aparelho. Você recebe um lembrete à noite, só se não tiver anotado nada no dia.':'Um lembrete à noite pra anotar os gastos, com o seu nome. Só chega se você ativar aqui.')};
  const nAtivar=async()=>{const b=$('cNotifOn');b.disabled=true;nTxt('Pedindo permissão...');
    try{const p=await Notification.requestPermission();if(p!=='granted'){await nMostra();if(Notification.permission!=='denied')nTxt('Tudo bem, as notificações continuam desligadas.');return false}
      const {M,m}=await nMensagem(),reg=await navigator.serviceWorker.ready;
      const tk=await M.getToken(m,{serviceWorkerRegistration:reg});if(!tk)throw new Error('sem código');
      const d=(await nLer())||{};const tokens=(Array.isArray(d.tokens)?d.tokens.filter(x=>x!==tk):[]).concat(tk).slice(-5);
      await F.setDoc(nref,{ativo:true,tokens,atualizado:Date.now()});try{localStorage.setItem('mf-notif-token',tk)}catch(e){}
      await nMostra();nTxt('Pronto! 📲 Notificações ligadas neste aparelho. Toque em "Mandar uma de teste agora" pra ver como chega.');return true}
    catch(e){await nMostra();nTxt('Não consegui ligar as notificações: '+(e&&e.message||e));return false}
    finally{b.disabled=false}};
  $('cNotifOn').onclick=()=>nAtivar();
  /* opção do botão +: no iPhone pelo navegador, primeiro ensina a instalar; nos outros, liga direto */
  window.mfAtivarNotif=async()=>{if(ehIOS&&!instalado()){window.mfGuiaInst&&window.mfGuiaInst();window.mfToast&&window.mfToast('No iPhone, primeiro coloque o app na Tela de Início e abra por ele. Depois toque de novo em Ativar notificações.',6000);return}
    const ok=await nAtivar();window.mfToast&&window.mfToast(ok?'🔔 Pronto! Você vai receber o lembrete à noite.':$('cNotifTxt').textContent,5000)};
  $('cNotifOff').onclick=async()=>{const b=$('cNotifOff');b.disabled=true;
    try{let tk='';try{tk=localStorage.getItem('mf-notif-token')||''}catch(e){}
      const d=(await nLer())||{};const tokens=(Array.isArray(d.tokens)?d.tokens:[]).filter(x=>x!==tk);
      await F.setDoc(nref,{ativo:tokens.length>0,tokens,atualizado:Date.now()});try{localStorage.removeItem('mf-notif-token')}catch(e){}
      try{const {M,m}=await nMensagem();await M.deleteToken(m)}catch(e){}
      await nMostra();nTxt('Notificações desligadas neste aparelho.')}
    catch(e){nTxt('Não consegui desligar agora: '+(e&&e.message||e))}finally{b.disabled=false}};
  /* teste feito pelo próprio aparelho: mostra como a notificação aparece, sem passar pelo servidor */
  $('cNotifTeste').onclick=async()=>{try{const reg=await navigator.serviceWorker.ready,n=nPrim();
    await reg.showNotification((n?n+', s':'S')+'eus gastos tão se sentindo esquecidos 💸',{body:'Isto é um teste. Toque pra abrir o Minhas finanças.',icon:'icon-192.png',badge:'icon-192.png',tag:'mf-teste',data:{url:'./'}});
    nTxt('Mandei! Se não apareceu, confira em Ajustes > Notificações > Finanças.')}catch(e){nTxt('Não consegui mostrar a notificação: '+(e&&e.message||e))}};
  const nAbre=u=>{nUser=u;nNova=contaNova(u);nref=F.doc(db,'notificacoes',u.uid);$('cNotif').hidden=false;$('fNotif').hidden=false;nMostra()};
  /* convite: só no app instalado, só se ainda não ligou neste aparelho; "Agora não" esconde por 7 dias */
  const nConvite=on=>{let ate=0;try{ate=+(localStorage.getItem('mf-notif-ate')||0)}catch(e){}
    $('notifB').hidden=!(nNova&&instalado()&&!on&&Notification.permission!=='denied'&&Date.now()>ate&&$('instB').hidden)};
  $('notifBNao').onclick=()=>{$('notifB').hidden=true;try{localStorage.setItem('mf-notif-ate',String(Date.now()+7*864e5))}catch(e){}};
  $('notifBOk').onclick=async()=>{$('notifB').hidden=true;const ok=await nAtivar();window.mfToast&&window.mfToast(ok?'🔔 Pronto! Você vai receber o lembrete à noite.':$('cNotifTxt').textContent,5000)};
  A.getRedirectResult(auth).catch(e=>gmsg('Não consegui entrar: '+e.message));
  A.onAuthStateChanged(auth,async u=>{pronto=false;window.mfContaNova=false;ref=null;lref=null;nref=null;$('cLemb').hidden=true;$('cNotif').hidden=true;$('notifB').hidden=true;$('fNotif').hidden=true;$('sino').hidden=true;$('nvSair').hidden=!u;
    if(!u){$('gate').hidden=false;$('gateEntrar').disabled=false;let sa=false;try{sa=sessionStorage.getItem('mf-saiu')==='1';sessionStorage.removeItem('mf-saiu')}catch(e){}gmsg(sa?'Você saiu da conta porque ficou 30 minutos sem usar. Toque em Entrar para voltar.':'');return}
    if(navigator.onLine&&window.mfExpirou&&window.mfExpirou()){window.mfSairInativo();return}window.mfContaNova=contaNova(u);window.mfAtivo&&window.mfAtivo();
    if(quem&&quem!==u.uid){window.mfLimpar();location.reload();return}quem=u.uid;
    $('gateEntrar').disabled=true;gmsg('Abrindo suas contas...');
    ref=F.doc(db,'usuarios',u.uid);
    try{const d=await F.getDoc(ref);
      if(d.exists()&&d.data().dados){window.mfCarregar(JSON.parse(d.data().dados))}
      else await F.setDoc(ref,{dados:window.mfDados(),atualizado:Date.now()});
      lAbre(u);nAbre(u);pronto=true;txt('Conectado como '+(u.email||u.displayName)+'. Seus dados ficam salvos na nuvem.');
      $('gate').hidden=true;window.mfOnbAuto&&window.mfOnbAuto(u.displayName)}
    catch(e){if(!navigator.onLine){pronto=true;txt('Sem internet agora: usando os dados deste aparelho. Eles vão para a nuvem sozinhos quando a internet voltar.');$('gate').hidden=true;window.mfOnbAuto&&window.mfOnbAuto(u.displayName)}
      else{gmsg('Não consegui abrir seus dados: '+e.message);$('gateEntrar').disabled=false}}});
  }catch(e){gmsg('Não consegui carregar o login. Confira a internet e recarregue a página.')}
}
