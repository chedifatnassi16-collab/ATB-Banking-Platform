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
  registerClient,
  getUserFromToken,
  getAccountByUser,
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
} from './bankingStore.js';
import { sendPasswordResetEmail } from './mail.js';
import { askLoanAssistant } from './loanAssistant.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

function requireAuth(req, res, next) {
  const user = getUserFromToken(req.headers.authorization);
  if (!user) return res.status(401).json({ error: 'Non authentifié.' });
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Accès administrateur requis.' });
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
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const result = login(email, password);
  if (!result) return res.status(401).json({ error: 'Email ou mot de passe incorrect.' });
  res.json(result);
});

app.post('/api/auth/register', (req, res) => {
  try {
    const result = registerClient(req.body || {});
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json(req.user);
});

app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const email = req.body?.email;
    if (!email) return res.status(400).json({ error: 'Email requis.' });

    const reset = createPasswordReset(email);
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
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/reset-password', (req, res) => {
  try {
    const { token, password } = req.body || {};
    const user = resetPasswordWithToken(token, password);
    res.json({ success: true, user });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/auth/change-password', requireAuth, (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    const user = updatePassword(req.user.id, currentPassword, newPassword);
    res.json({ success: true, user });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Client banking
app.get('/api/client/overview', requireAuth, (req, res) => {
  if (req.user.role !== 'client') {
    return res.status(403).json({ error: 'Espace client uniquement.' });
  }
  res.json({
    user: req.user,
    account: getAccountByUser(req.user.id),
    card: getCardByUser(req.user.id),
    transactions: getTransactionsByUser(req.user.id).slice(0, 8),
    loans: getLoansByUser(req.user.id),
    notifications: getNotificationsByUser(req.user.id).slice(0, 5),
  });
});

app.get('/api/client/transactions', requireAuth, (req, res) => {
  res.json(getTransactionsByUser(req.user.id));
});

app.post('/api/client/transfer', requireAuth, (req, res) => {
  try {
    const result = createTransfer(req.user.id, req.body || {});
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/client/card', requireAuth, (req, res) => {
  res.json(getCardByUser(req.user.id));
});

app.post('/api/client/card/toggle', requireAuth, (req, res) => {
  try {
    res.json(toggleCardStatus(req.user.id));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/client/loans', requireAuth, (req, res) => {
  res.json({
    loans: getLoansByUser(req.user.id),
  });
});

app.post('/api/client/loans/request', requireAuth, (req, res) => {
  try {
    const loan = requestLoan(req.user.id, req.body || {});
    res.status(201).json(loan);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/client/loan-assistant', requireAuth, async (req, res) => {
  try {
    const { message, history } = req.body || {};
    const result = await askLoanAssistant(message, history || []);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


app.get('/api/client/notifications', requireAuth, (req, res) => {
  res.json(getNotificationsByUser(req.user.id));
});

app.post('/api/client/notifications/read', requireAuth, (req, res) => {
  res.json(markNotificationsRead(req.user.id));
});

// Admin
app.get('/api/admin/overview', requireAuth, requireAdmin, (_req, res) => {
  res.json(getAdminOverview());
});

app.get('/api/admin/rules', requireAuth, requireAdmin, (_req, res) => {
  res.json(getAssociationRules());
});

app.get('/api/admin/users', requireAuth, requireAdmin, (_req, res) => {
  res.json(listUsers());
});

app.post('/api/admin/users', requireAuth, requireAdmin, (req, res) => {
  try {
    res.status(201).json(adminCreateUser(req.body, req.user.id));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/admin/users/:id', requireAuth, requireAdmin, (req, res) => {
  try {
    res.json(adminUpdateUser(req.params.id, req.body, req.user.id));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/admin/users/:id', requireAuth, requireAdmin, (req, res) => {
  try {
    res.json(adminDeleteUser(req.params.id, req.user.id));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

await initDb();

app.listen(PORT, () => {
  console.log(`ATB API running on http://localhost:${PORT}`);
});
