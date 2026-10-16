const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

exports.sendOtpEmail = async (to, otp) => {
  await transporter.sendMail({
    from: `"Restaurant POS" <${process.env.EMAIL_USER}>`,
    to,
    subject: 'Password Reset OTP - Restaurant POS',
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2>🍽️ Restaurant POS</h2>
        <p>તમારો password reset OTP:</p>
        <h1 style="letter-spacing: 4px; color: #a3271b;">${otp}</h1>
        <p>આ OTP <b>10 મિનિટ</b> માટે જ valid છે.</p>
        <p style="color: #888; font-size: 12px;">જો તમે આ request નથી કરી, તો આ email ignore કરો.</p>
      </div>
    `
  });
};