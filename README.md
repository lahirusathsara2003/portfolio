<<<<<<< HEAD
# Lahiru Sathsara — Portfolio

The portfolio is served by a small Node.js backend. The contact form uses SMTP to send messages to `lahirusathsara2003hiru@gmail.com`; it does not open the visitor's email app.

## Run locally

1. Install Node.js 18 or newer.
2. In this folder, install dependencies:

   ```powershell
   npm install
   ```

3. Copy `.env.example` to `.env`, then set your SMTP host, port, account, and password in `.env`.
   - For Gmail, use `SMTP_HOST=smtp.gmail.com` and `SMTP_PORT=587`, with a Google App Password (requires 2-Step Verification), not your normal account password.
   - Keep `.env` private; it is excluded from Git. Never share SMTP credentials in chat or commit them.
4. Start the website:

   ```powershell
   npm start
   ```

5. Open `http://localhost:3000`. Do not open `index.html` directly; the form needs the Node.js server to send email.

The form cannot send email until valid SMTP settings are configured. To deploy, use a host that supports Node.js and set the SMTP values as private environment variables in its settings.

## Run tests

```powershell
npm test
```
=======
# portfolio
My Portfolio
>>>>>>> 91cb2df3c67f4b219b3dbcc9271e483180ded37c
