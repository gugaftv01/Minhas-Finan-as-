import {firebaseConfig} from './firebase-config.js';
const $=i=>document.getElementById(i),txt=t=>{$('nvTxt').textContent=t},gmsg=t=>{$('gateMsg').textContent=t};
if(!firebaseConfig.apiKey||firebaseConfig.apiKey.startsWith('COLE')){$('cNuvem').hidden=true;$('gate').hidden=true;window.mfOnbAuto&&window.mfOnbAuto()}
else{
  $('nvEntrar').hidden=true;$('gateEntrar').disabled=true;
  try{
  const V='10.12.2',B='https://www.gstatic.com/firebasejs/'+V+'/';
  const [{initializeApp},A,F]=await Promise.all([import(B+'firebase-app.js'),import(B+'firebase-auth.js'),import(B+'firebase-firestore.js')]);
  const app=initializeApp(firebaseConfig),auth=A.getAuth(app),db=F.getFirestore(app),prov=new A.GoogleAuthProvider();
  prov.setCustomParameters({prompt:'select_account'});
  let ref=null,tm=null,pronto=false,quem=null;
  window.mfNuvem=t=>{if(!ref||!pronto)return;clearTimeout(tm);tm=setTimeout(()=>F.setDoc(ref,{dados:t,atualizado:Date.now()}).catch(e=>txt('Não consegui salvar na nuvem: '+e.message)),800)};
  const entrar=()=>{gmsg('Abrindo o Google...');A.signInWithPopup(auth,prov).catch(e=>{if(['auth/popup-blocked','auth/operation-not-supported-in-environment','auth/cancelled-popup-request'].includes(e.code))A.signInWithRedirect(auth,prov);else if(e.code==='auth/popup-closed-by-user')gmsg('Toque em Entrar com Google para continuar.');else gmsg('Não consegui entrar: '+e.message)})};
  $('gateEntrar').onclick=entrar;
  $('nvSair').onclick=async()=>{clearTimeout(tm);if(ref&&pronto)try{await F.setDoc(ref,{dados:window.mfDados(),atualizado:Date.now()})}catch(e){}await A.signOut(auth);window.mfLimpar();location.reload()};
  A.getRedirectResult(auth).catch(e=>gmsg('Não consegui entrar: '+e.message));
  A.onAuthStateChanged(auth,async u=>{pronto=false;ref=null;$('nvSair').hidden=!u;
    if(!u){$('gate').hidden=false;$('gateEntrar').disabled=false;gmsg('');return}
    if(quem&&quem!==u.uid){window.mfLimpar();location.reload();return}quem=u.uid;
    $('gateEntrar').disabled=true;gmsg('Abrindo suas contas...');
    ref=F.doc(db,'usuarios',u.uid);
    try{const d=await F.getDoc(ref);
      if(d.exists()&&d.data().dados){window.mfCarregar(JSON.parse(d.data().dados))}
      else await F.setDoc(ref,{dados:window.mfDados(),atualizado:Date.now()});
      pronto=true;txt('Conectado como '+(u.email||u.displayName)+'. Seus dados ficam salvos na nuvem.');
      $('gate').hidden=true;window.mfOnbAuto&&window.mfOnbAuto(u.displayName)}
    catch(e){gmsg('Não consegui abrir seus dados: '+e.message);$('gateEntrar').disabled=false}});
  }catch(e){gmsg('Não consegui carregar o login. Confira a internet e recarregue a página.')}
}
