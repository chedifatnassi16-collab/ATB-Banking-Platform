import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

let transporterPromise = null;

async function getTransporter() {
  if (transporterPromise) return transporterPromise;

  transporterPromise = (async () => {
    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: Number(process.env.SMTP_PORT || 587),
        secure: false,
        auth: {
          user: process.env.SMTP_USER,
          pass: String(process.env.SMTP_PASS).replace(/\s/g, ''),
        },
      });
      await transporter.verify();
      console.log(`Email mode: real Gmail SMTP (${process.env.SMTP_USER}).`);
      return { transporter, from: process.env.SMTP_FROM || process.env.SMTP_USER, mode: 'smtp' };
    }
    if (process.env.SMTP_USER && !process.env.SMTP_PASS) {
      console.warn(
        'SMTP_USER is set but SMTP_PASS is empty — using Ethereal demo. Add a Gmail App Password to send real emails.'
      );
    }

    // Demo mailbox (Ethereal) so reset emails always work without Gmail setup
    const testAccount = await nodemailer.createTestAccount();
    const transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    console.log('Email mode: Ethereal demo inbox (configure SMTP_* in .env for real Gmail).');
    return {
      transporter,
      from: `"ATB Banque" <${testAccount.user}>`,
      mode: 'ethereal',
    };
  })();

  return transporterPromise;
}

export async function sendPasswordResetEmail({ to, fullName, tempPassword, resetLink }) {
  const { transporter, from, mode } = await getTransporter();

  const info = await transporter.sendMail({
    from,
    to,
    subject: 'ATB — Réinitialisation de votre mot de passe',
    text: `Bonjour ${fullName},

Vous avez demandé une réinitialisation de mot de passe ATB.

Nouveau mot de passe temporaire : ${tempPassword}

Connectez-vous puis changez-le si besoin :
${resetLink}

Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.

Arab Tunisian Bank`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f7f5ef;color:#1a1a1a">
        <div style="background:#fff;border-radius:16px;padding:24px;border:1px solid #e8e2d6">
          <h2 style="color:#a52834;margin:0 0 12px">ATB — Mot de passe réinitialisé</h2>
          <p>Bonjour <strong>${fullName}</strong>,</p>
          <p>Voici votre <strong>nouveau mot de passe temporaire</strong> :</p>
          <p style="font-size:22px;letter-spacing:1px;background:#00304d;color:#fff;display:inline-block;padding:10px 16px;border-radius:10px;margin:8px 0">${tempPassword}</p>
          <p>Utilisez-le pour vous connecter, puis modifiez-le depuis votre profil si nécessaire.</p>
          <p><a href="${resetLink}" style="color:#a52834">Ouvrir la page de connexion ATB</a></p>
          <p style="color:#666;font-size:13px;margin-top:24px">Si vous n'avez pas fait cette demande, ignorez cet email.</p>
        </div>
      </div>
    `,
  });

  const previewUrl = nodemailer.getTestMessageUrl(info);
  return {
    messageId: info.messageId,
    mode,
    previewUrl: previewUrl || null,
  };
}
