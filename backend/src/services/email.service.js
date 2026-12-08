import nodemailer from "nodemailer";

let transporter;

const createSmtpTransporter = () => {
  const requiredVariables = [
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_USER",
    "SMTP_PASSWORD",
    "SMTP_FROM",
  ];

  for (const variable of requiredVariables) {
    if (!process.env[variable]) {
      throw new Error(`Falta configurar la variable ${variable}`);
    }
  }

  const port = Number(process.env.SMTP_PORT);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("SMTP_PORT debe ser un puerto válido");
  }

  if (!["true", "false"].includes(process.env.SMTP_SECURE)) {
    throw new Error("SMTP_SECURE debe ser true o false");
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD,
    },
  });
};

export const getEmailTransporter = async () => {
  if (transporter) return transporter;

  const smtpConfigured = [
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_USER",
    "SMTP_PASSWORD",
    "SMTP_FROM",
  ].some((variable) => process.env[variable]);

  if (smtpConfigured) {
    transporter = createSmtpTransporter();
    return transporter;
  }

  const testAccount = await nodemailer.createTestAccount();

  transporter = nodemailer.createTransport({
    host: "smtp.ethereal.email",
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });

  return transporter;
};

const sendWithResend = async ({ to, subject, text, html }) => {
  const { RESEND_API_KEY, RESEND_FROM } = process.env;

  if (!RESEND_API_KEY || !RESEND_FROM) {
    throw new Error("Falta configurar RESEND_API_KEY o RESEND_FROM");
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: RESEND_FROM,
      to: [to],
      subject,
      text,
      html,
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    const error = new Error("Resend rechazó el envío del correo");
    error.code = `RESEND_HTTP_${response.status}`;
    throw error;
  }

  return response.json();
};

export const sendEmail = async ({ to, subject, text, html }) => {
  if (process.env.NODE_ENV === "production") {
    return sendWithResend({ to, subject, text, html });
  }

  const mailer = await getEmailTransporter();

  const info = await mailer.sendMail({
    from:
      process.env.SMTP_FROM ||
      '"Gestión de Notas" <no-reply@gestion-notas.local>',
    to,
    subject,
    text,
    html,
  });

  console.log("Correo de prueba:", nodemailer.getTestMessageUrl(info));

  return info;
};
