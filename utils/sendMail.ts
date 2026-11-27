import nodemailer from "nodemailer";

interface MailOptions {
  email: string;
  subject: string;
  message: string;
}

const htmlToText = (html: string) =>
  html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, "$2 ($1)")
    .replace(/<\/(p|div|tr|h[1-6]|li|table)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s+/g, "\n")
    .trim();

const sendMail = async (options: MailOptions): Promise<void> => {
  const configuredHost = process.env.SMTP_HOST ?? process.env.SMPT_HOST;
  const host = configuredHost?.trim().toLowerCase() === "gmail.com"
    ? "smtp.gmail.com"
    : configuredHost?.trim();
  const port = Number(process.env.SMTP_PORT ?? process.env.SMPT_PORT ?? 587);
  const user = process.env.SMTP_USER ?? process.env.SMPT_MAIL;
  const pass = process.env.SMTP_PASS ?? process.env.SMPT_PASSWORD;

  if (
    !host ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65_535 ||
    !user ||
    !pass
  ) {
    throw new Error("Email service is not configured correctly.");
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
    connectionTimeout: 8_000,
    greetingTimeout: 8_000,
    socketTimeout: 10_000,
  });

  const mailOptions = {
    from: { name: "Pshop", address: user },
    to: options.email,
    subject: options.subject,
    html: options.message,
    text: htmlToText(options.message),
  };

  await transporter.sendMail(mailOptions);
};

export default sendMail;
