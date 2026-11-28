
import { Router } from 'express';
import nodemailer from 'nodemailer';

const router = Router();

const escapeHtml = (value = '') =>
  String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);

router.post('/contact', async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;

    // Validate customer input
    if (
      !name?.trim() ||
      !email?.trim() ||
      !subject?.trim() ||
      !message?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please complete all support form fields.'
      });
    }

    if (
      name.length > 100 ||
      email.length > 254 ||
      subject.length > 150 ||
      message.length > 3000
    ) {
      return res.status(400).json({
        success: false,
        message: 'One or more fields exceed the allowed length.'
      });
    }

    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!validEmail.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.'
      });
    }

    const {
      SMTP_HOST,
      SMTP_PORT,
      SMTP_SECURE,
      SMTP_USER,
      SMTP_PASS,
      SMTP_FROM,
      SUPPORT_EMAIL
    } = process.env;

    if (
      !SMTP_HOST ||
      !SMTP_USER ||
      !SMTP_PASS ||
      !SUPPORT_EMAIL
    ) {
      console.error('Support email configuration is incomplete.');

      return res.status(503).json({
        success: false,
        message: 'Customer support email is temporarily unavailable.'
      });
    }

    const port = Number(SMTP_PORT || 587);

    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port,
      secure: SMTP_SECURE === 'true' || port === 465,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS
      }
    });

    const safeName = escapeHtml(name.trim());
    const safeEmail = escapeHtml(email.trim());
    const safeSubject = escapeHtml(subject.trim());
    const safeMessage = escapeHtml(message.trim()).replace(/\n/g, '<br>');

    await transporter.sendMail({
      from: SMTP_FROM || SMTP_USER,
      to: SUPPORT_EMAIL,
      replyTo: email.trim(),
      subject: `[ShopSphere Support] ${subject.trim()}`,
      text: `
New ShopSphere customer support request

Customer: ${name.trim()}
Email: ${email.trim()}
Subject: ${subject.trim()}

Message:
${message.trim()}
      `,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#243c30">
          <div style="background:#145b3c;padding:20px;color:white">
            <h2 style="margin:0">ShopSphere Customer Support</h2>
          </div>

          <div style="padding:24px;background:#f7faf8">
            <h3>New support request</h3>

            <p><strong>Customer:</strong> ${safeName}</p>
            <p><strong>Email:</strong> ${safeEmail}</p>
            <p><strong>Subject:</strong> ${safeSubject}</p>

            <div style="background:white;padding:16px;border-radius:8px">
              <strong>Message</strong>
              <p style="line-height:1.7">${safeMessage}</p>
            </div>

            <p style="color:#718078;font-size:12px">
              Reply directly to this email to contact the customer.
            </p>
          </div>
        </div>
      `
    });

    return res.status(200).json({
      success: true,
      message: 'Your support request has been sent successfully.'
    });

  } catch (error) {
    console.error('Support email error:', {
      message: error.message,
      code: error.code
    });

    return res.status(500).json({
      success: false,
      message: 'Unable to send your support request. Please try again later.'
    });
  }
});

export default router;
