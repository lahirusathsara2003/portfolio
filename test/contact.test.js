const assert = require("node:assert/strict");
const test = require("node:test");
const { createApp, createTransporter } = require("../server");

async function withServer(app, run) {
  const server = await new Promise((resolve, reject) => {
    const instance = app.listen(0, "127.0.0.1", () => resolve(instance));
    instance.once("error", reject);
  });

  try {
    await run(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

test("the Node server can create an SMTP transporter from environment settings", () => {
  const transporter = createTransporter({
    SMTP_HOST: "smtp.example.com",
    SMTP_PORT: "587",
    SMTP_USER: "lahiru@example.com",
    SMTP_PASS: "test-password",
  });

  assert.equal(typeof transporter.sendMail, "function");
  assert.equal(transporter.options.requireTLS, true);
});

test("the Node server serves the portfolio and its frontend assets", async () => {
  const app = createApp({
    async sendMail() {
      return { accepted: ["lahirusathsara2003hiru@gmail.com"] };
    },
  });

  await withServer(app, async (baseUrl) => {
    const [page, stylesheet, script] = await Promise.all([
      fetch(baseUrl),
      fetch(`${baseUrl}/styles.css`),
      fetch(`${baseUrl}/script.js`),
    ]);

    assert.equal(page.status, 200);
    assert.match(await page.text(), /Send message/);
    assert.equal(stylesheet.status, 200);
    assert.equal(script.status, 200);
    assert.match(await script.text(), /\/api\/contact/);
  });
});

test("valid contact messages are delivered to Lahiru with the sender as reply-to", async () => {
  const sentMessages = [];
  const app = createApp({
    async sendMail(mail) {
      sentMessages.push(mail);
      return { accepted: [mail.to] };
    },
  });

  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "  Alex  ",
        email: "alex@example.com",
        message: "  Hello Lahiru!  ",
        website: "",
      }),
    });

    assert.equal(response.status, 202);
    assert.match((await response.json()).message, /sent to my inbox/i);
    assert.equal(sentMessages.length, 1);
    assert.equal(sentMessages[0].to, "lahirusathsara2003hiru@gmail.com");
    assert.equal(sentMessages[0].replyTo, "alex@example.com");
    assert.match(sentMessages[0].text, /^Hello Lahiru!/);
    assert.match(sentMessages[0].subject, /Alex/);
  });
});

test("invalid and honeypot submissions are rejected without sending email", async () => {
  let sendCount = 0;
  const app = createApp({
    async sendMail() {
      sendCount += 1;
      return { accepted: ["lahirusathsara2003hiru@gmail.com"] };
    },
  });

  await withServer(app, async (baseUrl) => {
    const invalidMessages = [
      { name: "", email: "alex@example.com", message: "Hello" },
      { name: "Alex", email: "not-an-email", message: "Hello" },
      { name: "Alex", email: "alex@example.com", message: "Hello", website: "spam" },
    ];

    for (const payload of invalidMessages) {
      const response = await fetch(`${baseUrl}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      assert.equal(response.status, 400);
    }
  });

  assert.equal(sendCount, 0);
});

test("SMTP failures return a clear delivery error", async () => {
  const app = createApp({
    async sendMail() {
      throw new Error("SMTP unavailable");
    },
  });

  const originalConsoleError = console.error;
  console.error = () => {};
  try {
    await withServer(app, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Alex",
          email: "alex@example.com",
          message: "Hello",
        }),
      });

      assert.equal(response.status, 502);
      assert.match((await response.json()).error, /email me directly/i);
    });
  } finally {
    console.error = originalConsoleError;
  }
});
