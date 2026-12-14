const nodemailer = require('nodemailer');

function createTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

async function sendOtpEmail(toEmail, otpCode, purpose) {
  const subject =
    purpose === 'register'
      ? 'Verify your email — AI-Powered Healthcare Waste Management System'
      : 'Password Reset OTP — AI-Powered Healthcare Waste Management System';

  const actionLabel =
    purpose === 'register'
      ? 'complete your registration'
      : 'reset your password';

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
      <h2 style="color:#0f766e;margin-top:0;">Email Verification Code</h2>
      <p style="color:#334155;font-size:14px;">
        Use the 6-digit OTP below to ${actionLabel}. This code expires in <strong>10 minutes</strong>.
      </p>
      <div style="background:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;padding:16px;text-align:center;margin:20px 0;">
        <span style="font-size:28px;font-weight:bold;letter-spacing:6px;color:#0f766e;">${otpCode}</span>
      </div>
      <p style="color:#64748b;font-size:12px;margin-bottom:0;">
        If you did not request this code, you can safely ignore this email.
      </p>
    </div>
  `;

  const transporter = createTransporter();
  if (!transporter) {
    console.log(`\n[DEV EMAIL PREVIEW] To: ${toEmail} | Purpose: ${purpose} | OTP: ${otpCode}\n`);
    return { delivered: false, devPreview: true };
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: toEmail,
    subject,
    html,
  });

  return { delivered: true, devPreview: false };
}

async function sendAccountApprovalEmail(toEmail, fullName, roleLabel, hospitalName, approved) {
  const subject = approved
    ? 'Account Approved — AI-Powered Healthcare Waste Management System'
    : 'Registration Request Update — AI-Powered Healthcare Waste Management System';

  const html = approved
    ? `
      <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
        <h2 style="color:#059669;margin-top:0;">Account Approved & Created!</h2>
        <p style="color:#334155;font-size:14px;">Hello <strong>${fullName || 'User'}</strong>,</p>
        <p style="color:#334155;font-size:14px;">
          Your registration request as <strong>${roleLabel}</strong>${hospitalName ? ` for <strong>${hospitalName}</strong>` : ''} has been approved.
          Your account has been successfully created and is now active.
        </p>
        <p style="color:#334155;font-size:14px;">
          You can now sign in using your registered email (<strong>${toEmail}</strong>) and password.
        </p>
      </div>
    `
    : `
      <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
        <h2 style="color:#dc2626;margin-top:0;">Registration Request Not Approved</h2>
        <p style="color:#334155;font-size:14px;">Hello <strong>${fullName || 'User'}</strong>,</p>
        <p style="color:#334155;font-size:14px;">
          Your registration request as <strong>${roleLabel}</strong>${hospitalName ? ` for <strong>${hospitalName}</strong>` : ''} was not approved at this time.
          Please contact your administrator for more details.
        </p>
      </div>
    `;

  const transporter = createTransporter();
  if (!transporter) {
    console.log(
      `\n[DEV EMAIL PREVIEW] To: ${toEmail} | Subject: ${subject} | Status: ${approved ? 'APPROVED' : 'REJECTED'}\n`
    );
    return { delivered: false, devPreview: true };
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: toEmail,
    subject,
    html,
  });

  return { delivered: true, devPreview: false };
}

module.exports = { sendOtpEmail, sendAccountApprovalEmail };
