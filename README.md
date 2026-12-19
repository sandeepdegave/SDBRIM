# SDBRIM.com (Cloudflare Workers + D1)

SDBRIM answers questions from your knowledge documents first, then from websites, and shows where every answer came from. This folder is the website version. It runs on Cloudflare's free plan: a **Worker** (the app) and a **D1 database** (documents, Q&A log, settings).

- **Visitors** use the chat. They can rate answers.
- **Admins** sign in with a password to upload documents, see the Q&A board and analytics, and change settings.
- **Web search** works without an API key (free DuckDuckGo search). With an Anthropic API key you also get Claude answers (Smart to Max), text read from images, and Claude web search.

What you need: a free Cloudflare account, a free GitHub account, and the domain sdbrim.com, registered at Hostinger.

---

## Part 1 – Put the app on Cloudflare (about 15 minutes, nothing to install)

### 1. Create the database
1. Log in at **dash.cloudflare.com**.
2. Go to **Storage & Databases → D1 SQL Database → Create database**.
3. Name it `sdbrim` and click **Create**.
4. Copy the **Database ID** shown on the next page.

### 2. Put the code on GitHub
1. On **github.com**, click **New repository**. Name it `sdbrim`, choose **Private**, and click **Create repository**.
2. Click **uploading an existing file**. Drag in **everything inside this folder** (`src`, `public`, `wrangler.jsonc`, `package.json`, `README.md`, `.gitignore`). Click **Commit changes**.
   - If GitHub hides the `public/_headers` file, upload it separately: open the `public` folder on GitHub → **Add file → Upload files**.
3. Open `wrangler.jsonc` on GitHub, click the pencil icon, and replace `PASTE-YOUR-D1-DATABASE-ID-HERE` with the Database ID from step 1. Click **Commit changes**.

### 3. Create the Worker from GitHub
1. In Cloudflare, go to **Workers & Pages → Create application**, then click **Get started** next to **Import a repository**.
2. Connect your GitHub account and choose the `sdbrim` repository.
3. Keep the project name `sdbrim`. Leave the build command empty. The deploy command is `npx wrangler deploy`.
4. Click **Save and Deploy**. Wait for the green **Success** message.

From now on, every change you commit on GitHub goes live by itself within a minute or two.

### 4. Add the passwords (secrets)
1. Open the Worker **sdbrim → Settings → Variables and secrets → Add**.
2. Add **Type: Secret**, name `ADMIN_PASSWORD`, value: a strong password only admins know.
3. Optional: add another secret `ANTHROPIC_API_KEY` with your key from console.anthropic.com.
4. Click **Deploy**.

### 5. Test it
1. Open the address Cloudflare shows, for example `https://sdbrim.<your-account>.workers.dev`.
2. Click **Admin sign-in** and enter your `ADMIN_PASSWORD`.
3. Go to **Knowledge base** and upload your documents (Word, Excel, PowerPoint, PDF, text, images).
4. Go to **Chatbot settings**, step 7, and click **Test web search and API key**.
5. Ask a question in **Main chat flow**.

---

## Part 2 – Use your Hostinger domain

Cloudflare can only attach a Worker to a domain whose DNS Cloudflare manages. So you move the domain's DNS (not the registration) from Hostinger to Cloudflare. The domain stays registered and paid at Hostinger.

### 6. Add the domain to Cloudflare
1. In Cloudflare, click **Add a domain** (or **Websites → Add a site**). Enter `sdbrim.com`.
2. Choose the **Free** plan.
3. Cloudflare copies your existing DNS records. **Check that every record you use is in the list** (website, email/MX, verification records) before you continue. Anything missing stops working after the switch.
4. Cloudflare shows **two nameservers**, for example `ada.ns.cloudflare.com` and `bob.ns.cloudflare.com`. Keep this page open.

### 7. Point Hostinger to Cloudflare
1. In **Hostinger hPanel**, click **DNS** in the left sidebar and select your domain (or click **Manage** next to the domain in your domain list).
2. Open the **DNS / Nameservers** tab and click **Change Nameservers**.
3. Choose **Change nameservers** (not "Use Hostinger nameservers"), enter the two Cloudflare nameservers, and click **Save**.
4. Note: Hostinger's own CDN only works with Hostinger nameservers, so it stops once Cloudflare manages the domain. That is expected.
5. Back in Cloudflare, click **Check nameservers**. The domain usually shows **Active** within an hour; it can take up to 24 hours.

### 8. Attach SDBRIM to your domain
1. Open the Worker **sdbrim → Settings → Domains & Routes → Add → Custom domain**.
2. Enter `sdbrim.com` and click **Add domain**.
3. Repeat for `www.sdbrim.com`, so both addresses work. Cloudflare creates the DNS records and the HTTPS certificates by itself. After a few minutes, open https://sdbrim.com.

---

## Keep your documents private (recommended for client or company documents)

As set up above, **anyone who has the link can ask questions**, and the answers quote your documents. If the documents are confidential, put a sign-in in front of the whole site:

1. In Cloudflare, open **Zero Trust → Access → Applications → Add an application → Self-hosted**.
2. Enter `sdbrim.com` (and add `www.sdbrim.com` too).
3. Add a policy: **Allow**, **Emails**, then the email addresses (or `@yourcompany.com` domain) allowed in.
4. Save. Visitors now sign in with a one-time code sent to their email before they see SDBRIM.

Also: never upload documents your company or client does not allow on an outside service.

---

## Everyday use

| Task | Where |
| --- | --- |
| Add or remove documents | Admin sign-in → Knowledge base |
| Approve a standard answer | Under any chat answer → ⭐ Save as standard answer, or Q&A board |
| See what people ask | Q&A board and Analytics |
| Change name, messages, engine, web search, question limit | Chatbot settings, then **Save settings** |
| Change the admin password | Cloudflare → Worker → Settings → Variables and secrets |
| Update the app | Edit or upload files in the GitHub repository; Cloudflare redeploys |

**Supported uploads:** `.docx`, `.xlsx`, `.xlsm`, `.pptx` (including speaker notes), `.pdf` (text PDFs), `.txt`, `.md`, `.csv`, `.json`, `.html`, and images `.png`, `.jpg`, `.gif`, `.webp`. Old `.doc`, `.xls`, `.ppt` files must be saved as the newer formats first. Text in images is read only when `ANTHROPIC_API_KEY` is set; otherwise type a description when you upload the image.

**Question limit:** visitors can ask 40 questions per hour by default (Chatbot settings, step 7). This protects your Cloudflare and Anthropic usage. Admins have no limit.

**Costs:** Cloudflare's free plan covers a team-sized assistant; check **Workers & Pages** and **D1** usage in the dashboard now and then. Anthropic API usage is billed by Anthropic.

---

## Optional: deploy from your own computer

Only if you have Node.js installed:

```
npm install
npx wrangler login
npx wrangler d1 create sdbrim        # paste the printed database_id into wrangler.jsonc
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put ANTHROPIC_API_KEY   # optional
npx wrangler deploy
```

For a local test run, copy `.dev.vars.example` to `.dev.vars`, fill in the password, and run `npx wrangler dev`.

## Troubleshooting

| What you see | What to do |
| --- | --- |
| "ADMIN_PASSWORD is not set" | Add the secret (step 4) and click Deploy. |
| Deploy fails mentioning `database_id` | Paste the D1 Database ID into `wrangler.jsonc` (step 2.3). |
| Web answers never appear | Chatbot settings → step 7 → Test. If DuckDuckGo is not reachable, add `ANTHROPIC_API_KEY` and choose Claude web search in step 5. |
| Custom domain not working | Wait until the domain shows **Active** in Cloudflare, then add the custom domain again (step 8). |
| Website or email on the domain stopped after the switch | A DNS record was not copied. Add it in Cloudflare → your domain → DNS. |
