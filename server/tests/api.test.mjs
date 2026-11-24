// Tests de bout en bout de l'API bancaire (4 fonctionnalités + sécurité).
// À lancer contre un serveur démarré sur une base de TEST, par ex. :
//   DATABASE_URL=postgresql://postgres:***@localhost:5432/atb_bank_test PORT=5055 node index.js
//   API_URL=http://localhost:5055/api node tests/api.test.mjs
// La base de test doit être neuve (données de démonstration d'origine).
import assert from 'node:assert/strict';

const API = process.env.API_URL || 'http://localhost:5055/api';
let passed = 0;
let failed = 0;

async function call(method, path, { token, body } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`  ✔ ${name}`);
  } catch (err) {
    failed += 1;
    console.log(`  ✘ ${name}\n      ${err.message}`);
  }
}

async function login(email, password, account_id) {
  const r = await call('POST', '/auth/login', { body: { email, password, account_id } });
  assert.equal(r.status, 200, `login ${email} → ${r.status} ${JSON.stringify(r.data)}`);
  return r.data;
}

const AMINE = ['amine.client.atb@gmail.com', 'Client@2026'];
const SARA = ['sara.client.atb@gmail.com', 'Client@2026'];
const ADMIN = ['admin.atb.tunisie@gmail.com', 'Admin@2026'];
const SARA_RIB = 'TN59123456789012345';

const balanceOf = async (token) => (await call('GET', '/client/overview', { token })).data.account.balance;

console.log(`API : ${API}\n`);

let amine = await login(...AMINE);
const sara = await login(...SARA);
const admin = await login(...ADMIN);

console.log('Sécurité');
await test('un ancien jeton forgé (atb-admin-3) est refusé', async () => {
  const r = await call('GET', '/admin/requests', { token: 'atb-admin-3' });
  assert.equal(r.status, 401);
});
await test('un jeton modifié (signature invalide) est refusé', async () => {
  const [payload] = admin.token.split('.');
  const r = await call('GET', '/auth/me', { token: `${payload}.AAAA` });
  assert.equal(r.status, 401);
});
await test('un client ne peut pas accéder aux demandes admin', async () => {
  const r = await call('GET', '/admin/requests', { token: amine.token });
  assert.equal(r.status, 403);
});
await test('un client ne peut pas décider une demande', async () => {
  const r = await call('POST', '/admin/requests/transfer/1/decision', {
    token: amine.token,
    body: { decision: 'approve' },
  });
  assert.equal(r.status, 403);
});
await test('les mots de passe ne sont jamais renvoyés', async () => {
  const r = await call('GET', '/admin/users', { token: admin.token });
  assert.ok(r.data.every((u) => !('password' in u) && !('password_hash' in u)));
});

console.log('\n1. Blocage / déblocage de carte');
await test('le blocage direct est interdit au client (403)', async () => {
  const r = await call('POST', '/client/card/toggle', { token: amine.token });
  assert.equal(r.status, 403);
  const card = await call('GET', '/client/card', { token: amine.token });
  assert.equal(card.data.status, 'active');
});
let blockReq;
await test('le client envoie une demande de blocage (en attente)', async () => {
  const r = await call('POST', '/client/card/requests', {
    token: amine.token,
    body: { action: 'block', reason: 'carte perdue' },
  });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.equal(r.data.status, 'en_attente');
  blockReq = r.data;
});
await test('la carte reste active tant que l’admin n’a pas décidé', async () => {
  const card = await call('GET', '/client/card', { token: amine.token });
  assert.equal(card.data.status, 'active');
});
await test('une seconde demande en attente est refusée (409)', async () => {
  const r = await call('POST', '/client/card/requests', { token: amine.token, body: { action: 'block' } });
  assert.equal(r.status, 409);
});
await test('l’admin reçoit une notification et voit la demande avec client + carte', async () => {
  const n = await call('GET', '/admin/notifications', { token: admin.token });
  assert.ok(n.data.some((x) => /blocage de carte/i.test(x.title)));
  const list = await call('GET', '/admin/requests', { token: admin.token });
  const req = list.data.card_requests.find((x) => x.id === blockReq.id);
  assert.equal(req.full_name, 'Amine Ben Salah');
  assert.ok(req.number_masked && req.card_status === 'active');
  assert.ok(list.data.counts.cards >= 1);
});
await test('approbation admin → carte bloquée, date + admin enregistrés', async () => {
  const r = await call('POST', `/admin/requests/card/${blockReq.id}/decision`, {
    token: admin.token,
    body: { decision: 'approve' },
  });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.status, 'approuvee');
  assert.ok(r.data.decided_at && r.data.admin_id);
  const card = await call('GET', '/client/card', { token: amine.token });
  assert.equal(card.data.status, 'bloquee');
});
await test('une demande déjà traitée ne peut pas être re-décidée (409)', async () => {
  const r = await call('POST', `/admin/requests/card/${blockReq.id}/decision`, {
    token: admin.token,
    body: { decision: 'reject' },
  });
  assert.equal(r.status, 409);
});
await test('le client est notifié de la décision', async () => {
  const n = await call('GET', '/client/notifications', { token: amine.token });
  assert.ok(n.data.some((x) => /blocage approuvée/i.test(x.title)));
});
await test('demande de déblocage refusée → la carte reste bloquée', async () => {
  const r = await call('POST', '/client/card/requests', { token: amine.token, body: { action: 'unblock' } });
  assert.equal(r.status, 201);
  const d = await call('POST', `/admin/requests/card/${r.data.id}/decision`, {
    token: admin.token,
    body: { decision: 'reject', reason: 'vérification en cours' },
  });
  assert.equal(d.data.status, 'refusee');
  assert.equal((await call('GET', '/client/card', { token: amine.token })).data.status, 'bloquee');
});
await test('demande de déblocage approuvée → la carte redevient active', async () => {
  const r = await call('POST', '/client/card/requests', { token: amine.token, body: { action: 'unblock' } });
  await call('POST', `/admin/requests/card/${r.data.id}/decision`, {
    token: admin.token,
    body: { decision: 'approve' },
  });
  assert.equal((await call('GET', '/client/card', { token: amine.token })).data.status, 'active');
});

console.log('\n2. Compte Courant pour un client Épargne');
await test('Amine (Épargne seulement) est éligible', async () => {
  const r = await call('GET', '/client/account-request/eligibility', { token: amine.token });
  assert.equal(r.data.eligible, true);
  assert.equal(r.data.profile.email, AMINE[0]);
});
await test('Sara (déjà un compte Courant) n’est pas éligible et ne peut pas forcer la demande', async () => {
  const e = await call('GET', '/client/account-request/eligibility', { token: sara.token });
  assert.equal(e.data.eligible, false);
  const r = await call('POST', '/client/account-requests', {
    token: sara.token,
    body: { card_type: 'Carte ATB Classic', profession: 'Ingénieure', monthly_income: 2500, address: '12 rue de Sfax', accept_terms: true },
  });
  assert.ok(r.status === 403 || r.status === 409, `status ${r.status}`);
});
const accountPayload = {
  card_type: 'Carte ATB Gold',
  profession: 'Comptable',
  monthly_income: 2200,
  address: '5 avenue Habib Bourguiba, Tunis',
  purpose: 'domiciliation du salaire',
  accept_terms: true,
};
let accReq;
await test('le client envoie sa demande (sans nouvelle inscription)', async () => {
  const r = await call('POST', '/client/account-requests', { token: amine.token, body: accountPayload });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  accReq = r.data;
});
await test('un refus sans motif est rejeté (400), avec motif il est conservé', async () => {
  const bad = await call('POST', `/admin/requests/account/${accReq.id}/decision`, {
    token: admin.token,
    body: { decision: 'reject' },
  });
  assert.equal(bad.status, 400);
  const ok = await call('POST', `/admin/requests/account/${accReq.id}/decision`, {
    token: admin.token,
    body: { decision: 'reject', reason: 'justificatif de revenu manquant' },
  });
  assert.equal(ok.data.status, 'refusee');
  const mine = await call('GET', '/client/requests', { token: amine.token });
  const kept = mine.data.account_requests.find((x) => x.id === accReq.id);
  assert.equal(kept.decision_reason, 'justificatif de revenu manquant');
});
let courantId;
await test('nouvelle demande approuvée → compte Courant + carte créés et liés au même profil', async () => {
  const r = await call('POST', '/client/account-requests', { token: amine.token, body: accountPayload });
  assert.equal(r.status, 201);
  const d = await call('POST', `/admin/requests/account/${r.data.id}/decision`, {
    token: admin.token,
    body: { decision: 'approve' },
  });
  assert.equal(d.status, 200, JSON.stringify(d.data));
  assert.equal(d.data.account.account_type, 'Compte Courant');
  assert.equal(d.data.card.label, 'Carte ATB Gold');
  courantId = d.data.account.id;
  const accs = await call('GET', '/client/accounts', { token: amine.token });
  assert.equal(accs.data.accounts.length, 2);
  const users = await call('GET', '/admin/users', { token: admin.token });
  assert.equal(users.data.filter((u) => u.email === AMINE[0]).length, 1, 'un seul utilisateur');
});
await test('le client est notifié et n’est plus éligible', async () => {
  const n = await call('GET', '/client/notifications', { token: amine.token });
  assert.ok(n.data.some((x) => x.title === 'Compte Courant ouvert'));
  const e = await call('GET', '/client/account-request/eligibility', { token: amine.token });
  assert.equal(e.data.eligible, false);
});

console.log('\n4. Changement de compte et reconnexion');
let amineCourant;
await test('reconnexion avec le compte choisi → session sur le compte Courant', async () => {
  amineCourant = await login(...AMINE, courantId);
  assert.equal(amineCourant.user.active_account_id, courantId);
  const ov = await call('GET', '/client/overview', { token: amineCourant.token });
  assert.equal(ov.data.account.account_type, 'Compte Courant');
  assert.equal(ov.data.card.label, 'Carte ATB Gold');
});
await test('un compte d’un autre client n’est jamais accordé (repli sur son propre compte)', async () => {
  const saraAccounts = await call('GET', '/client/accounts', { token: sara.token });
  const foreignId = saraAccounts.data.accounts[0].id;
  const s = await login(...AMINE, foreignId);
  assert.notEqual(s.user.active_account_id, foreignId);
  const ov = await call('GET', '/client/overview', { token: s.token });
  assert.notEqual(ov.data.account.id, foreignId);
  assert.equal(ov.data.user.email, AMINE[0]);
});
await test('la déconnexion ferme réellement la session (ancien jeton refusé)', async () => {
  const s = await login(...AMINE);
  assert.equal((await call('POST', '/auth/logout', { token: s.token })).status, 200);
  assert.equal((await call('GET', '/auth/me', { token: s.token })).status, 401);
});

console.log('\n3. Virements validés par l’administration');
amine = await login(...AMINE); // session neuve (compte Épargne par défaut)
const saraBefore = await balanceOf(sara.token);
let tr;
await test('la demande est enregistrée « en attente » sans aucun débit', async () => {
  const before = await balanceOf(amine.token);
  const r = await call('POST', '/client/transfer', {
    token: amine.token,
    body: { beneficiary_name: 'Sara Trabelsi', beneficiary_rib: SARA_RIB, amount: 100.5, motif: 'remboursement' },
  });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.equal(r.data.transfer.status, 'en_attente');
  tr = r.data.transfer;
  assert.equal(await balanceOf(amine.token), before);
  assert.equal(await balanceOf(sara.token), saraBefore);
});
await test('le compte source d’un autre client est refusé (403)', async () => {
  const saraAccounts = await call('GET', '/client/accounts', { token: sara.token });
  const r = await call('POST', '/client/transfer', {
    token: amine.token,
    body: {
      source_account_id: saraAccounts.data.accounts[0].id,
      beneficiary_name: 'Moi',
      beneficiary_rib: 'TN59955399597655674',
      amount: 10,
    },
  });
  assert.equal(r.status, 403);
});
await test('montant supérieur au solde disponible refusé (400)', async () => {
  const r = await call('POST', '/client/transfer', {
    token: amine.token,
    body: { beneficiary_name: 'X', beneficiary_rib: SARA_RIB, amount: 99999999 },
  });
  assert.equal(r.status, 400);
});
await test('RIB invalide refusé (400)', async () => {
  const r = await call('POST', '/client/transfer', {
    token: amine.token,
    body: { beneficiary_name: 'X', beneficiary_rib: 'abc', amount: 5 },
  });
  assert.equal(r.status, 400);
});
await test('l’admin voit client, compte source, bénéficiaire, RIB, montant, date, motif', async () => {
  const list = await call('GET', '/admin/requests', { token: admin.token });
  const r = list.data.transfer_requests.find((x) => x.id === tr.id);
  assert.equal(r.full_name, 'Amine Ben Salah');
  assert.ok(r.source_account_number && r.beneficiary_name && r.beneficiary_rib && r.created_at);
  assert.equal(r.amount, 100.5);
  assert.equal(r.motif, 'remboursement');
  const n = await call('GET', '/admin/notifications', { token: admin.token });
  assert.ok(n.data.some((x) => x.title === 'Nouveau virement à valider'));
});
await test('double clic admin : une seule exécution (200 + 409)', async () => {
  const before = await balanceOf(amine.token);
  const results = await Promise.all(
    [1, 2, 3].map(() =>
      call('POST', `/admin/requests/transfer/${tr.id}/decision`, {
        token: admin.token,
        body: { decision: 'approve' },
      })
    )
  );
  const ok = results.filter((r) => r.status === 200);
  const conflict = results.filter((r) => r.status === 409);
  assert.equal(ok.length, 1, JSON.stringify(results.map((r) => r.status)));
  assert.equal(conflict.length, 2);
  assert.equal(ok[0].data.status, 'executee');
  assert.equal(Number((before - 100.5).toFixed(3)), await balanceOf(amine.token));
  assert.equal(Number((saraBefore + 100.5).toFixed(3)), await balanceOf(sara.token));
});
await test('transaction enregistrée des deux côtés + notifications', async () => {
  const a = await call('GET', '/client/transactions', { token: amine.token });
  assert.ok(a.data.some((t) => t.type === 'virement_envoye' && t.amount === -100.5));
  const s = await call('GET', '/client/transactions', { token: sara.token });
  assert.ok(s.data.some((t) => t.type === 'virement_recu' && t.amount === 100.5));
  const na = await call('GET', '/client/notifications', { token: amine.token });
  assert.ok(na.data.some((x) => x.title === 'Virement exécuté'));
  const ns = await call('GET', '/client/notifications', { token: sara.token });
  assert.ok(ns.data.some((x) => x.title === 'Virement reçu'));
});
await test('virement refusé : aucun transfert, statut « refusee » + motif, client informé', async () => {
  const before = await balanceOf(amine.token);
  const r = await call('POST', '/client/transfer', {
    token: amine.token,
    body: { beneficiary_name: 'STEG Tunisie', beneficiary_rib: 'TN5900000000000000001', amount: 40 },
  });
  const d = await call('POST', `/admin/requests/transfer/${r.data.transfer.id}/decision`, {
    token: admin.token,
    body: { decision: 'reject', reason: 'bénéficiaire non vérifié' },
  });
  assert.equal(d.data.status, 'refusee');
  assert.equal(d.data.decision_reason, 'bénéficiaire non vérifié');
  assert.equal(await balanceOf(amine.token), before);
  const n = await call('GET', '/client/notifications', { token: amine.token });
  assert.ok(n.data.some((x) => x.title === 'Virement refusé'));
});
await test('solde insuffisant au moment de l’approbation → refus d’exécution (409)', async () => {
  const bal = await balanceOf(amine.token);
  const r = await call('POST', '/client/transfer', {
    token: amine.token,
    body: { beneficiary_name: 'Sara Trabelsi', beneficiary_rib: SARA_RIB, amount: bal },
  });
  assert.equal(r.status, 201);
  // L'admin vide le compte entre-temps (modification de solde).
  const users = await call('GET', '/admin/users', { token: admin.token });
  const amineId = users.data.find((u) => u.email === AMINE[0]).id;
  await call('PUT', `/admin/users/${amineId}`, { token: admin.token, body: { balance: 0 } });
  const d = await call('POST', `/admin/requests/transfer/${r.data.transfer.id}/decision`, {
    token: admin.token,
    body: { decision: 'approve' },
  });
  assert.equal(d.status, 409);
  const after = await call('GET', '/admin/requests', { token: admin.token });
  assert.equal(after.data.transfer_requests.find((x) => x.id === r.data.transfer.id).status, 'en_attente');
});

console.log(`\n${passed} réussi(s), ${failed} échoué(s)`);
process.exitCode = failed ? 1 : 0;
