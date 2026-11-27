"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const nodemailer_1 = __importDefault(require("nodemailer"));
const htmlToText = (html) => html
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
const sendMail = async (options) => {
    const configuredHost = process.env.SMTP_HOST ?? process.env.SMPT_HOST;
    const host = configuredHost?.trim().toLowerCase() === "gmail.com"
        ? "smtp.gmail.com"
        : configuredHost?.trim();
    const port = Number(process.env.SMTP_PORT ?? process.env.SMPT_PORT ?? 587);
    const user = process.env.SMTP_USER ?? process.env.SMPT_MAIL;
    const pass = process.env.SMTP_PASS ?? process.env.SMPT_PASSWORD;
    if (!host ||
        !Number.isInteger(port) ||
        port < 1 ||
        port > 65535 ||
        !user ||
        !pass) {
        throw new Error("Email service is not configured correctly.");
    }
    const transporter = nodemailer_1.default.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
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
exports.default = sendMail;
