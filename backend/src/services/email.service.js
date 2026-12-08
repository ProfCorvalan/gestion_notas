import nodemailer from "nodemailer";

let transporter;

const createProductionTransporter = () => {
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
  if (transporter) {
    return transporter;
  }

  const smtpConfigured = [
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_USER",
    "SMTP_PASSWORD",
    "SMTP_FROM",
  ].some((variable) => process.env[variable]);

  if (process.env.NODE_ENV === "production" || smtpConfigured) {
    transporter = createProductionTransporter();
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

export const sendEmail = async ({ to, subject, text, html }) => {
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

  if (process.env.NODE_ENV !== "production") {
    console.log("Correo de prueba:", nodemailer.getTestMessageUrl(info));
  }

  return info;
};
