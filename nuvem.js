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
  const lGrava=async on=>{if(!lref)return false;try{await F.setDoc(lref,{ativo:!!on,atualizado:Date.now()});$('cLembOn').checked=!!on;lTxt(on?'Pronto! 🔔 Lembrete ligado: domingo e segunda de manhã.':'Lembrete desligado. Você não vai mais receber esse e-mail.');return true}
    catch(e){$('cLembOn').checked=!on;lTxt('O lembrete ainda não está disponível. Tente de novo mais tarde.');return false}};
  $('cLembOn').onchange=e=>lGrava(e.target.checked);
  /* pergunta uma vez para quem nunca respondeu (sem documento em lembretes/{uid}); espera o tutorial e as janelas fecharem */
  const lPerg=u=>{let n=0;const pn=((u&&u.displayName)||'').trim().split(/\s+/)[0];const nm=pn?pn[0].toLocaleUpperCase('pt-BR')+pn.slice(1).toLocaleLowerCase('pt-BR'):'';const tenta=()=>{if(!lref)return;const dl=$('dLembP');if(dl.open)return;
      if(document.getElementById('tour')||document.getElementById('intro')||document.querySelector('dialog[open]')||!$('instG').hidden){if(++n<400)setTimeout(tenta,1500);return}
      $('lpT').textContent='🔔 '+(nm?nm+', deseja':'Deseja')+' ser lembrado pelo Minhas finanças?';dl.showModal()};setTimeout(tenta,1500)};
  $('lpSim').onclick=async()=>{$('dLembP').close();const ok=await lGrava(true);window.mfToast&&window.mfToast(ok?'Pronto! 🔔 Lembrete ligado: domingo e segunda de manhã.':'O lembrete ainda não está disponível. Tente de novo mais tarde.',5000)};
  $('lpNao').onclick=async()=>{$('dLembP').close();const ok=await lGrava(false);window.mfToast&&window.mfToast(ok?'Tudo bem. Se mudar de ideia, é só ligar em Configurações.':'Não consegui salvar sua resposta agora.',4000)};
  const lAbre=async u=>{lref=F.doc(db,'lembretes',u.uid);$('cLemb').hidden=false;lTxt();
    let sair=false;try{const q=new URLSearchParams(location.search);sair=q.get('lembrete')==='sair';if(sair){q.delete('lembrete');history.replaceState(null,'',location.pathname+(q.toString()?'?'+q:'')+location.hash)}}catch(e){}
    try{const d=await F.getDoc(lref);$('cLembOn').checked=!!(d.exists()&&d.data().ativo);if(!d.exists()&&!sair)lPerg(u)}catch(e){$('cLembOn').checked=false}
    if(sair){const ok=await lGrava(false);window.mfToast&&window.mfToast(ok?'Pronto, você não vai mais receber o lembrete semanal.':'Não consegui desligar o lembrete agora. Tente em Configurações.',5000)}};
  A.getRedirectResult(auth).catch(e=>gmsg('Não consegui entrar: '+e.message));
  A.onAuthStateChanged(auth,async u=>{pronto=false;ref=null;lref=null;$('cLemb').hidden=true;$('nvSair').hidden=!u;
    if(!u){$('gate').hidden=false;$('gateEntrar').disabled=false;let sa=false;try{sa=sessionStorage.getItem('mf-saiu')==='1';sessionStorage.removeItem('mf-saiu')}catch(e){}gmsg(sa?'Você saiu da conta porque ficou 30 minutos sem usar. Toque em Entrar para voltar.':'');return}
    if(navigator.onLine&&window.mfExpirou&&window.mfExpirou()){window.mfSairInativo();return}window.mfAtivo&&window.mfAtivo();
    if(quem&&quem!==u.uid){window.mfLimpar();location.reload();return}quem=u.uid;
    $('gateEntrar').disabled=true;gmsg('Abrindo suas contas...');
    ref=F.doc(db,'usuarios',u.uid);
    try{const d=await F.getDoc(ref);
      if(d.exists()&&d.data().dados){window.mfCarregar(JSON.parse(d.data().dados))}
      else await F.setDoc(ref,{dados:window.mfDados(),atualizado:Date.now()});
      lAbre(u);pronto=true;txt('Conectado como '+(u.email||u.displayName)+'. Seus dados ficam salvos na nuvem.');
      $('gate').hidden=true;window.mfOnbAuto&&window.mfOnbAuto(u.displayName)}
    catch(e){if(!navigator.onLine){pronto=true;txt('Sem internet agora: usando os dados deste aparelho. Eles vão para a nuvem sozinhos quando a internet voltar.');$('gate').hidden=true;window.mfOnbAuto&&window.mfOnbAuto(u.displayName)}
      else{gmsg('Não consegui abrir seus dados: '+e.message);$('gateEntrar').disabled=false}}});
  }catch(e){gmsg('Não consegui carregar o login. Confira a internet e recarregue a página.')}
}
