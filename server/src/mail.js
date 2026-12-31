import nodemailer from 'nodemailer';
import { config } from './config.js';

const transport = config.smtpUrl ? nodemailer.createTransport(config.smtpUrl) : null;

export async function sendResetLink(to, link) {
  if (!transport) {
    console.log(`Password reset link for ${to}: ${link}`);
    return;
  }
  await transport.sendMail({
    from: config.mailFrom, to, subject: 'Reset your Mogadishu Beauty password',
    text: `Open this link to choose a new password. It works for one hour.\n\n${link}\n\nIf you did not ask for this, ignore this email.`,
  });
}
