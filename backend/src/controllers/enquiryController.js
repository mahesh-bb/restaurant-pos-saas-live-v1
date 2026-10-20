const nodemailer = require('nodemailer');

const hits = new Map(); // ip -> [timestamps]

function tooMany(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 3600000);
  if (list.length >= 5) { hits.set(ip, list); return true; }
  list.push(now);
  hits.set(ip, list);
  return false;
}

exports.enquiry = async (req, res) => {
  try {
    const b = req.body || {};
    if (b.website) return res.json({ ok: true }); // honeypot: bots fill this

    const ip = (req.headers['x-forwarded-for'] || req.ip || '').toString().split(',')[0].trim();
    if (tooMany(ip)) {
      return res.status(429).json({ message: 'Too many enquiries. Please try again later.' });
    }

    const name = String(b.name || '').trim();
    const phone = String(b.phone || '').replace(/[\s-]/g, '').replace(/^(\+91|91|0)(?=\d{10}$)/, '');
    const type = String(b.type || '').trim();
    const city = String(b.city || '').trim();
    const email = String(b.email || '').trim();
    const message = String(b.message || '').trim();

    if (name.length < 2 || name.length > 80) return res.status(400).json({ message: 'Please enter your name.' });
    if (!/^[6-9]\d{9}$/.test(phone)) return res.status(400).json({ message: 'Enter a valid 10-digit mobile number.' });
    if (!type) return res.status(400).json({ message: 'Please select your business type.' });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return res.status(400).json({ message: 'Enter a valid email address.' });
    if (message.length > 1000) return res.status(400).json({ message: 'Message is too long.' });

    const smtpUser = process.env.SMTP_USER || process.env.EMAIL_USER;
    const smtpPass = process.env.SMTP_PASS || process.env.EMAIL_PASS;
    const smtpPort = Number(process.env.SMTP_PORT || 465);
    const transporter = process.env.SMTP_HOST
      ? nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: smtpPort,
          secure: smtpPort === 465,
          auth: { user: smtpUser, pass: smtpPass },
        })
      : nodemailer.createTransport({ service: 'gmail', auth: { user: smtpUser, pass: smtpPass } });

    const text = [
      `Name: ${name}`,
      `Phone: ${phone}`,
      `Business type: ${type}`,
      `City: ${city || '-'}`,
      `Email: ${email || '-'}`,
      '',
      message || '(no message)',
    ].join('\n');

    await transporter.sendMail({
      from: `"inprintorder website" <${smtpUser}>`,
      to: process.env.ENQUIRY_TO || 'hello@inprintorder.com',
      replyTo: email || undefined,
      subject: `Demo enquiry - ${name}`,
      text,
    });

    res.json({ ok: true });
  } catch (err) {
    console.error('enquiry error:', err.message);
    res.status(500).json({ message: 'Could not send your enquiry. Please try again.' });
  }
};