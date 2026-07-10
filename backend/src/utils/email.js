import nodemailer from "nodemailer";

let cachedTransporter = null;

function buildTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT) || 587;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

export function isEmailConfigured() {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

export async function sendMail({ to, subject, text, html }) {
  if (!isEmailConfigured()) return { sent: false, reason: "smtp-not-configured" };
  if (!cachedTransporter) cachedTransporter = buildTransporter();
  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  try {
    const info = await cachedTransporter.sendMail({ from, to, subject, text, html });
    return { sent: true, messageId: info.messageId };
  } catch (err) {
    console.warn("[email] sendMail failed:", err.message);
    return { sent: false, reason: err.message };
  }
}

export function renderOrderEmail(order, settings) {
  const lines = order.items
    .map(
      (it) =>
        `${it.qty}× ${it.name}${it.size ? ` (${it.size})` : ""}${it.color ? `, ${it.color}` : ""} — ${(it.price * it.qty).toFixed(2)}`,
    )
    .join("\n");
  const text = [
    `Hi ${order.customerName},`,
    "",
    `Thanks for your order at ${settings.businessName || "our store"}!`,
    `Order ID: ${order._id}`,
    "",
    "Items:",
    lines,
    "",
    `Subtotal: ${order.subtotal.toFixed(2)}`,
    order.discount ? `Discount${order.couponCode ? ` (${order.couponCode})` : ""}: -${order.discount.toFixed(2)}` : "",
    `Delivery: ${order.deliveryFee.toFixed(2)}`,
    `Total: ${order.total.toFixed(2)}`,
    "",
    order.deliveryType === "delivery"
      ? `We will deliver to: ${order.address}, ${order.city}`
      : "Please come pick up your order at our store.",
    settings.phone ? `Questions? Call us at ${settings.phone}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  return { subject: `Order confirmation — ${settings.businessName || "Local Clothing Shop"}`, text };
}
