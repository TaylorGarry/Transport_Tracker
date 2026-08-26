import nodemailer from "nodemailer";
import { env } from "../config/env";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

const hasSmtpConfig = () => Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);

export const sendEmail = async (message: EmailMessage) => {
  if (!hasSmtpConfig()) {
    throw new Error("SMTP is not configured.");
  }

  const transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: {
      user: env.smtp.user,
      pass: env.smtp.pass,
    },
  });

  await transporter.sendMail({
    from: env.smtp.user,
    ...message,
  });
};
