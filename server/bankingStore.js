import {
  users,
  accounts,
  cards,
  transactions,
  loans,
  loanRequests,
  notifications,
  associationRules,
  ruleLegend,
  ruleInterpretation,
  activityByType,
  monthlyOps,
} from './data/banking.js';

const resetTokens = new Map();

function publicUser(user) {
  const { password, ...rest } = user;
  return rest;
}

function generateTempPassword() {
  const part = Math.random().toString(36).slice(-6).toUpperCase();
  return `ATB-${part}-26`;
}

export function login(email, password) {
  const user = users.find(
    (u) => u.email.toLowerCase() === String(email).toLowerCase() && u.password === password
  );
  if (!user) return null;
  return {
    token: `atb-${user.role}-${user.id}`,
    user: publicUser(user),
  };
}

export function registerClient(payload = {}) {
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
  if (findUserByEmail(email)) {
    throw new Error('Cet email est déjà utilisé.');
  }

  const digits = String(card_number || '').replace(/\D/g, '');
  if (digits.length < 12) {
    throw new Error('Numéro de carte invalide (12 chiffres minimum).');
  }
  if (!card_expiry || !/^\d{2}\/\d{2}$/.test(String(card_expiry))) {
    throw new Error('Date d’expiration invalide (format MM/AA).');
  }

  const id = Date.now();
  const user = {
    id,
    email: String(email).toLowerCase(),
    password: String(password),
    role: 'client',
    full_name: String(full_name),
    phone: phone || '',
    city: city || 'Tunis',
  };
  users.push(user);

  const accountNumber = `TN${String(id).slice(-11)}`;
  accounts.push({
    id: id + 1,
    user_id: id,
    account_type: account_type || 'Compte Courant',
    account_number: accountNumber,
    rib: `TN59${String(id).slice(-15)}`,
    balance: 100,
    currency: 'TND',
  });

  cards.push({
    id: id + 2,
    user_id: id,
    label: card_type || 'Carte ATB Classic',
    number_masked: `**** **** **** ${digits.slice(-4)}`,
    expiry: String(card_expiry),
    status: 'active',
    type: 'Débit',
  });

  notifications.unshift({
    id: id + 3,
    user_id: id,
    title: 'Bienvenue à ATB',
    message: 'Votre compte et votre carte ont été créés avec succès.',
    read: false,
    created_at: new Date().toISOString(),
  });

  return {
    token: `atb-client-${id}`,
    user: publicUser(user),
  };
}

export function findUserByEmail(email) {
  return users.find((u) => u.email.toLowerCase() === String(email).toLowerCase()) || null;
}

export function createPasswordReset(email) {
  const user = findUserByEmail(email);
  if (!user) return null;

  const tempPassword = generateTempPassword();
  const token = `reset-${user.id}-${Date.now().toString(36)}`;
  user.password = tempPassword;
  resetTokens.set(token, {
    userId: user.id,
    expiresAt: Date.now() + 1000 * 60 * 30,
  });

  return {
    user: publicUser(user),
    tempPassword,
    token,
  };
}

export function resetPasswordWithToken(token, newPassword) {
  const entry = resetTokens.get(token);
  if (!entry || entry.expiresAt < Date.now()) {
    throw new Error('Lien de réinitialisation invalide ou expiré.');
  }
  if (!newPassword || String(newPassword).length < 6) {
    throw new Error('Le mot de passe doit contenir au moins 6 caractères.');
  }
  const user = users.find((u) => u.id === entry.userId);
  if (!user) throw new Error('Utilisateur introuvable.');
  user.password = String(newPassword);
  resetTokens.delete(token);
  return publicUser(user);
}

export function updatePassword(userId, currentPassword, newPassword) {
  const user = users.find((u) => u.id === userId);
  if (!user || user.password !== currentPassword) {
    throw new Error('Mot de passe actuel incorrect.');
  }
  if (!newPassword || String(newPassword).length < 6) {
    throw new Error('Le nouveau mot de passe doit contenir au moins 6 caractères.');
  }
  user.password = String(newPassword);
  return publicUser(user);
}

export function getUserFromToken(authHeader) {
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7);
  const match = /^atb-(client|admin)-(\d+)$/.exec(token);
  if (!match) return null;
  const user = users.find((u) => u.id === Number(match[2]) && u.role === match[1]);
  return user ? publicUser(user) : null;
}

export function getAccountByUser(userId) {
  return accounts.find((a) => a.user_id === userId) || null;
}

export function getCardByUser(userId) {
  return cards.find((c) => c.user_id === userId) || null;
}

export function toggleCardStatus(userId) {
  const card = getCardByUser(userId);
  if (!card) throw new Error('Carte introuvable.');
  card.status = card.status === 'active' ? 'bloquee' : 'active';
  notifications.unshift({
    id: Date.now(),
    user_id: userId,
    title: card.status === 'active' ? 'Carte réactivée' : 'Carte bloquée',
    message:
      card.status === 'active'
        ? 'Votre carte ATB est de nouveau active.'
        : 'Votre carte ATB a été temporairement bloquée.',
    read: false,
    created_at: new Date().toISOString(),
  });
  return card;
}

export function getTransactionsByUser(userId) {
  return transactions
    .filter((t) => t.user_id === userId)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

export function createTransfer(userId, { beneficiary, amount, motif }) {
  const account = getAccountByUser(userId);
  const value = Number(amount);
  if (!account || !beneficiary || !value || value <= 0) {
    throw new Error('Données de virement invalides.');
  }
  if (account.balance < value) {
    throw new Error('Solde insuffisant.');
  }

  account.balance = Number((account.balance - value).toFixed(2));
  const tx = {
    id: Date.now(),
    user_id: userId,
    type: 'virement_envoye',
    label: 'Virement envoyé',
    description: motif || beneficiary,
    amount: -value,
    created_at: new Date().toISOString(),
  };
  transactions.unshift(tx);
  notifications.unshift({
    id: Date.now() + 1,
    user_id: userId,
    title: 'Virement effectué',
    message: `Virement de ${value.toFixed(2)} TND vers ${beneficiary}.`,
    read: false,
    created_at: new Date().toISOString(),
  });
  return { account, transaction: tx };
}

export function getLoansByUser(userId) {
  return loans.filter((l) => l.user_id === userId);
}

export function requestLoan(userId, { product, amount }) {
  const req = {
    id: Date.now(),
    user_id: userId,
    product: product || 'Crédit personnel',
    amount: Number(amount) || 0,
    status: 'en_attente',
    created_at: new Date().toISOString(),
  };
  loanRequests.unshift(req);
  notifications.unshift({
    id: Date.now() + 2,
    user_id: userId,
    title: 'Demande de prêt',
    message: `Votre demande « ${req.product} » est en cours d’étude.`,
    read: false,
    created_at: new Date().toISOString(),
  });
  return req;
}

export function getNotificationsByUser(userId) {
  return notifications
    .filter((n) => n.user_id === userId)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

export function markNotificationsRead(userId) {
  notifications.forEach((n) => {
    if (n.user_id === userId) n.read = true;
  });
  return getNotificationsByUser(userId);
}

function enrichUser(user) {
  const acc = getAccountByUser(user.id);
  return {
    ...publicUser(user),
    account_type: acc?.account_type || null,
    account_number: acc?.account_number || null,
    balance: acc?.balance ?? 0,
  };
}

export function listUsers() {
  return users.map(enrichUser);
}

export function adminCreateUser(payload = {}, actorId) {
  const {
    full_name,
    email,
    password,
    phone,
    city,
    role = 'client',
    account_type,
    balance,
  } = payload;

  if (!full_name || !email || !password) {
    throw new Error('Nom, email et mot de passe sont requis.');
  }
  if (String(password).length < 6) {
    throw new Error('Mot de passe : minimum 6 caractères.');
  }
  if (!['client', 'admin'].includes(role)) {
    throw new Error('Rôle invalide.');
  }
  if (findUserByEmail(email)) {
    throw new Error('Cet email est déjà utilisé.');
  }

  const id = Date.now();
  const user = {
    id,
    email: String(email).toLowerCase(),
    password: String(password),
    role,
    full_name: String(full_name),
    phone: phone || '',
    city: city || 'Tunis',
  };
  users.push(user);

  if (role === 'client') {
    accounts.push({
      id: id + 1,
      user_id: id,
      account_type: account_type || 'Compte Courant',
      account_number: `TN${String(id).slice(-11)}`,
      rib: `TN59${String(id).slice(-15)}`,
      balance: Number(balance) >= 0 ? Number(Number(balance).toFixed(2)) : 100,
      currency: 'TND',
    });
    cards.push({
      id: id + 2,
      user_id: id,
      label: 'Carte ATB Classic',
      number_masked: `**** **** **** ${String(id).slice(-4)}`,
      expiry: '12/28',
      status: 'active',
      type: 'Débit',
    });
    notifications.unshift({
      id: id + 3,
      user_id: id,
      title: 'Compte créé par l’admin',
      message: 'Votre espace client ATB est prêt.',
      read: false,
      created_at: new Date().toISOString(),
    });
  }

  void actorId;
  return enrichUser(user);
}

export function adminUpdateUser(userId, payload = {}, actorId) {
  const user = users.find((u) => u.id === Number(userId));
  if (!user) throw new Error('Utilisateur introuvable.');

  const {
    full_name,
    email,
    phone,
    city,
    role,
    password,
    account_type,
    balance,
  } = payload;

  if (email) {
    const other = findUserByEmail(email);
    if (other && other.id !== user.id) {
      throw new Error('Cet email est déjà utilisé.');
    }
    user.email = String(email).toLowerCase();
  }
  if (full_name) user.full_name = String(full_name);
  if (phone !== undefined) user.phone = String(phone || '');
  if (city !== undefined) user.city = String(city || '');
  if (password) {
    if (String(password).length < 6) {
      throw new Error('Mot de passe : minimum 6 caractères.');
    }
    user.password = String(password);
  }

  if (role && role !== user.role) {
    if (!['client', 'admin'].includes(role)) {
      throw new Error('Rôle invalide.');
    }
    if (user.id === Number(actorId) && role !== 'admin') {
      throw new Error('Vous ne pouvez pas retirer votre propre rôle admin.');
    }
    const adminCount = users.filter((u) => u.role === 'admin').length;
    if (user.role === 'admin' && role === 'client' && adminCount <= 1) {
      throw new Error('Impossible : il doit rester au moins un administrateur.');
    }

    const previousRole = user.role;
    user.role = role;

    if (previousRole === 'client' && role === 'admin') {
      // keep banking data; admin simply won't use client space
      notifications.unshift({
        id: Date.now(),
        user_id: user.id,
        title: 'Rôle mis à jour',
        message: 'Vous êtes désormais administrateur ATB.',
        read: false,
        created_at: new Date().toISOString(),
      });
    }

    if (previousRole === 'admin' && role === 'client' && !getAccountByUser(user.id)) {
      const id = Date.now();
      accounts.push({
        id,
        user_id: user.id,
        account_type: account_type || 'Compte Courant',
        account_number: `TN${String(user.id).slice(-11)}`,
        rib: `TN59${String(user.id).slice(-15)}`,
        balance: Number(balance) >= 0 ? Number(Number(balance).toFixed(2)) : 0,
        currency: 'TND',
      });
    }
  }

  const acc = getAccountByUser(user.id);
  if (acc) {
    if (account_type) acc.account_type = String(account_type);
    if (balance !== undefined && balance !== '' && !Number.isNaN(Number(balance))) {
      acc.balance = Number(Number(balance).toFixed(2));
    }
  }

  return enrichUser(user);
}

export function adminDeleteUser(userId, actorId) {
  const id = Number(userId);
  if (id === Number(actorId)) {
    throw new Error('Vous ne pouvez pas supprimer votre propre compte.');
  }
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) throw new Error('Utilisateur introuvable.');

  const target = users[idx];
  if (target.role === 'admin') {
    const adminCount = users.filter((u) => u.role === 'admin').length;
    if (adminCount <= 1) {
      throw new Error('Impossible de supprimer le dernier administrateur.');
    }
  }

  users.splice(idx, 1);

  const purge = (arr) => {
    for (let i = arr.length - 1; i >= 0; i -= 1) {
      if (arr[i].user_id === id) arr.splice(i, 1);
    }
  };
  purge(accounts);
  purge(cards);
  purge(transactions);
  purge(loans);
  purge(loanRequests);
  purge(notifications);

  return { ok: true, id };
}

export function getAdminOverview() {
  const clients = users.filter((u) => u.role === 'client').map(publicUser);
  return {
    clients_count: clients.length,
    accounts_count: accounts.length,
    transactions_count: transactions.length,
    loans_count: loans.length + loanRequests.length,
    total_deposits: accounts.reduce((sum, a) => sum + a.balance, 0),
    clients: clients.map((c) => enrichUser(c)),
    users: listUsers(),
    association_rules: associationRules,
    rule_legend: ruleLegend,
    rule_interpretation: ruleInterpretation,
    activity_by_type: activityByType,
    monthly_ops: monthlyOps,
    loan_requests: loanRequests,
  };
}

export function getAssociationRules() {
  return {
    rules: associationRules,
    legend: ruleLegend,
    interpretation: ruleInterpretation,
  };
}
