import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import {
  initDb,
  getFinancialStats,
  getDepositBreakdown,
  getServices,
  getBranches,
  saveContactMessage,
  getBankInfo,
} from './db.js';
import {
  login,
  logout,
  registerClient,
  getUserFromToken,
  getAccountByUser,
  getAccountsByUser,
  getCardByUser,
  toggleCardStatus,
  getTransactionsByUser,
  createTransfer,
  getLoansByUser,
  requestLoan,
  getNotificationsByUser,
  markNotificationsRead,
  getAdminOverview,
  getAssociationRules,
  listUsers,
  adminCreateUser,
  adminUpdateUser,
  adminDeleteUser,
  createPasswordReset,
  resetPasswordWithToken,
  updatePassword,
  createCardRequest,
  getClientRequests,
  getAccountRequestEligibility,
  createAccountRequest,
  listAdminRequests,
  getPendingRequestCounts,
  decideCardRequest,
  decideAccountRequest,
  decideTransferRequest,
} from './bankingStore.js';
import { sendPasswordResetEmail } from './mail.js';
import { askLoanAssistant } from './loanAssistant.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

/** Enveloppe async : renvoie err.status (ou 400) avec le message d'erreur. */
const handle = (fn, okStatus = 200) => async (req, res) => {
  try {
    const result = await fn(req, res);
    if (!res.headersSent) res.status(okStatus).json(result);
  } catch (err) {
    const status = err.status || 400;
    if (status >= 500) console.error(err);
    res.status(status).json({ error: err.message });
  }
};

async function requireAuth(req, res, next) {
  try {
    const user = await getUserFromToken(req.headers.authorization);
    if (!user) return res.status(401).json({ error: 'Non authentifié.' });
    req.user = user;
    next();
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
}

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Accès administrateur requis.' });
  }
  next();
}

function requireClient(req, res, next) {
  if (req.user.role !== 'client') {
    return res.status(403).json({ error: 'Espace client uniquement.' });
  }
  next();
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', bank: 'ATB' });
});

app.get('/api/bank', (_req, res) => {
  res.json(getBankInfo());
});

app.get('/api/stats', async (_req, res) => {
  try {
    res.json(await getFinancialStats());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/stats/deposits', async (req, res) => {
  try {
    const year = Number(req.query.year) || 2025;
    res.json(await getDepositBreakdown(year));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/services', async (_req, res) => {
  try {
    res.json(await getServices());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/branches', async (req, res) => {
  try {
    res.json(await getBranches(req.query.region));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/contact', async (req, res) => {
  try {
    const { full_name, email, subject, message } = req.body;
    if (!full_name || !email || !subject || !message) {
      return res.status(400).json({ error: 'All fields are required.' });
    }
    const saved = await saveContactMessage({ full_name, email, subject, message });
    res.status(201).json({ success: true, data: saved });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Auth
app.post(
  '/api/auth/login',
  handle(async (req, res) => {
    const { email, password, account_id } = req.body || {};
    const result = await login(email, password, account_id);
    if (!result) return res.status(401).json({ error: 'Email ou mot de passe incorrect.' });
    return result;
  })
);

app.post('/api/auth/register', handle((req) => registerClient(req.body || {}), 201));

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json(req.user);
});

/** Ferme la session côté serveur (le jeton n'est plus accepté). */
app.post('/api/auth/logout', requireAuth, handle((req) => logout(req.user.id)));

app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const email = req.body?.email;
    if (!email) return res.status(400).json({ error: 'Email requis.' });

    const reset = await createPasswordReset(email);
    // Always return success message to avoid email enumeration in real apps;
    // for this demo we still reveal preview when possible.
    if (!reset) {
      return res.json({
        success: true,
        message: 'Si ce compte existe, un email de réinitialisation a été envoyé.',
      });
    }

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const resetLink = `${frontendUrl}/login`;
    const mailed = await sendPasswordResetEmail({
      to: reset.user.email,
      fullName: reset.user.full_name,
      tempPassword: reset.tempPassword,
      resetLink,
    });

    res.json({
      success: true,
      message: 'Un nouveau mot de passe a été envoyé par email.',
      email: reset.user.email,
      previewUrl: mailed.previewUrl,
      mode: mailed.mode,
      // Demo helper so PFE works even if mailbox is not opened:
      demoTempPassword: reset.tempPassword,
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.post(
  '/api/auth/reset-password',
  handle(async (req) => {
    const { token, password } = req.body || {};
    const user = await resetPasswordWithToken(token, password);
    return { success: true, user };
  })
);

app.post(
  '/api/auth/change-password',
  requireAuth,
  handle(async (req) => {
    const { currentPassword, newPassword } = req.body || {};
    const user = await updatePassword(req.user.id, currentPassword, newPassword);
    return { success: true, user };
  })
);

// Client banking
app.get(
  '/api/client/overview',
  requireAuth,
  requireClient,
  handle(async (req) => {
    const accId = req.user.active_account_id;
    const [account, accounts, card, transactions, loans, notifications, requests] = await Promise.all([
      getAccountByUser(req.user.id, accId),
      getAccountsByUser(req.user.id),
      getCardByUser(req.user.id, accId),
      getTransactionsByUser(req.user.id, accId),
      getLoansByUser(req.user.id),
      getNotificationsByUser(req.user.id),
      getClientRequests(req.user.id),
    ]);
    const pending = [
      ...requests.card_requests,
      ...requests.account_requests,
      ...requests.transfer_requests,
    ].filter((r) => r.status === 'en_attente').length;
    return {
      user: req.user,
      account,
      accounts,
      card,
      transactions: transactions.slice(0, 8),
      loans,
      notifications: notifications.slice(0, 5),
      pending_requests: pending,
    };
  })
);

app.get(
  '/api/client/accounts',
  requireAuth,
  requireClient,
  handle(async (req) => ({
    active_account_id: req.user.active_account_id,
    accounts: await getAccountsByUser(req.user.id),
  }))
);

app.get(
  '/api/client/transactions',
  requireAuth,
  handle((req) => getTransactionsByUser(req.user.id, req.user.active_account_id))
);

/** Crée une demande de virement « en attente de validation » (aucun débit immédiat). */
app.post(
  '/api/client/transfer',
  requireAuth,
  requireClient,
  handle((req) => createTransfer(req.user.id, req.user.active_account_id, req.body || {}), 201)
);

app.get(
  '/api/client/card',
  requireAuth,
  handle((req) => getCardByUser(req.user.id, req.user.active_account_id))
);

/** Blocage direct désactivé : renvoie 403 (le client doit faire une demande). */
app.post('/api/client/card/toggle', requireAuth, handle(() => toggleCardStatus()));

app.post(
  '/api/client/card/requests',
  requireAuth,
  requireClient,
  handle((req) => createCardRequest(req.user.id, req.user.active_account_id, req.body || {}), 201)
);

app.get(
  '/api/client/requests',
  requireAuth,
  requireClient,
  handle((req) => getClientRequests(req.user.id))
);

app.get(
  '/api/client/account-request/eligibility',
  requireAuth,
  requireClient,
  handle((req) => getAccountRequestEligibility(req.user.id))
);

app.post(
  '/api/client/account-requests',
  requireAuth,
  requireClient,
  handle((req) => createAccountRequest(req.user.id, req.body || {}), 201)
);

app.get(
  '/api/client/loans',
  requireAuth,
  handle(async (req) => ({
    loans: await getLoansByUser(req.user.id),
  }))
);

app.post(
  '/api/client/loans/request',
  requireAuth,
  handle((req) => requestLoan(req.user.id, req.body || {}), 201)
);

app.post('/api/client/loan-assistant', requireAuth, async (req, res) => {
  try {
    const { message, history } = req.body || {};
    const result = await askLoanAssistant(message, history || []);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get(
  '/api/client/notifications',
  requireAuth,
  handle((req) => getNotificationsByUser(req.user.id))
);

app.post(
  '/api/client/notifications/read',
  requireAuth,
  handle((req) => markNotificationsRead(req.user.id))
);

// Admin
app.get('/api/admin/overview', requireAuth, requireAdmin, handle(() => getAdminOverview()));

app.get('/api/admin/rules', requireAuth, requireAdmin, (_req, res) => {
  res.json(getAssociationRules());
});

app.get('/api/admin/users', requireAuth, requireAdmin, handle(() => listUsers()));

app.post(
  '/api/admin/users',
  requireAuth,
  requireAdmin,
  handle((req) => adminCreateUser(req.body, req.user.id), 201)
);

app.put(
  '/api/admin/users/:id',
  requireAuth,
  requireAdmin,
  handle((req) => adminUpdateUser(req.params.id, req.body, req.user.id))
);

app.delete(
  '/api/admin/users/:id',
  requireAuth,
  requireAdmin,
  handle((req) => adminDeleteUser(req.params.id, req.user.id))
);

// Admin — demandes (cartes, comptes Courant, virements)
app.get('/api/admin/requests', requireAuth, requireAdmin, handle(() => listAdminRequests()));

app.get(
  '/api/admin/requests/counts',
  requireAuth,
  requireAdmin,
  handle(() => getPendingRequestCounts())
);

const DECIDERS = {
  card: decideCardRequest,
  account: decideAccountRequest,
  transfer: decideTransferRequest,
};

app.post(
  '/api/admin/requests/:type/:id/decision',
  requireAuth,
  requireAdmin,
  handle((req) => {
    const decide = DECIDERS[req.params.type];
    if (!decide) {
      const err = new Error('Type de demande inconnu.');
      err.status = 404;
      throw err;
    }
    const { decision, reason } = req.body || {};
    return decide(req.user.id, req.params.id, decision, reason);
  })
);

app.get(
  '/api/admin/notifications',
  requireAuth,
  requireAdmin,
  handle((req) => getNotificationsByUser(req.user.id))
);

app.post(
  '/api/admin/notifications/read',
  requireAuth,
  requireAdmin,
  handle((req) => markNotificationsRead(req.user.id))
);

await initDb();

app.listen(PORT, () => {
  console.log(`ATB API running on http://localhost:${PORT}`);
});
