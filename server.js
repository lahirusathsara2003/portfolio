const path = require("node:path");
const express = require("express");
const rateLimit = require("express-rate-limit");
const nodemailer = require("nodemailer");

const PORTFOLIO_EMAIL = "lahirusathsara2003hiru@gmail.com";
const MAX_NAME_LENGTH = 80;
const MAX_EMAIL_LENGTH = 254;
const MAX_MESSAGE_LENGTH = 5000;

function createApp(transporter) {
  if (!transporter || typeof transporter.sendMail !== "function") {
    throw new TypeError("A mail transporter with a sendMail method is required.");
  }

  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "10kb" }));
  app.use(
    "/api/contact",
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 5,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: { error: "Too many messages have been sent. Please try again later." },
    }),
  );

  app.post("/api/contact", async (req, res) => {
    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return res.status(400).json({ error: "Please provide a valid message." });
    }

    const { name, email, message, website } = body;
    if (typeof website === "string" && website.trim()) {
      return res.status(400).json({ error: "Please provide a valid message." });
    }

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof message !== "string"
    ) {
      return res.status(400).json({ error: "Please complete all contact fields." });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();
    const validEmail = /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(cleanEmail);

    if (
      !cleanName ||
      cleanName.length > MAX_NAME_LENGTH ||
      /[\r\n]/.test(cleanName) ||
      cleanEmail.length > MAX_EMAIL_LENGTH ||
      !validEmail ||
      !cleanMessage ||
      cleanMessage.length > MAX_MESSAGE_LENGTH
    ) {
      return res.status(400).json({ error: "Please check your name, email, and message, then try again." });
    }

    try {
      const result = await transporter.sendMail({
        from: process.env.SMTP_USER,
        to: PORTFOLIO_EMAIL,
        replyTo: cleanEmail,
        subject: `Portfolio message from ${cleanName}`,
        text: `${cleanMessage}\n\nFrom: ${cleanName}\nEmail: ${cleanEmail}`,
      });

      if (!result.accepted || result.accepted.length === 0) {
        throw new Error("The mail server did not accept the recipient.");
      }

      return res.status(202).json({ message: "Thanks — your message has been sent to my inbox." });
    } catch (error) {
      console.error("Email delivery failed.", error);
      return res.status(502).json({
        error: "Your message could not be delivered right now. Please try again or email me directly.",
      });
    }
  });

  app.get(["/", "/index.html"], (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
  });
  app.get("/styles.css", (req, res) => {
    res.sendFile(path.join(__dirname, "styles.css"));
  });
  app.get("/script.js", (req, res) => {
    res.sendFile(path.join(__dirname, "script.js"));
  });
  app.use("/assets", express.static(path.join(__dirname, "assets"), { dotfiles: "deny" }));

  app.use((req, res) => {
    res.status(404).json({ error: "Not found." });
  });

  app.use((error, req, res, next) => {
    if (res.headersSent) {
      return next(error);
    }
    if (error.type === "entity.parse.failed") {
      return res.status(400).json({ error: "Please send valid JSON." });
    }
    if (error.type === "entity.too.large") {
      return res.status(413).json({ error: "The submitted message is too large." });
    }

    console.error("Unhandled server error.", error);
    return res.status(500).json({ error: "The server could not process your request." });
  });

  return app;
}

function createTransporter(env = process.env) {
  const required = ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS"];
  const missing = required.filter((key) => !env[key]);
  if (missing.length) {
    throw new Error(`Missing SMTP configuration: ${missing.join(", ")}. Set these values in your .env file.`);
  }

  const port = Number(env.SMTP_PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("SMTP_PORT must be a valid port number.");
  }

  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: port === 587,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });
}

if (require.main === module) {
  require("dotenv").config();

  try {
    const transporter = createTransporter();
    const app = createApp(transporter);
    const port = Number(process.env.PORT || 3000);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error("PORT must be a valid port number.");
    }

    app.listen(port, () => {
      console.log(`Portfolio server listening on http://localhost:${port}`);
    });
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { createApp, createTransporter };
