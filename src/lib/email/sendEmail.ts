import nodemailer from "nodemailer";

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

// Never throws: by the time an email is sent the change it describes has
// already been saved, so a mail problem is logged rather than reported as a
// failed request.
export async function sendEmail(message: EmailMessage) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM } =
    process.env;

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    console.warn(
      `Email skipped ("${message.subject}"): SMTP_HOST, SMTP_USER and SMTP_PASS are not all set`
    );
    return;
  }

  const port = Number(SMTP_PORT) || 587;

  try {
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port,
      secure: port === 465,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
    });

    await transporter.sendMail({
      from: EMAIL_FROM || SMTP_USER,
      ...message,
    });
  } catch (error) {
    console.error("Email error:", error);
  }
}
