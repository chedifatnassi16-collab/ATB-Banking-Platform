// Couche bancaire — PostgreSQL.
// Les fonctions historiques gardent leur nom et la forme de leurs réponses ;
// elles sont désormais asynchrones et persistées en base.
import crypto from 'node:crypto';
import { query, withTransaction } from './db.js';
import { createToken, verifyToken, hashPassword, verifyPassword } from './auth.js';
import {
  associationRules,
  ruleLegend,
  ruleInterpretation,
  activityByType,
  monthlyOps,
} from './data/banking.js';

const resetTokens = new Map();

// ---------------------------------------------------------------------------
// Utilitaires
// ---------------------------------------------------------------------------

export function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    role: row.role,
    full_name: row.full_name,
    phone: row.phone || '',
    city: row.city || '',
  };
}

const isSavings = (type) => /pargne/i.test(String(type || ''));
const isCurrent = (type) => /courant/i.test(String(type || ''));

const ACCOUNT_COLS =
  'id, user_id, account_type, account_number, rib, balance, currency, status, created_at';
const CARD_COLS =
  'id, user_id, account_id, label, number_masked, expiry, status, type, created_at';
const NOTIF_COLS = 'id, user_id, title, message, category, read, created_at';

function generateTempPassword() {
  const part = Math.random().toString(36).slice(-6).toUpperCase();
  return `ATB-${part}-26`;
}

function randomDigits(n) {
  let out = '';
  while (out.length < n) out += crypto.randomInt(0, 10);
  return out;
}

async function generateAccountIdentifiers(db) {
  for (let i = 0; i < 10; i += 1) {
    const accountNumber = `TN${randomDigits(11)}`;
    const rib = `TN59${randomDigits(15)}`;
    const { rowCount } = await db.query(
      'SELECT 1 FROM accounts WHERE account_number = $1 OR rib = $2',
      [accountNumber, rib]
    );
    if (rowCount === 0) return { accountNumber, rib };
  }
  throw httpError(500, 'Impossible de générer un numéro de compte unique.');
}

function cardExpiry(yearsAhead = 4) {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = String((d.getFullYear() + yearsAhead) % 100).padStart(2, '0');
  return `${mm}/${yy}`;
}

export function normalizeRib(rib) {
  return String(rib || '').replace(/\s+/g, '').toUpperCase();
}

async function notify(db, userId, title, message, category = 'info') {
  await db.query(
    'INSERT INTO notifications (user_id, title, message, category) VALUES ($1,$2,$3,$4)',
    [userId, title, message, category]
  );
}

async function notifyAdmins(db, title, message, category = 'demande') {
  await db.query(
    `INSERT INTO notifications (user_id, title, message, category)
     SELECT id, $1, $2, $3 FROM users WHERE role = 'admin'`,
    [title, message, category]
  );
}

const money = (v) => `${Number(v).toFixed(3)} TND`;

// ---------------------------------------------------------------------------
// Authentification & sessions
// ---------------------------------------------------------------------------

async function defaultAccountId(db, userId) {
  const { rows } = await db.query(
    'SELECT id FROM accounts WHERE user_id = $1 ORDER BY id ASC LIMIT 1',
    [userId]
  );
  return rows[0]?.id ?? null;
}

async function ownedAccountId(db, userId, accountId) {
  if (!accountId) return null;
  const { rows } = await db.query('SELECT id FROM accounts WHERE id = $1 AND user_id = $2', [
    Number(accountId),
    userId,
  ]);
  return rows[0]?.id ?? null;
}

async function issueSession(db, userRow, accountId) {
  const acc =
    userRow.role === 'client'
      ? (await ownedAccountId(db, userRow.id, accountId)) ?? (await defaultAccountId(db, userRow.id))
      : null;
  return {
    token: createToken({ uid: userRow.id, role: userRow.role, acc, ver: userRow.token_version }),
    user: { ...publicUser(userRow), active_account_id: acc },
  };
}

/**
 * Connexion. `accountId` (optionnel) = compte choisi avant la reconnexion :
 * il n'est retenu que s'il appartient bien à cet utilisateur.
 */
export async function login(email, password, accountId = null) {
  const { rows } = await query('SELECT * FROM users WHERE LOWER(email) = LOWER($1)', [
    String(email || ''),
  ]);
  const user = rows[0];
  if (!user || !verifyPassword(password, user.password_hash)) return null;
  return issueSession({ query }, user, accountId);
}

/** Ferme toutes les sessions de l'utilisateur (le jeton actuel devient invalide). */
export async function logout(userId) {
  await query('UPDATE users SET token_version = token_version + 1 WHERE id = $1', [userId]);
  return { ok: true };
}

export async function getUserFromToken(authHeader) {
  if (!authHeader?.startsWith('Bearer ')) return null;
  const data = verifyToken(authHeader.slice(7));
  if (!data) return null;
  const { rows } = await query('SELECT * FROM users WHERE id = $1', [data.uid]);
  const user = rows[0];
  if (!user || user.role !== data.role || user.token_version !== data.ver) return null;
  let active = null;
  if (user.role === 'client') {
    active =
      (await ownedAccountId({ query }, user.id, data.acc)) ??
      (await defaultAccountId({ query }, user.id));
  }
  return { ...publicUser(user), active_account_id: active };
}

export async function registerClient(payload = {}) {
  const {
    full_name,
    email,
    password,
    phone,
    city,
    account_type,
    card_number,
    card_expiry,
    card_type,
  } = payload;

  if (!full_name || !email || !password) {
    throw new Error('Nom, email et mot de passe sont requis.');
  }
  if (String(password).length < 6) {
    throw new Error('Mot de passe : minimum 6 caractères.');
  }
  if (await findUserByEmail(email)) {
    throw new Error('Cet email est déjà utilisé.');
  }

  const digits = String(card_number || '').replace(/\D/g, '');
  if (digits.length < 12) {
    throw new Error('Numéro de carte invalide (12 chiffres minimum).');
  }
  if (!card_expiry || !/^\d{2}\/\d{2}$/.test(String(card_expiry))) {
    throw new Error('Date d’expiration invalide (format MM/AA).');
  }

  return withTransaction(async (db) => {
    const { rows } = await db.query(
      `INSERT INTO users (email, password_hash, role, full_name, phone, city)
       VALUES ($1,$2,'client',$3,$4,$5) RETURNING *`,
      [String(email).toLowerCase(), hashPassword(password), String(full_name), phone || '', city || 'Tunis']
    );
    const user = rows[0];
    const ids = await generateAccountIdentifiers(db);
    const { rows: acc } = await db.query(
      `INSERT INTO accounts (user_id, account_type, account_number, rib, balance)
       VALUES ($1,$2,$3,$4,100) RETURNING id`,
      [user.id, account_type || 'Compte Courant', ids.accountNumber, ids.rib]
    );
    await db.query(
      `INSERT INTO cards (user_id, account_id, label, number_masked, expiry, status, type)
       VALUES ($1,$2,$3,$4,$5,'active','Débit')`,
      [user.id, acc[0].id, card_type || 'Carte ATB Classic', `**** **** **** ${digits.slice(-4)}`, String(card_expiry)]
    );
    await notify(db, user.id, 'Bienvenue à ATB', 'Votre compte et votre carte ont été créés avec succès.');
    return issueSession(db, user, acc[0].id);
  });
}

export async function findUserByEmail(email) {
  const { rows } = await query('SELECT * FROM users WHERE LOWER(email) = LOWER($1)', [
    String(email || ''),
  ]);
  return rows[0] ? publicUser(rows[0]) : null;
}

export async function createPasswordReset(email) {
  const user = await findUserByEmail(email);
  if (!user) return null;

  const tempPassword = generateTempPassword();
  const token = `reset-${user.id}-${Date.now().toString(36)}`;
  await query('UPDATE users SET password_hash = $1 WHERE id = $2', [hashPassword(tempPassword), user.id]);
  resetTokens.set(token, {
    userId: user.id,
    expiresAt: Date.now() + 1000 * 60 * 30,
  });

  return { user, tempPassword, token };
}

export async function resetPasswordWithToken(token, newPassword) {
  const entry = resetTokens.get(token);
  if (!entry || entry.expiresAt < Date.now()) {
    throw new Error('Lien de réinitialisation invalide ou expiré.');
  }
  if (!newPassword || String(newPassword).length < 6) {
    throw new Error('Le mot de passe doit contenir au moins 6 caractères.');
  }
  const { rows } = await query('UPDATE users SET password_hash = $1 WHERE id = $2 RETURNING *', [
    hashPassword(newPassword),
    entry.userId,
  ]);
  if (!rows[0]) throw new Error('Utilisateur introuvable.');
  resetTokens.delete(token);
  return publicUser(rows[0]);
}

export async function updatePassword(userId, currentPassword, newPassword) {
  const { rows } = await query('SELECT * FROM users WHERE id = $1', [userId]);
  const user = rows[0];
  if (!user || !verifyPassword(currentPassword, user.password_hash)) {
    throw new Error('Mot de passe actuel incorrect.');
  }
  if (!newPassword || String(newPassword).length < 6) {
    throw new Error('Le nouveau mot de passe doit contenir au moins 6 caractères.');
  }
  const { rows: updated } = await query(
    'UPDATE users SET password_hash = $1 WHERE id = $2 RETURNING *',
    [hashPassword(newPassword), userId]
  );
  return publicUser(updated[0]);
}

// ---------------------------------------------------------------------------
// Espace client — lecture
// ---------------------------------------------------------------------------

export async function getAccountsByUser(userId) {
  const { rows } = await query(
    `SELECT ${ACCOUNT_COLS} FROM accounts WHERE user_id = $1 ORDER BY id ASC`,
    [userId]
  );
  return rows;
}

/** Compte actif de la session (ou le premier compte du client). */
export async function getAccountByUser(userId, accountId = null) {
  if (accountId) {
    const { rows } = await query(
      `SELECT ${ACCOUNT_COLS} FROM accounts WHERE id = $1 AND user_id = $2`,
      [accountId, userId]
    );
    if (rows[0]) return rows[0];
  }
  const { rows } = await query(
    `SELECT ${ACCOUNT_COLS} FROM accounts WHERE user_id = $1 ORDER BY id ASC LIMIT 1`,
    [userId]
  );
  return rows[0] || null;
}

/** Carte liée au compte actif (ou la première carte du client). */
export async function getCardByUser(userId, accountId = null) {
  if (accountId) {
    const { rows } = await query(
      `SELECT ${CARD_COLS} FROM cards WHERE user_id = $1 AND account_id = $2 ORDER BY id ASC LIMIT 1`,
      [userId, accountId]
    );
    if (rows[0]) return rows[0];
  }
  const { rows } = await query(
    `SELECT ${CARD_COLS} FROM cards WHERE user_id = $1 ORDER BY id ASC LIMIT 1`,
    [userId]
  );
  return rows[0] || null;
}

/** Ancien blocage direct : désormais interdit au client (demande obligatoire). */
export async function toggleCardStatus() {
  throw httpError(
    403,
    'Le blocage / déblocage direct n’est plus autorisé. Envoyez une demande à l’administration.'
  );
}

export async function getTransactionsByUser(userId, accountId = null) {
  const { rows } = accountId
    ? await query(
        `SELECT id, user_id, account_id, type, label, description, amount, created_at
         FROM transactions WHERE user_id = $1 AND account_id = $2 ORDER BY created_at DESC, id DESC`,
        [userId, accountId]
      )
    : await query(
        `SELECT id, user_id, account_id, type, label, description, amount, created_at
         FROM transactions WHERE user_id = $1 ORDER BY created_at DESC, id DESC`,
        [userId]
      );
  return rows;
}

export async function getLoansByUser(userId) {
  const { rows } = await query(
    `SELECT id, user_id, product, amount, remaining, rate, status,
            TO_CHAR(next_payment, 'YYYY-MM-DD') AS next_payment
     FROM loans WHERE user_id = $1 ORDER BY id ASC`,
    [userId]
  );
  return rows;
}

export async function requestLoan(userId, { product, amount }) {
  return withTransaction(async (db) => {
    const { rows } = await db.query(
      `INSERT INTO loan_requests (user_id, product, amount) VALUES ($1,$2,$3)
       RETURNING id, user_id, product, amount, status, created_at`,
      [userId, product || 'Crédit personnel', Number(amount) || 0]
    );
    const req = rows[0];
    await notify(db, userId, 'Demande de prêt', `Votre demande « ${req.product} » est en cours d’étude.`);
    return req;
  });
}

export async function getNotificationsByUser(userId) {
  const { rows } = await query(
    `SELECT ${NOTIF_COLS} FROM notifications WHERE user_id = $1 ORDER BY created_at DESC, id DESC`,
    [userId]
  );
  return rows;
}

export async function markNotificationsRead(userId) {
  await query('UPDATE notifications SET read = TRUE WHERE user_id = $1', [userId]);
  return getNotificationsByUser(userId);
}

// ---------------------------------------------------------------------------
// 1. Demandes de blocage / déblocage de carte
// ---------------------------------------------------------------------------

export async function createCardRequest(userId, activeAccountId, { action, reason } = {}) {
  if (!['block', 'unblock'].includes(action)) throw httpError(400, 'Action invalide.');

  return withTransaction(async (db) => {
    const card = await getCardForUpdate(db, userId, activeAccountId);
    if (!card) throw httpError(404, 'Carte introuvable.');
    if (action === 'block' && card.status !== 'active') {
      throw httpError(400, 'Votre carte est déjà bloquée.');
    }
    if (action === 'unblock' && card.status !== 'bloquee') {
      throw httpError(400, 'Votre carte est déjà active.');
    }
    const { rowCount } = await db.query(
      "SELECT 1 FROM card_requests WHERE card_id = $1 AND status = 'en_attente'",
      [card.id]
    );
    if (rowCount > 0) throw httpError(409, 'Une demande est déjà en attente pour cette carte.');

    const { rows } = await db.query(
      `INSERT INTO card_requests (user_id, card_id, action, reason)
       VALUES ($1,$2,$3,$4) RETURNING *`,
      [userId, card.id, action, String(reason || '').slice(0, 500)]
    );
    const label = action === 'block' ? 'blocage' : 'déblocage';
    const { rows: u } = await db.query('SELECT full_name FROM users WHERE id = $1', [userId]);
    await notify(
      db,
      userId,
      `Demande de ${label} envoyée`,
      `Votre demande de ${label} de la carte ${card.number_masked} est en attente de validation.`,
      'demande'
    );
    await notifyAdmins(
      db,
      `Nouvelle demande de ${label} de carte`,
      `${u[0].full_name} demande le ${label} de la carte ${card.number_masked}.`
    );
    return rows[0];
  });
}

async function getCardForUpdate(db, userId, accountId) {
  const byAccount = accountId
    ? await db.query(
        `SELECT ${CARD_COLS} FROM cards WHERE user_id = $1 AND account_id = $2 ORDER BY id LIMIT 1 FOR UPDATE`,
        [userId, accountId]
      )
    : { rows: [] };
  if (byAccount.rows[0]) return byAccount.rows[0];
  const { rows } = await db.query(
    `SELECT ${CARD_COLS} FROM cards WHERE user_id = $1 ORDER BY id LIMIT 1 FOR UPDATE`,
    [userId]
  );
  return rows[0] || null;
}

// ---------------------------------------------------------------------------
// 2. Demande de compte Courant + carte (client ayant uniquement un Épargne)
// ---------------------------------------------------------------------------

export async function getAccountRequestEligibility(userId) {
  const { rows: users } = await query('SELECT * FROM users WHERE id = $1', [userId]);
  const accounts = await getAccountsByUser(userId);
  const savings = accounts.find((a) => isSavings(a.account_type)) || null;
  const hasCurrent = accounts.some((a) => isCurrent(a.account_type));
  const { rows: pending } = await query(
    "SELECT * FROM account_requests WHERE user_id = $1 AND status = 'en_attente' LIMIT 1",
    [userId]
  );

  let reason = null;
  if (!savings) reason = 'Cette demande est réservée aux clients possédant un compte Épargne.';
  else if (hasCurrent) reason = 'Vous possédez déjà un compte Courant.';
  else if (pending[0]) reason = 'Une demande d’ouverture de compte Courant est déjà en attente.';

  return {
    eligible: !reason,
    reason,
    profile: publicUser(users[0]),
    savings_account: savings,
    pending_request: pending[0] || null,
  };
}

const CARD_TYPES = ['Carte ATB Classic', 'Carte ATB Gold', 'Carte E-Pay'];

export async function createAccountRequest(userId, payload = {}) {
  const card_type = String(payload.card_type || '');
  const profession = String(payload.profession || '').trim();
  const address = String(payload.address || '').trim();
  const purpose = String(payload.purpose || '').trim();
  const monthly_income = Number(payload.monthly_income);

  if (!CARD_TYPES.includes(card_type)) throw httpError(400, 'Type de carte invalide.');
  if (profession.length < 2) throw httpError(400, 'Profession requise.');
  if (address.length < 5) throw httpError(400, 'Adresse complète requise.');
  if (!Number.isFinite(monthly_income) || monthly_income < 0) {
    throw httpError(400, 'Revenu mensuel invalide.');
  }
  if (!payload.accept_terms) throw httpError(400, 'Vous devez accepter les conditions.');

  return withTransaction(async (db) => {
    // Verrou sur les comptes du client pour une vérification cohérente.
    const { rows: accounts } = await db.query(
      `SELECT ${ACCOUNT_COLS} FROM accounts WHERE user_id = $1 ORDER BY id FOR UPDATE`,
      [userId]
    );
    const savings = accounts.find((a) => isSavings(a.account_type));
    if (!savings) throw httpError(403, 'Cette demande est réservée aux clients possédant un compte Épargne.');
    if (accounts.some((a) => isCurrent(a.account_type))) {
      throw httpError(409, 'Vous possédez déjà un compte Courant.');
    }
    const { rowCount } = await db.query(
      "SELECT 1 FROM account_requests WHERE user_id = $1 AND status = 'en_attente'",
      [userId]
    );
    if (rowCount > 0) throw httpError(409, 'Une demande est déjà en attente.');

    const { rows } = await db.query(
      `INSERT INTO account_requests
         (user_id, savings_account_id, card_type, profession, monthly_income, address, purpose)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [userId, savings.id, card_type, profession.slice(0, 120), monthly_income, address.slice(0, 300), purpose.slice(0, 500)]
    );
    const { rows: u } = await db.query('SELECT full_name FROM users WHERE id = $1', [userId]);
    await notify(
      db,
      userId,
      'Demande de compte Courant envoyée',
      'Votre demande d’ouverture de compte Courant et de carte est en attente de validation.',
      'demande'
    );
    await notifyAdmins(
      db,
      'Nouvelle demande de compte Courant',
      `${u[0].full_name} demande l’ouverture d’un compte Courant avec une ${card_type}.`
    );
    return rows[0];
  });
}

// ---------------------------------------------------------------------------
// 3. Virements soumis à validation
// ---------------------------------------------------------------------------

/** Ancienne fonction : crée désormais une demande « en attente de validation ». */
export async function createTransfer(userId, activeAccountId, body = {}) {
  const beneficiaryName = String(body.beneficiary_name || body.beneficiary || '').trim();
  const rib = normalizeRib(body.beneficiary_rib);
  const motif = String(body.motif || '').trim().slice(0, 300);
  const value = Number(body.amount);
  const sourceId = Number(body.source_account_id || activeAccountId);

  if (beneficiaryName.length < 2) throw httpError(400, 'Nom du bénéficiaire requis.');
  if (!/^TN\d{10,24}$/.test(rib)) throw httpError(400, 'RIB du bénéficiaire invalide (format TN59…).');
  if (!Number.isFinite(value) || value <= 0) throw httpError(400, 'Montant invalide.');
  if (Math.abs(Math.round(value * 1000) - value * 1000) > 1e-6) {
    throw httpError(400, 'Montant : 3 décimales maximum.');
  }
  if (value > 1_000_000) throw httpError(400, 'Montant trop élevé.');
  if (!sourceId) throw httpError(400, 'Compte source requis.');

  return withTransaction(async (db) => {
    // Le compte source doit appartenir au client connecté (jamais confiance au frontend).
    const { rows } = await db.query(
      `SELECT ${ACCOUNT_COLS} FROM accounts WHERE id = $1 AND user_id = $2 FOR UPDATE`,
      [sourceId, userId]
    );
    const source = rows[0];
    if (!source) throw httpError(403, 'Ce compte source ne vous appartient pas.');
    if (source.status !== 'active') throw httpError(400, 'Compte source inactif.');
    if (normalizeRib(source.rib) === rib) {
      throw httpError(400, 'Le compte bénéficiaire doit être différent du compte source.');
    }

    const { rows: pend } = await db.query(
      `SELECT COALESCE(SUM(amount), 0) AS total FROM transfer_requests
       WHERE source_account_id = $1 AND status = 'en_attente'`,
      [source.id]
    );
    const available = Number(source.balance) - Number(pend[0].total);
    if (value > available) {
      throw httpError(
        400,
        `Solde disponible insuffisant (${available.toFixed(3)} TND, virements en attente déduits).`
      );
    }

    const { rows: created } = await db.query(
      `INSERT INTO transfer_requests
         (user_id, source_account_id, beneficiary_name, beneficiary_rib, amount, motif)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [userId, source.id, beneficiaryName.slice(0, 120), rib, value, motif]
    );
    const { rows: u } = await db.query('SELECT full_name FROM users WHERE id = $1', [userId]);
    await notify(
      db,
      userId,
      'Virement en attente de validation',
      `Votre virement de ${money(value)} vers ${beneficiaryName} attend la validation de l’administration.`,
      'demande'
    );
    await notifyAdmins(
      db,
      'Nouveau virement à valider',
      `${u[0].full_name} demande un virement de ${money(value)} vers ${beneficiaryName} (${rib}).`
    );
    return { account: source, transfer: created[0] };
  });
}

// ---------------------------------------------------------------------------
// Demandes du client (toutes catégories)
// ---------------------------------------------------------------------------

export async function getClientRequests(userId) {
  const [cardReq, accountReq, transferReq] = await Promise.all([
    query(
      `SELECT r.*, c.number_masked, c.label AS card_label
       FROM card_requests r JOIN cards c ON c.id = r.card_id
       WHERE r.user_id = $1 ORDER BY r.created_at DESC`,
      [userId]
    ),
    query(
      `SELECT r.*, a.account_number AS created_account_number
       FROM account_requests r LEFT JOIN accounts a ON a.id = r.created_account_id
       WHERE r.user_id = $1 ORDER BY r.created_at DESC`,
      [userId]
    ),
    query(
      `SELECT r.*, a.account_type AS source_account_type, a.account_number AS source_account_number
       FROM transfer_requests r JOIN accounts a ON a.id = r.source_account_id
       WHERE r.user_id = $1 ORDER BY r.created_at DESC`,
      [userId]
    ),
  ]);
  return {
    card_requests: cardReq.rows,
    account_requests: accountReq.rows,
    transfer_requests: transferReq.rows,
  };
}

// ---------------------------------------------------------------------------
// Administration des demandes
// ---------------------------------------------------------------------------

export async function listAdminRequests() {
  const [cardReq, accountReq, transferReq] = await Promise.all([
    query(
      `SELECT r.*, u.full_name, u.email, u.phone, u.city,
              c.number_masked, c.label AS card_label, c.status AS card_status, c.expiry,
              a.account_type, a.account_number,
              adm.full_name AS admin_name
       FROM card_requests r
       JOIN users u ON u.id = r.user_id
       JOIN cards c ON c.id = r.card_id
       LEFT JOIN accounts a ON a.id = c.account_id
       LEFT JOIN users adm ON adm.id = r.admin_id
       ORDER BY (r.status = 'en_attente') DESC, r.created_at DESC`
    ),
    query(
      `SELECT r.*, u.full_name, u.email, u.phone, u.city,
              s.account_number AS savings_account_number, s.balance AS savings_balance,
              na.account_number AS created_account_number,
              adm.full_name AS admin_name
       FROM account_requests r
       JOIN users u ON u.id = r.user_id
       LEFT JOIN accounts s ON s.id = r.savings_account_id
       LEFT JOIN accounts na ON na.id = r.created_account_id
       LEFT JOIN users adm ON adm.id = r.admin_id
       ORDER BY (r.status = 'en_attente') DESC, r.created_at DESC`
    ),
    query(
      `SELECT r.*, u.full_name, u.email,
              a.account_type AS source_account_type, a.account_number AS source_account_number,
              a.rib AS source_rib, a.balance AS source_balance,
              adm.full_name AS admin_name
       FROM transfer_requests r
       JOIN users u ON u.id = r.user_id
       JOIN accounts a ON a.id = r.source_account_id
       LEFT JOIN users adm ON adm.id = r.admin_id
       ORDER BY (r.status = 'en_attente') DESC, r.created_at DESC`
    ),
  ]);
  const pending = (rows) => rows.filter((r) => r.status === 'en_attente').length;
  const counts = {
    cards: pending(cardReq.rows),
    accounts: pending(accountReq.rows),
    transfers: pending(transferReq.rows),
  };
  counts.total = counts.cards + counts.accounts + counts.transfers;
  return {
    counts,
    card_requests: cardReq.rows,
    account_requests: accountReq.rows,
    transfer_requests: transferReq.rows,
  };
}

export async function getPendingRequestCounts() {
  const { rows } = await query(
    `SELECT
       (SELECT COUNT(*) FROM card_requests WHERE status = 'en_attente')::int AS cards,
       (SELECT COUNT(*) FROM account_requests WHERE status = 'en_attente')::int AS accounts,
       (SELECT COUNT(*) FROM transfer_requests WHERE status = 'en_attente')::int AS transfers`
  );
  const c = rows[0];
  return { ...c, total: c.cards + c.accounts + c.transfers };
}

function parseDecision(decision) {
  if (decision === 'approve') return true;
  if (decision === 'reject') return false;
  throw httpError(400, 'Décision invalide (approve ou reject).');
}

async function lockPendingRequest(db, table, id) {
  const { rows } = await db.query(`SELECT * FROM ${table} WHERE id = $1 FOR UPDATE`, [Number(id)]);
  const req = rows[0];
  if (!req) throw httpError(404, 'Demande introuvable.');
  if (req.status !== 'en_attente') {
    throw httpError(409, 'Cette demande a déjà été traitée.');
  }
  return req;
}

export async function decideCardRequest(adminId, requestId, decision, reason = '') {
  const approve = parseDecision(decision);
  return withTransaction(async (db) => {
    const req = await lockPendingRequest(db, 'card_requests', requestId);
    const { rows: cards } = await db.query(`SELECT ${CARD_COLS} FROM cards WHERE id = $1 FOR UPDATE`, [
      req.card_id,
    ]);
    const card = cards[0];
    if (!card) throw httpError(409, 'Carte introuvable.');

    const label = req.action === 'block' ? 'blocage' : 'déblocage';
    if (approve) {
      const newStatus = req.action === 'block' ? 'bloquee' : 'active';
      await db.query('UPDATE cards SET status = $1 WHERE id = $2', [newStatus, card.id]);
    }
    const { rows } = await db.query(
      `UPDATE card_requests
       SET status = $1, admin_id = $2, decision_reason = $3, decided_at = NOW()
       WHERE id = $4 RETURNING *`,
      [approve ? 'approuvee' : 'refusee', adminId, String(reason || '').slice(0, 500) || null, req.id]
    );
    await notify(
      db,
      req.user_id,
      approve ? `Demande de ${label} approuvée` : `Demande de ${label} refusée`,
      approve
        ? req.action === 'block'
          ? `Votre carte ${card.number_masked} a été bloquée par l’administration.`
          : `Votre carte ${card.number_masked} est de nouveau active.`
        : `Votre demande de ${label} de la carte ${card.number_masked} a été refusée.${reason ? ` Motif : ${reason}` : ''}`,
      'decision'
    );
    return rows[0];
  });
}

export async function decideAccountRequest(adminId, requestId, decision, reason = '') {
  const approve = parseDecision(decision);
  const motive = String(reason || '').trim().slice(0, 500);
  if (!approve && motive.length < 3) throw httpError(400, 'Un motif de refus est obligatoire.');

  return withTransaction(async (db) => {
    const req = await lockPendingRequest(db, 'account_requests', requestId);

    if (!approve) {
      const { rows } = await db.query(
        `UPDATE account_requests
         SET status = 'refusee', admin_id = $1, decision_reason = $2, decided_at = NOW()
         WHERE id = $3 RETURNING *`,
        [adminId, motive, req.id]
      );
      await notify(
        db,
        req.user_id,
        'Demande de compte Courant refusée',
        `Votre demande d’ouverture de compte Courant a été refusée. Motif : ${motive}`,
        'decision'
      );
      return rows[0];
    }

    const { rows: accounts } = await db.query(
      `SELECT ${ACCOUNT_COLS} FROM accounts WHERE user_id = $1 ORDER BY id FOR UPDATE`,
      [req.user_id]
    );
    if (accounts.some((a) => isCurrent(a.account_type))) {
      throw httpError(409, 'Le client possède déjà un compte Courant.');
    }
    const ids = await generateAccountIdentifiers(db);
    const { rows: acc } = await db.query(
      `INSERT INTO accounts (user_id, account_type, account_number, rib, balance)
       VALUES ($1,'Compte Courant',$2,$3,0) RETURNING ${ACCOUNT_COLS}`,
      [req.user_id, ids.accountNumber, ids.rib]
    );
    const { rows: card } = await db.query(
      `INSERT INTO cards (user_id, account_id, label, number_masked, expiry, status, type)
       VALUES ($1,$2,$3,$4,$5,'active','Débit') RETURNING ${CARD_COLS}`,
      [req.user_id, acc[0].id, req.card_type, `**** **** **** ${randomDigits(4)}`, cardExpiry()]
    );
    const { rows } = await db.query(
      `UPDATE account_requests
       SET status = 'approuvee', admin_id = $1, decision_reason = $2, decided_at = NOW(),
           created_account_id = $3, created_card_id = $4
       WHERE id = $5 RETURNING *`,
      [adminId, motive || null, acc[0].id, card[0].id, req.id]
    );
    await notify(
      db,
      req.user_id,
      'Compte Courant ouvert',
      `Votre compte Courant ${acc[0].account_number} et votre ${req.card_type} ont été créés. Utilisez « Changer de compte » pour y accéder.`,
      'decision'
    );
    return { ...rows[0], account: acc[0], card: card[0] };
  });
}

export async function decideTransferRequest(adminId, requestId, decision, reason = '') {
  const approve = parseDecision(decision);
  const motive = String(reason || '').trim().slice(0, 500);

  return withTransaction(async (db) => {
    // Verrou de ligne : un second clic attend puis voit le statut déjà modifié.
    const req = await lockPendingRequest(db, 'transfer_requests', requestId);

    if (!approve) {
      const { rows } = await db.query(
        `UPDATE transfer_requests
         SET status = 'refusee', admin_id = $1, decision_reason = $2, decided_at = NOW()
         WHERE id = $3 RETURNING *`,
        [adminId, motive || null, req.id]
      );
      await notify(
        db,
        req.user_id,
        'Virement refusé',
        `Votre virement de ${money(req.amount)} vers ${req.beneficiary_name} a été refusé.${motive ? ` Motif : ${motive}` : ''} Aucun montant n’a été débité.`,
        'decision'
      );
      return rows[0];
    }

    // Comptes verrouillés dans un ordre fixe (évite les interblocages).
    const { rows: benef } = await db.query('SELECT id FROM accounts WHERE rib = $1', [
      req.beneficiary_rib,
    ]);
    const beneficiaryId = benef[0]?.id ?? null;
    const lockIds = [req.source_account_id, beneficiaryId].filter(Boolean).sort((a, b) => a - b);
    const { rows: locked } = await db.query(
      `SELECT ${ACCOUNT_COLS} FROM accounts WHERE id = ANY($1::int[]) ORDER BY id FOR UPDATE`,
      [lockIds]
    );
    const source = locked.find((a) => a.id === req.source_account_id);
    const target = beneficiaryId ? locked.find((a) => a.id === beneficiaryId) : null;

    if (!source || source.user_id !== req.user_id) {
      throw httpError(409, 'Compte source invalide : il n’appartient plus au client.');
    }
    if (source.status !== 'active') throw httpError(409, 'Compte source inactif.');
    if (target && target.id === source.id) throw httpError(409, 'Compte bénéficiaire identique au compte source.');
    if (target && target.status !== 'active') throw httpError(409, 'Compte bénéficiaire inactif.');
    if (Number(source.balance) < Number(req.amount)) {
      throw httpError(409, `Solde insuffisant (${money(source.balance)}). Vous pouvez refuser la demande.`);
    }

    const { rows: sender } = await db.query('SELECT full_name FROM users WHERE id = $1', [req.user_id]);
    await db.query('UPDATE accounts SET balance = balance - $1 WHERE id = $2', [req.amount, source.id]);
    const { rows: debit } = await db.query(
      `INSERT INTO transactions (user_id, account_id, type, label, description, amount)
       VALUES ($1,$2,'virement_envoye','Virement envoyé',$3,$4) RETURNING id`,
      [req.user_id, source.id, req.motif ? `${req.beneficiary_name} — ${req.motif}` : req.beneficiary_name, -req.amount]
    );
    let creditId = null;
    if (target) {
      await db.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [req.amount, target.id]);
      const { rows: credit } = await db.query(
        `INSERT INTO transactions (user_id, account_id, type, label, description, amount)
         VALUES ($1,$2,'virement_recu','Virement reçu',$3,$4) RETURNING id`,
        [target.user_id, target.id, req.motif ? `${sender[0].full_name} — ${req.motif}` : sender[0].full_name, req.amount]
      );
      creditId = credit[0].id;
      await notify(
        db,
        target.user_id,
        'Virement reçu',
        `Vous avez reçu ${money(req.amount)} de ${sender[0].full_name}.`,
        'info'
      );
    }

    const { rows } = await db.query(
      `UPDATE transfer_requests
       SET status = 'executee', admin_id = $1, decision_reason = $2, decided_at = NOW(),
           debit_transaction_id = $3, credit_transaction_id = $4
       WHERE id = $5 RETURNING *`,
      [adminId, motive || null, debit[0].id, creditId, req.id]
    );
    await notify(
      db,
      req.user_id,
      'Virement exécuté',
      `Votre virement de ${money(req.amount)} vers ${req.beneficiary_name} a été approuvé et exécuté.`,
      'decision'
    );
    return rows[0];
  });
}

// ---------------------------------------------------------------------------
// Administration des utilisateurs (fonctions historiques)
// ---------------------------------------------------------------------------

const ENRICHED_USERS_SQL = `
  SELECT u.*, a.account_type, a.account_number, COALESCE(a.balance, 0) AS balance,
         (SELECT COUNT(*)::int FROM accounts x WHERE x.user_id = u.id) AS accounts_count
  FROM users u
  LEFT JOIN LATERAL (
    SELECT account_type, account_number, balance FROM accounts
    WHERE user_id = u.id ORDER BY id ASC LIMIT 1
  ) a ON TRUE`;

function enrichedRow(row) {
  return {
    ...publicUser(row),
    account_type: row.account_type || null,
    account_number: row.account_number || null,
    balance: Number(row.balance ?? 0),
    accounts_count: row.accounts_count ?? 0,
  };
}

async function enrichUserById(db, id) {
  const { rows } = await db.query(`${ENRICHED_USERS_SQL} WHERE u.id = $1`, [id]);
  return rows[0] ? enrichedRow(rows[0]) : null;
}

export async function listUsers() {
  const { rows } = await query(`${ENRICHED_USERS_SQL} ORDER BY u.id ASC`);
  return rows.map(enrichedRow);
}

export async function adminCreateUser(payload = {}, actorId) {
  const { full_name, email, password, phone, city, role = 'client', account_type, balance } = payload;

  if (!full_name || !email || !password) {
    throw new Error('Nom, email et mot de passe sont requis.');
  }
  if (String(password).length < 6) {
    throw new Error('Mot de passe : minimum 6 caractères.');
  }
  if (!['client', 'admin'].includes(role)) {
    throw new Error('Rôle invalide.');
  }
  if (await findUserByEmail(email)) {
    throw new Error('Cet email est déjà utilisé.');
  }

  void actorId;
  return withTransaction(async (db) => {
    const { rows } = await db.query(
      `INSERT INTO users (email, password_hash, role, full_name, phone, city)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [String(email).toLowerCase(), hashPassword(password), role, String(full_name), phone || '', city || 'Tunis']
    );
    const user = rows[0];
    if (role === 'client') {
      const ids = await generateAccountIdentifiers(db);
      const { rows: acc } = await db.query(
        `INSERT INTO accounts (user_id, account_type, account_number, rib, balance)
         VALUES ($1,$2,$3,$4,$5) RETURNING id`,
        [
          user.id,
          account_type || 'Compte Courant',
          ids.accountNumber,
          ids.rib,
          Number(balance) >= 0 ? Number(Number(balance).toFixed(2)) : 100,
        ]
      );
      await db.query(
        `INSERT INTO cards (user_id, account_id, label, number_masked, expiry, status, type)
         VALUES ($1,$2,'Carte ATB Classic',$3,'12/28','active','Débit')`,
        [user.id, acc[0].id, `**** **** **** ${randomDigits(4)}`]
      );
      await notify(db, user.id, 'Compte créé par l’admin', 'Votre espace client ATB est prêt.');
    }
    return enrichUserById(db, user.id);
  });
}

export async function adminUpdateUser(userId, payload = {}, actorId) {
  const { full_name, email, phone, city, role, password, account_type, balance } = payload;

  return withTransaction(async (db) => {
    const { rows } = await db.query('SELECT * FROM users WHERE id = $1 FOR UPDATE', [Number(userId)]);
    const user = rows[0];
    if (!user) throw new Error('Utilisateur introuvable.');

    if (email) {
      const { rows: other } = await db.query(
        'SELECT id FROM users WHERE LOWER(email) = LOWER($1) AND id <> $2',
        [email, user.id]
      );
      if (other[0]) throw new Error('Cet email est déjà utilisé.');
      await db.query('UPDATE users SET email = $1 WHERE id = $2', [String(email).toLowerCase(), user.id]);
    }
    if (full_name) await db.query('UPDATE users SET full_name = $1 WHERE id = $2', [String(full_name), user.id]);
    if (phone !== undefined) await db.query('UPDATE users SET phone = $1 WHERE id = $2', [String(phone || ''), user.id]);
    if (city !== undefined) await db.query('UPDATE users SET city = $1 WHERE id = $2', [String(city || ''), user.id]);
    if (password) {
      if (String(password).length < 6) {
        throw new Error('Mot de passe : minimum 6 caractères.');
      }
      await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hashPassword(password), user.id]);
    }

    if (role && role !== user.role) {
      if (!['client', 'admin'].includes(role)) {
        throw new Error('Rôle invalide.');
      }
      if (user.id === Number(actorId) && role !== 'admin') {
        throw new Error('Vous ne pouvez pas retirer votre propre rôle admin.');
      }
      const { rows: admins } = await db.query("SELECT COUNT(*)::int AS n FROM users WHERE role = 'admin'");
      if (user.role === 'admin' && role === 'client' && admins[0].n <= 1) {
        throw new Error('Impossible : il doit rester au moins un administrateur.');
      }

      await db.query('UPDATE users SET role = $1 WHERE id = $2', [role, user.id]);

      if (user.role === 'client' && role === 'admin') {
        await notify(db, user.id, 'Rôle mis à jour', 'Vous êtes désormais administrateur ATB.');
      }

      if (user.role === 'admin' && role === 'client') {
        const { rowCount } = await db.query('SELECT 1 FROM accounts WHERE user_id = $1', [user.id]);
        if (rowCount === 0) {
          const ids = await generateAccountIdentifiers(db);
          await db.query(
            `INSERT INTO accounts (user_id, account_type, account_number, rib, balance)
             VALUES ($1,$2,$3,$4,$5)`,
            [
              user.id,
              account_type || 'Compte Courant',
              ids.accountNumber,
              ids.rib,
              Number(balance) >= 0 ? Number(Number(balance).toFixed(2)) : 0,
            ]
          );
        }
      }
    }

    const { rows: acc } = await db.query(
      'SELECT id FROM accounts WHERE user_id = $1 ORDER BY id ASC LIMIT 1 FOR UPDATE',
      [user.id]
    );
    if (acc[0]) {
      if (account_type) {
        await db.query('UPDATE accounts SET account_type = $1 WHERE id = $2', [String(account_type), acc[0].id]);
      }
      if (balance !== undefined && balance !== '' && !Number.isNaN(Number(balance))) {
        await db.query('UPDATE accounts SET balance = $1 WHERE id = $2', [
          Number(Number(balance).toFixed(2)),
          acc[0].id,
        ]);
      }
    }

    return enrichUserById(db, user.id);
  });
}

export async function adminDeleteUser(userId, actorId) {
  const id = Number(userId);
  if (id === Number(actorId)) {
    throw new Error('Vous ne pouvez pas supprimer votre propre compte.');
  }
  return withTransaction(async (db) => {
    const { rows } = await db.query('SELECT * FROM users WHERE id = $1 FOR UPDATE', [id]);
    const target = rows[0];
    if (!target) throw new Error('Utilisateur introuvable.');
    if (target.role === 'admin') {
      const { rows: admins } = await db.query("SELECT COUNT(*)::int AS n FROM users WHERE role = 'admin'");
      if (admins[0].n <= 1) {
        throw new Error('Impossible de supprimer le dernier administrateur.');
      }
    }
    // Comptes, cartes, opérations, prêts, demandes et notifications : ON DELETE CASCADE.
    await db.query('DELETE FROM users WHERE id = $1', [id]);
    return { ok: true, id };
  });
}

export async function getAdminOverview() {
  const [users, counts, loanReqs, pending] = await Promise.all([
    listUsers(),
    query(
      `SELECT
         (SELECT COUNT(*) FROM accounts)::int AS accounts_count,
         (SELECT COUNT(*) FROM transactions)::int AS transactions_count,
         (SELECT COUNT(*) FROM loans)::int + (SELECT COUNT(*) FROM loan_requests)::int AS loans_count,
         (SELECT COALESCE(SUM(balance), 0) FROM accounts) AS total_deposits`
    ),
    query(
      'SELECT id, user_id, product, amount, status, created_at FROM loan_requests ORDER BY created_at DESC'
    ),
    getPendingRequestCounts(),
  ]);
  const c = counts.rows[0];
  const clients = users.filter((u) => u.role === 'client');
  return {
    clients_count: clients.length,
    accounts_count: c.accounts_count,
    transactions_count: c.transactions_count,
    loans_count: c.loans_count,
    total_deposits: Number(c.total_deposits),
    clients,
    users,
    association_rules: associationRules,
    rule_legend: ruleLegend,
    rule_interpretation: ruleInterpretation,
    activity_by_type: activityByType,
    monthly_ops: monthlyOps,
    loan_requests: loanReqs.rows,
    pending_requests: pending,
  };
}

export function getAssociationRules() {
  return {
    rules: associationRules,
    legend: ruleLegend,
    interpretation: ruleInterpretation,
  };
}
