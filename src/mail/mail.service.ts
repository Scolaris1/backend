import { Injectable, Logger } from '@nestjs/common';
import { Role } from '../prisma';

export type MailSendResult = {
  sent: boolean;
  /** Lien affiché en dev si SMTP indisponible */
  devUrl?: string;
};

type WelcomeMailPayload = {
  to: string;
  nom: string;
  prenom: string;
  role: string;
  setupToken: string;
};

type ResetMailPayload = {
  to: string;
  nom: string;
  prenom: string;
  resetToken: string;
};

const ROLE_LABELS: Partial<Record<Role, string>> = {
  ADMIN: 'Administrateur',
  DIRECTION: 'Direction',
  SECRETAIRE: 'Secrétaire',
  ENSEIGNANT: 'Enseignant',
  SURVEILLANT: 'CPE',
  PARENT: 'Parent',
  ELEVE: 'Élève',
};

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: import('nodemailer').Transporter | null = null;
  private transporterFailed = false;

  private get frontendUrl(): string {
    return (
      process.env.FRONTEND_URL?.split(',')[0]?.trim() ?? 'http://localhost:3000'
    );
  }

  private isDev(): boolean {
    return process.env.NODE_ENV !== 'production';
  }

  private async getTransporter(): Promise<
    import('nodemailer').Transporter | null
  > {
    if (this.transporterFailed) return null;
    if (this.transporter) return this.transporter;

    const user = process.env.MAIL_USER?.trim();
    const pass = process.env.MAIL_PASS?.replace(/\s/g, '');

    if (!user || !pass) {
      return null;
    }

    try {
      const nodemailer = await import('nodemailer');
      this.transporter = nodemailer.createTransport({
        host: process.env.MAIL_HOST?.trim() ?? 'smtp.gmail.com',
        port: parseInt(process.env.MAIL_PORT ?? '587', 10),
        secure: process.env.MAIL_SECURE === 'true',
        auth: { user, pass },
      });

      await this.transporter.verify();
      this.logger.log('Connexion SMTP établie');
    } catch (error) {
      this.transporterFailed = true;
      this.transporter = null;
      this.logger.error(
        'Configuration SMTP invalide — les liens seront loggés en console',
        error,
      );
    }

    return this.transporter;
  }

  private roleLabel(role: string): string {
    return ROLE_LABELS[role as Role] ?? role;
  }

  async sendWelcomeEmail(data: WelcomeMailPayload): Promise<MailSendResult> {
    const setupUrl = `${this.frontendUrl}/auth/setup?token=${encodeURIComponent(data.setupToken)}`;
    const roleLabel = this.roleLabel(data.role);
    const firstName = data.prenom || data.nom;

    const html = this.wrapTemplate(`
      <h2 style="margin: 0 0 8px; font-size: 24px; font-weight: 700; color: #0f172a;">
        Bienvenue${firstName ? `, ${firstName}` : ''} !
      </h2>
      <p style="margin: 0 0 4px; font-size: 14px; color: #64748b;">
        Un compte <strong style="color: #1e40af;">${roleLabel}</strong> a été créé pour vous
        sur la plateforme Scolaris.
      </p>
      <p style="margin: 0 0 28px; font-size: 14px; color: #64748b;">
        Cliquez sur le bouton ci-dessous pour choisir votre mot de passe et accéder à votre espace.
      </p>
      ${this.ctaButton(setupUrl, 'Activer mon compte')}
      ${this.infoBox([
        'Ce lien est valable <strong>72 heures</strong>.',
        "Il ne peut être utilisé <strong>qu'une seule fois</strong>.",
        "Si vous ne l'utilisez pas à temps, contactez l'administration pour un nouveau lien.",
      ])}
    `);

    return this.send({
      to: data.to,
      subject: 'Scolaris — Activez votre compte',
      html,
      actionUrl: setupUrl,
      logLabel: 'INVITATION',
    });
  }

  async sendPasswordResetEmail(
    data: ResetMailPayload,
  ): Promise<MailSendResult> {
    const resetUrl = `${this.frontendUrl}/auth/reset-password?token=${encodeURIComponent(data.resetToken)}`;
    const firstName = data.prenom || data.nom;

    const html = this.wrapTemplate(`
      <h2 style="margin: 0 0 8px; font-size: 24px; font-weight: 700; color: #0f172a;">
        Réinitialiser votre mot de passe
      </h2>
      <p style="margin: 0 0 4px; font-size: 14px; color: #64748b;">
        Bonjour${firstName ? ` ${firstName}` : ''},
      </p>
      <p style="margin: 0 0 28px; font-size: 14px; color: #64748b;">
        Nous avons reçu une demande de réinitialisation du mot de passe associé à ce compte.
        Cliquez sur le bouton ci-dessous pour choisir un nouveau mot de passe.
      </p>
      ${this.ctaButton(resetUrl, 'Réinitialiser mon mot de passe')}
      ${this.infoBox([
        'Ce lien est valable <strong>15 minutes</strong> seulement.',
        "Si vous n'avez pas demandé cette réinitialisation, ignorez cet email.",
        'Votre mot de passe actuel reste inchangé tant que vous ne cliquez pas.',
      ])}
    `);

    return this.send({
      to: data.to,
      subject: '🔐 Scolaris — Réinitialisation de mot de passe',
      html,
      actionUrl: resetUrl,
      logLabel: 'RESET',
    });
  }

  private async send(opts: {
    to: string;
    subject: string;
    html: string;
    actionUrl: string;
    logLabel: string;
  }): Promise<MailSendResult> {
    const transporter = await this.getTransporter();

    if (!transporter) {
      this.logger.warn(
        `MAIL_USER / MAIL_PASS non configurés ou SMTP invalide — ${opts.logLabel} simulé`,
      );
      this.logger.warn(`[${opts.logLabel}] ${opts.to} → ${opts.actionUrl}`);
      return {
        sent: false,
        devUrl: this.isDev() ? opts.actionUrl : undefined,
      };
    }

    try {
      await transporter.sendMail({
        from: `"Scolaris" <${process.env.MAIL_USER?.trim()}>`,
        to: opts.to,
        subject: opts.subject,
        html: opts.html,
      });
      this.logger.log(`Email ${opts.logLabel} envoyé à ${opts.to}`);
      return { sent: true };
    } catch (error) {
      this.logger.error(
        `Échec envoi email ${opts.logLabel} à ${opts.to}`,
        error,
      );
      this.logger.warn(`[${opts.logLabel}] ${opts.to} → ${opts.actionUrl}`);
      return {
        sent: false,
        devUrl: this.isDev() ? opts.actionUrl : undefined,
      };
    }
  }

  private wrapTemplate(content: string): string {
    return `
      <!DOCTYPE html>
      <html lang="fr">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </head>
      <body style="margin:0; padding:0; background:#f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9; padding: 40px 20px;">
          <tr>
            <td align="center">
              <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px;">
                <tr>
                  <td style="background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%); padding: 28px 32px; border-radius: 16px 16px 0 0;">
                    <div style="color:white; font-size:18px; font-weight:700;">🏫 Scolaris</div>
                    <div style="color:rgba(191,219,254,0.9); font-size:11px; font-weight:500;">Gestion d'établissement scolaire</div>
                  </td>
                </tr>
                <tr>
                  <td style="background:white; padding: 36px 32px 28px; border-left:1px solid #e2e8f0; border-right:1px solid #e2e8f0;">
                    ${content}
                  </td>
                </tr>
                <tr>
                  <td style="background:#f8fafc; border: 1px solid #e2e8f0; border-top:none; border-radius: 0 0 16px 16px; padding: 20px 32px; text-align:center;">
                    <p style="margin:0; font-size:12px; color:#94a3b8;">© 2025 Scolaris — Ne répondez pas à cet email.</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private ctaButton(url: string, label: string): string {
    return `
      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 24px;">
        <tr>
          <td align="center">
            <a href="${url}"
               style="display:inline-block; background:#2563eb; color:white; font-size:14px;
                      font-weight:600; padding:14px 32px; border-radius:50px; text-decoration:none;">
              ${label} →
            </a>
          </td>
        </tr>
      </table>
      <p style="margin: 0 0 24px; font-size:12px; color:#94a3b8; text-align:center;">
        Si le bouton ne fonctionne pas :<br/>
        <a href="${url}" style="color:#2563eb; word-break:break-all;">${url}</a>
      </p>
    `;
  }

  private infoBox(items: string[]): string {
    const listItems = items
      .map(
        (item) =>
          `<li style="margin-bottom:6px; font-size:13px; color:#475569;">• ${item}</li>`,
      )
      .join('');

    return `
      <div style="background:#eff6ff; border:1px solid #bfdbfe; border-radius:12px; padding:16px 20px; margin-top:8px;">
        <p style="margin:0 0 8px; font-size:13px; font-weight:600; color:#1e40af;">À savoir</p>
        <ul style="margin:0; padding:0; list-style:none;">${listItems}</ul>
      </div>
    `;
  }
}
