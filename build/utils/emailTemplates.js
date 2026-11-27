"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withdrawalPaidEmail = exports.withdrawalRequestedEmail = exports.passwordResetCodeEmail = exports.activationEmail = void 0;
const BRAND = "#0b2f5f";
const ORANGE = "#ff5a1f";
const MUTED = "#64748b";
const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    };
    return entities[character];
});
const emailLayout = ({ preheader, eyebrow, title, content, action }) => {
    const year = new Date().getFullYear();
    const safeActionUrl = action ? escapeHtml(action.url) : "";
    return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light">
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f1f5fb;font-family:Arial,Helvetica,sans-serif;color:${BRAND};-webkit-text-size-adjust:100%;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f1f5fb;">
      <tr>
        <td align="center" style="padding:32px 14px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;background-color:#ffffff;border:1px solid #e4ebf5;border-radius:18px;overflow:hidden;">
            <tr>
              <td style="padding:22px 32px;background-color:${BRAND};">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
                  <td align="left" style="font-size:24px;line-height:30px;font-weight:800;letter-spacing:-1px;color:#ffffff;">P<span style="color:#ff8a32;">shop</span></td>
                  <td align="right" style="font-size:9px;line-height:14px;font-weight:700;letter-spacing:1px;color:#d6e5fb;white-space:nowrap;">SHOP WITH CONFIDENCE</td>
                </tr></table>
              </td>
            </tr>
            <tr>
              <td style="padding:36px 36px 12px;">
                <p style="margin:0 0 10px;font-size:11px;line-height:16px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${ORANGE};">${escapeHtml(eyebrow)}</p>
                <h1 style="margin:0;font-size:28px;line-height:36px;letter-spacing:-0.6px;color:${BRAND};">${escapeHtml(title)}</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 36px 20px;font-size:15px;line-height:25px;color:#475569;">
                ${content}
                ${action ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:24px 0 8px;"><tr><td align="center" bgcolor="${ORANGE}" style="border-radius:10px;"><a href="${safeActionUrl}" style="display:inline-block;padding:14px 24px;border:1px solid ${ORANGE};border-radius:10px;font-size:15px;line-height:20px;font-weight:700;text-decoration:none;color:#ffffff;">${escapeHtml(action.label)}</a></td></tr></table>` : ""}
              </td>
            </tr>
            <tr>
              <td style="padding:0 36px;"><div style="height:1px;background-color:#e8eef6;"></div></td>
            </tr>
            <tr>
              <td style="padding:20px 36px 26px;font-size:12px;line-height:19px;color:${MUTED};">
                Need help? Contact <a href="mailto:admin@pshop.com.ng" style="color:${BRAND};font-weight:700;text-decoration:none;">Pshop Support</a>.<br>
                &copy; ${year} Pshop. All rights reserved.
              </td>
            </tr>
          </table>
          <p style="margin:16px 0 0;font-size:11px;line-height:17px;color:#94a3b8;">This email was sent because of activity on your Pshop account.</p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
};
const activationEmail = (name, accountType, activationUrl) => emailLayout({
    preheader: "One quick step to activate your Pshop account.",
    eyebrow: accountType === "seller" ? "Seller account" : "Welcome to Pshop",
    title: "Let’s get you started",
    content: `<p style="margin:0 0 16px;">Hi ${escapeHtml(name)},</p>
      <p style="margin:0 0 16px;">Thanks for joining Pshop${accountType === "seller" ? " as a seller" : ""}. Confirm your email address to activate your account and get started.</p>
      <p style="margin:0;color:#64748b;font-size:13px;line-height:21px;">For your security, this activation link is time-limited. If you did not create this account, you can ignore this email.</p>`,
    action: { label: "Activate my account", url: activationUrl },
});
exports.activationEmail = activationEmail;
const passwordResetCodeEmail = (name, code) => emailLayout({
    preheader: "Your Pshop password reset code is ready.",
    eyebrow: "Password assistance",
    title: "Reset your password",
    content: `<p style="margin:0 0 16px;">Hi ${escapeHtml(name)},</p>
      <p style="margin:0 0 20px;">Enter this code in the password reset screen to choose a new password:</p>
      <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 20px;"><tr><td align="center" style="padding:15px 22px;border:1px solid #dce7f5;border-radius:12px;background-color:#f5f8fd;color:${BRAND};font-size:30px;line-height:38px;font-weight:800;letter-spacing:9px;">${escapeHtml(code)}</td></tr></table>
      <p style="margin:0 0 14px;font-size:14px;line-height:22px;color:#64748b;">This code expires in <strong style="color:${BRAND};">10 minutes</strong> and can only be used once.</p>
      <p style="margin:0;font-size:13px;line-height:21px;color:#64748b;">If you didn’t request a password reset, ignore this email. Your password will stay the same.</p>`,
});
exports.passwordResetCodeEmail = passwordResetCodeEmail;
const withdrawalRequestedEmail = (name, amount, method = "bank") => emailLayout({
    preheader: "We’ve received your Pshop payout request.",
    eyebrow: "Seller payout",
    title: "Withdrawal requested",
    content: `<p style="margin:0 0 16px;">Hi ${escapeHtml(name)},</p>
      <p style="margin:0 0 18px;">Your withdrawal request has been received and is being processed.</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 18px;border:1px solid #e4ebf5;border-radius:12px;background-color:#f8fafd;"><tr><td style="padding:16px 18px;"><span style="display:block;font-size:11px;line-height:17px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#64748b;">Requested amount</span><strong style="display:block;margin-top:4px;font-size:23px;line-height:30px;color:${BRAND};">$${escapeHtml(amount)}</strong></td></tr></table>
      <p style="margin:0;font-size:13px;line-height:21px;color:#64748b;">${method === "stripe" ? "After approval, the funds will be transferred to your connected Stripe account. Stripe payout timing depends on your account settings." : "Payouts usually take 3–7 business days, depending on your bank."}</p>`,
});
exports.withdrawalRequestedEmail = withdrawalRequestedEmail;
const withdrawalPaidEmail = (name, amount, method = "bank") => emailLayout({
    preheader: "Your Pshop seller payout has been sent.",
    eyebrow: "Seller payout",
    title: "Your payout is on its way",
    content: `<p style="margin:0 0 16px;">Hi ${escapeHtml(name)},</p>
      <p style="margin:0 0 18px;">Your withdrawal has been approved and sent to your payment account.</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 18px;border:1px solid #d8f0e4;border-radius:12px;background-color:#f2fbf6;"><tr><td style="padding:16px 18px;"><span style="display:block;font-size:11px;line-height:17px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#55806a;">Payout amount</span><strong style="display:block;margin-top:4px;font-size:23px;line-height:30px;color:#147044;">$${escapeHtml(amount)}</strong></td></tr></table>
      <p style="margin:0;font-size:13px;line-height:21px;color:#64748b;">${method === "stripe" ? "The funds were sent to your connected Stripe account. Stripe will pay them out according to your account’s payout schedule." : "Your bank’s processing time may vary, but payouts usually arrive within 3–7 business days."}</p>`,
});
exports.withdrawalPaidEmail = withdrawalPaidEmail;
