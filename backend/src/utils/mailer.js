const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 465,
  secure: (Number(process.env.SMTP_PORT) || 465) === 465,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

const esc = (s) => String(s || '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

// to: owner email, otp: 6 digits, ctx: { username, restaurant }
exports.sendOtpEmail = async (to, otp, ctx = {}) => {
  const restaurant = esc(ctx.restaurant);
  const username = esc(ctx.username);

  const html = `
  <div style="margin:0;padding:24px 12px;background:#FFF4E6;font-family:Arial,Helvetica,sans-serif;color:#2A1230">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;margin:0 auto">
      <tr>
        <td style="background:#4B1E4D;border-radius:20px 20px 0 0;padding:22px 28px">
          <span style="font-size:24px;color:#FFFFFF;letter-spacing:-0.5px">in<b style="font-weight:900">print</b>order</span>
        </td>
      </tr>
      <tr>
        <td style="background:#FFFCF7;border:1px solid #E8D9C5;border-top:0;border-radius:0 0 20px 20px;padding:28px">
          <h2 style="margin:0 0 8px;font-size:22px;color:#2A1230">Reset your password</h2>
          <p style="margin:0 0 20px;font-size:15px;line-height:1.5;color:#6B5470">
            A password reset was requested${restaurant ? ' for <b style="color:#2A1230">' + restaurant + '</b>' : ''}${username ? ' (user <b style="color:#2A1230">' + username + '</b>)' : ''}.
            Use this OTP to continue:
          </p>
          <div style="text-align:center;margin:0 0 20px">
            <span style="display:inline-block;padding:14px 26px;border-radius:14px;background:#F3E9F4;color:#4B1E4D;font-size:34px;font-weight:bold;letter-spacing:8px">${esc(otp)}</span>
          </div>
          <p style="margin:0 0 8px;font-size:14px;color:#2A1230">This OTP is valid for <b>10 minutes</b>. Do not share it with anyone.</p>
          <p style="margin:0;font-size:13px;line-height:1.5;color:#6B5470">If you did not request this, you can ignore this email. Your password will not change.</p>
        </td>
      </tr>
      <tr>
        <td style="padding:16px 8px;text-align:center;font-size:12px;color:#6B5470">inprintorder &middot; POS for restaurants and cafes</td>
      </tr>
    </table>
  </div>`;

  const text =
    'Your inprintorder password reset OTP is ' + otp + '.\n' +
    (ctx.restaurant ? 'Restaurant: ' + ctx.restaurant + '\n' : '') +
    (ctx.username ? 'User: ' + ctx.username + '\n' : '') +
    'It is valid for 10 minutes. Do not share it with anyone.\n' +
    'If you did not request this, ignore this email.';

  await transporter.sendMail({
    from: `"inprintorder" <${process.env.SMTP_USER}>`,
    to,
    subject: 'Your inprintorder password reset OTP',
    text,
    html,
  });
};