import nodemailer from 'nodemailer';
import { prisma } from '../config/db';
import { env, isSmtpConfigured } from '../config/env';

export interface SendMailInput {
  module: 'HR' | 'ACCOUNTANT';
  to: string;
  recipientName: string;
  subject: string;
  text: string;
  html: string;
  attachments?: Array<{
    filename: string;
    content: Buffer;
    contentType?: string;
  }>;
}

export interface SendMailResult {
  status: 'SENT' | 'QUEUED_PREVIEW' | 'FAILED';
  logId: number;
  errorMessage?: string;
}

let cachedTransporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter | null {
  if (!isSmtpConfigured()) return null;
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  }
  return cachedTransporter;
}

/**
 * Sends email via SMTP when configured, and always writes a persisted EmailLog
 * entry so both modules can audit and preview generated emails.
 */
export async function sendPlatformEmail(input: SendMailInput): Promise<SendMailResult> {
  const transporter = getTransporter();
  const attachmentName = input.attachments?.[0]?.filename ?? null;

  let status: 'SENT' | 'QUEUED_PREVIEW' | 'FAILED' = 'QUEUED_PREVIEW';
  let errorMessage: string | undefined;

  if (transporter) {
    try {
      await transporter.sendMail({
        from: env.smtp.from,
        to: input.to,
        subject: input.subject,
        text: input.text,
        html: input.html,
        attachments: input.attachments,
      });
      status = 'SENT';
    } catch (err) {
      status = 'FAILED';
      errorMessage = err instanceof Error ? err.message : 'Unknown SMTP error';
    }
  }

  const log = await prisma.emailLog.create({
    data: {
      module: input.module,
      recipientEmail: input.to,
      recipientName: input.recipientName,
      subject: input.subject,
      bodyPreview: input.text.slice(0, 500),
      htmlBody: input.html,
      attachmentName,
      status,
      errorMessage: errorMessage ?? null,
    },
  });

  return { status, logId: log.id, errorMessage };
}
