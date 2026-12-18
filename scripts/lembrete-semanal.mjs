// Lembrete semanal do Minhas finanças.
// Roda no GitHub Actions toda segunda. Lê só quem ligou o lembrete (lembretes/{uid} com ativo = true),
// pega o e-mail da conta Google dessa pessoa e manda um e-mail curtinho pelo Brevo.
// Nunca escreve e-mails nem nomes no registro, porque o repositório é público: só conta quantos.
// Sem as chaves configuradas, ele só avisa e termina sem erro e sem mandar nada.

const SITE = 'https://minhasfinancas.guga-sites.com.br/';
const SAIR = SITE + '?lembrete=sair';
const { FIREBASE_SERVICE_ACCOUNT, BREVO_API_KEY, LEMBRETE_REMETENTE } = process.env;
const MODO = (process.env.MODO || 'teste').trim();

const fim = msg => { console.log(msg); process.exit(0); };

if (!FIREBASE_SERVICE_ACCOUNT) fim('Lembrete desligado: falta a chave do Firebase (FIREBASE_SERVICE_ACCOUNT). Nada foi enviado.');

let conta;
try { conta = JSON.parse(FIREBASE_SERVICE_ACCOUNT); }
catch { fim('Lembrete desligado: a chave do Firebase não é um JSON válido. Nada foi enviado.'); }

const { initializeApp, cert } = await import('firebase-admin/app');
const { getFirestore } = await import('firebase-admin/firestore');
const { getAuth } = await import('firebase-admin/auth');
initializeApp({ credential: cert(conta) });

const snap = await getFirestore().collection('lembretes').where('ativo', '==', true).get();
const pessoas = [];
for (const d of snap.docs) {
  try {
    const u = await getAuth().getUser(d.id);
    if (u.email && u.emailVerified && !u.disabled) pessoas.push({ email: u.email, nome: ((n => n ? n[0].toLocaleUpperCase('pt-BR') + n.slice(1).toLocaleLowerCase('pt-BR') : '')((u.displayName || '').trim().split(/\s+/)[0])) });
  } catch { /* conta apagada: pula */ }
}
console.log(`Lembrete ligado em ${snap.size} conta(s); ${pessoas.length} com e-mail confirmado.`);

if (MODO !== 'enviar') fim('Modo teste: nenhum e-mail foi enviado.');
if (!BREVO_API_KEY || !LEMBRETE_REMETENTE) fim('Lembrete desligado: falta a chave do Brevo ou o e-mail remetente. Nada foi enviado.');

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const html = nome => `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f4f6f5;font-family:Arial,Helvetica,sans-serif;color:#1d2a24">
<div style="max-width:480px;margin:0 auto;padding:24px 16px">
<div style="background:#fff;border-radius:16px;padding:24px">
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 14px"><tr><td style="vertical-align:middle"><img src="${SITE.replace(/\/$/, '')}/icon-192.png" width="40" height="40" alt="" style="display:block;border-radius:10px;border:0"></td><td style="vertical-align:middle;padding-left:10px;font-size:15px;color:#2e7d5b;font-weight:bold">Minhas finanças</td></tr></table>
<h1 style="margin:0 0 12px;font-size:22px">Bora deixar as finanças em dia?</h1>
<p style="margin:0 0 20px;font-size:16px;line-height:1.5">Oi${nome ? ' ' + esc(nome) : ''}! Tire 5 minutinhos hoje para anotar seus gastos da semana e ver quanto ainda sobra no mês.</p>
<a href="${SITE}" style="display:inline-block;background:#2e7d5b;color:#fff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:10px">Abrir Minhas finanças</a>
</div>
<p style="font-size:12px;color:#5c6b64;line-height:1.5;margin:16px 4px 0">Você recebe este e-mail porque ligou o lembrete semanal no Minhas finanças.<br><a href="${SAIR}" style="color:#5c6b64">Não quero mais receber</a></p>
</div></body></html>`;
const texto = nome => `Oi${nome ? ' ' + nome : ''}! Tire 5 minutinhos hoje para anotar seus gastos da semana.\n\nAbrir Minhas finanças: ${SITE}\n\nNão quero mais receber: ${SAIR}`;

let ok = 0, falhou = 0;
for (const p of pessoas) {
  try {
    const r = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: 'Minhas finanças', email: LEMBRETE_REMETENTE },
        to: [{ email: p.email }],
        subject: 'Bora deixar as finanças em dia?',
        htmlContent: html(p.nome),
        textContent: texto(p.nome),
        headers: { 'List-Unsubscribe': `<${SAIR}>` },
        tags: ['lembrete-semanal']
      })
    });
    if (r.ok) ok++; else { falhou++; console.log(`Brevo recusou um envio (código ${r.status}).`); }
  } catch { falhou++; }
  await new Promise(res => setTimeout(res, 150));
}
console.log(`Enviados: ${ok}. Falharam: ${falhou}.`);
