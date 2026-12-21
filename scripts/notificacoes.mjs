// Notificações no celular do Minhas finanças (estilo Duolingo).
// Roda no GitHub Actions. Lê só quem ligou as notificações no site (notificacoes/{uid} com ativo = true)
// e manda pelo Firebase Cloud Messaging, com o primeiro nome da pessoa.
// MODO "teste": manda SÓ para a conta cujo e-mail está no secret NOTIF_TESTE_EMAIL. Sem esse secret, não manda nada.
// MODO "enviar": manda para todo mundo que ligou, menos quem já mexeu no site hoje (horário de Brasília).
// MODO "mensagem": manda o TEXTO escrito à mão para todo mundo que ligou, uma vez.
// Nunca escreve e-mails, nomes ou códigos de aparelho no registro, porque o repositório é público: só conta quantos.

const { FIREBASE_SERVICE_ACCOUNT, NOTIF_TESTE_EMAIL } = process.env;
const MODO = (process.env.MODO || 'teste').trim();
const TEXTO = (process.env.TEXTO || '').trim().slice(0, 120);
const fim = msg => { console.log(msg); process.exit(0); };

if (!FIREBASE_SERVICE_ACCOUNT) fim('Notificações desligadas: falta a chave do Firebase (FIREBASE_SERVICE_ACCOUNT). Nada foi enviado.');
if (MODO === 'teste' && !(NOTIF_TESTE_EMAIL || '').trim()) fim('Modo teste: falta o secret NOTIF_TESTE_EMAIL com o seu e-mail. Nada foi enviado.');
if (!['teste', 'enviar', 'mensagem', 'contar'].includes(MODO)) fim('Modo desconhecido. Nada foi enviado.');
if (MODO === 'mensagem' && !TEXTO) fim('Modo mensagem: faltou o texto. Nada foi enviado.');

let conta;
try { conta = JSON.parse(FIREBASE_SERVICE_ACCOUNT); }
catch { fim('Notificações desligadas: a chave do Firebase não é um JSON válido. Nada foi enviado.'); }

const { initializeApp, cert } = await import('firebase-admin/app');
const { getFirestore } = await import('firebase-admin/firestore');
const { getAuth } = await import('firebase-admin/auth');
const { getMessaging } = await import('firebase-admin/messaging');
initializeApp({ credential: cert(conta) });
const db = getFirestore();

const FRASES = [
  n => `${n ? n + ', s' : 'S'}eus gastos tão se sentindo esquecidos 💸`,
  n => `Psiu${n ? ', ' + n : ''}! Aquele cafezinho de hoje não vai se anotar sozinho ☕`,
  n => `Seu dinheiro perguntou de você${n ? ', ' + n : ''} 👀`,
  n => `Eu vi aquele Pix${n ? ', ' + n : ''}. Bora anotar? 📲`,
  n => `${n ? n + ', o' : 'O'} boleto não esquece de você. Não esquece dele 😅`,
  n => `1 minutinho agora${n ? ', ' + n : ''}, e o fim do mês agradece 🧾`,
  n => `${n ? n + ', h' : 'H'}oje ainda não teve nenhum gasto anotado. Milagre ou esquecimento? 🤔`
];
// Cada envio tem uma tag própria: com a mesma tag, o iPhone troca a notificação anterior sem avisar.
const CORPO = 'Toque pra anotar os gastos de hoje no Minhas finanças.';
const primeiro = s => { const n = (s || '').trim().split(/\s+/)[0] || ''; return n ? n[0].toLocaleUpperCase('pt-BR') + n.slice(1).toLocaleLowerCase('pt-BR') : ''; };

// Começo de hoje no horário de Brasília (UTC-3, sem horário de verão).
const agora = new Date(), br = new Date(agora.getTime() - 3 * 3600e3);
const inicioHoje = Date.UTC(br.getUTCFullYear(), br.getUTCMonth(), br.getUTCDate()) + 3 * 3600e3;

// Horário exato: quem chama às 8h, 12h e 19h é um agendador de fora (ex.: cron-job.org) e o agendamento do GitHub
// fica de reserva, porque costuma atrasar. Cada horário só sai uma vez por dia: o primeiro a rodar grava envios/{dia-hora}
// e quem chegar depois (até 4 horas depois) não manda de novo.
if (MODO === 'enviar') {
  const h = br.getUTCHours() + br.getUTCMinutes() / 60;
  const slot = [19, 12, 8].find(x => h >= x - 0.25 && h < x + 4);
  if (slot === undefined) fim('Fora dos horários de envio (8h, 12h e 19h). Nada foi enviado.');
  const dia = br.toISOString().slice(0, 10);
  try { await db.collection('envios').doc(`${dia}-${slot}h`).create({ em: Date.now() }); }
  catch { fim(`O envio das ${slot}h de hoje já saiu. Nada foi enviado de novo.`); }
}
const snap = await db.collection('notificacoes').where('ativo', '==', true).get();
if (MODO === 'contar') {
  let ap = 0; for (const d of snap.docs) ap += Array.isArray(d.data().tokens) ? d.data().tokens.length : 0;
  // Só números: quantas contas existem no login e quantas entraram nos últimos 30 dias. Nenhum e-mail vai pro registro.
  let total = 0, ativos30 = 0, salvos = 0, token;
  const limite = Date.now() - 30 * 864e5;
  try {
    do {
      const r = await getAuth().listUsers(1000, token);
      for (const u of r.users) {
        total++;
        const ult = Math.max(Date.parse(u.metadata.lastSignInTime || 0) || 0, Date.parse(u.metadata.lastRefreshTime || 0) || 0);
        if (ult >= limite) ativos30++;
      }
      token = r.pageToken;
    } while (token);
  } catch (e) { console.log('Não consegui listar as contas do login: ' + (e && e.code || 'erro')); }
  try { salvos = (await db.collection('usuarios').count().get()).data().count; } catch {}
  fim(`Modo contar: ${total} conta(s) no login, ${ativos30} usaram nos últimos 30 dias, ${salvos} com dados salvos. ${snap.size} conta(s) com notificação ligada, ${ap} aparelho(s). Nada foi enviado.`);
}
let pessoas = 0, aparelhos = 0, ok = 0, falhou = 0, pulou = 0, removidos = 0;
const alvo = (NOTIF_TESTE_EMAIL || '').trim().toLowerCase();

for (const d of snap.docs) {
  const tokens = Array.isArray(d.data().tokens) ? d.data().tokens.filter(t => typeof t === 'string' && t) : [];
  if (!tokens.length) continue;
  let u;
  try { u = await getAuth().getUser(d.id); } catch { continue; }
  if (u.disabled) continue;
  if (MODO === 'teste' && (u.email || '').toLowerCase() !== alvo) continue;
  if (MODO === 'enviar') {
    try { const x = await db.collection('usuarios').doc(d.id).get(); if (x.exists && (x.data().atualizado || 0) >= inicioHoje) { pulou++; continue; } } catch {}
  }
  pessoas++;
  const frase = MODO === 'mensagem' ? TEXTO : FRASES[Math.floor(Math.random() * FRASES.length)](primeiro(u.displayName));
  const ruins = [];
  for (const token of tokens) {
    aparelhos++;
    try {
      await getMessaging().send({
        token,
        data: { titulo: frase, corpo: MODO === 'teste' ? 'Teste do servidor: chegou! ' + CORPO : MODO === 'mensagem' ? 'Toque pra abrir o Minhas finanças.' : CORPO, url: './', tag: 'mf-' + MODO + '-' + Date.now() },
        webpush: { headers: { Urgency: 'high', TTL: '43200' } }
      });
      ok++;
    } catch (e) {
      falhou++;
      const c = e && e.code || '';
      if (c === 'messaging/registration-token-not-registered' || c === 'messaging/invalid-registration-token') ruins.push(token);
      else console.log(`Um envio falhou (${c || 'erro'}): ${(e && e.message || '').slice(0, 160)}`);
    }
  }
  if (ruins.length) {
    const resto = tokens.filter(t => !ruins.includes(t));
    removidos += ruins.length;
    await db.collection('notificacoes').doc(d.id).set({ ativo: resto.length > 0, tokens: resto, atualizado: Date.now() });
  }
}
console.log(`Modo ${MODO}: ${snap.size} conta(s) com notificação ligada; mandei para ${pessoas} pessoa(s), ${aparelhos} aparelho(s). Enviados: ${ok}. Falharam: ${falhou}. Pulados (já anotaram hoje): ${pulou}. Aparelhos antigos removidos: ${removidos}.`);
