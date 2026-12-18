# Setting up the OLA Online Bulletin tool

Everything here is free. You do these steps **once**. Take them in order; each takes 5–10 minutes.
Keep a private note of the keys you create, and never send them by e-mail or put them in a file in this folder.

What you will have at the end:

- **The tool's page** at `https://ola-rouse-hill.github.io/OLA-eBulletin-Summary/`
- **Sign in with Google**: only the Gmail addresses you list can use it
- **Gemini (free)** reads the bulletins, running on GitHub where the keys are kept safe
- **The public bulletin page**, with an archive, that your Wix button links to

---

## Step 1: Get a free Gemini key

1. Go to **aistudio.google.com** and sign in with your Gmail account.
2. Click **Get API key**, then **Create API key**.
3. Copy the key into your private note as **"Gemini key"**.

There's no payment step. On the free tier Google may use what is sent to improve its products,
which is why the tool lets you cover the prayer list with names before anything is sent.

## Step 2: Create the two GitHub projects

On **github.com**, in the parish organisation **OLA-Rouse-Hill**:

1. **Create the program project.** Click **+** (top right) and choose **New repository**.
   - Name: `OLA-eBulletin-Summary`
   - Choose **Public**. It contains no keys or private information, and public projects can have a free website.
   - Don't add a README. Click **Create repository**.
2. **Create the uploads project.** Click **+** and choose **New repository** again.
   - Name: `OLA-eBulletin-Data`
   - Choose **Private**.
   - Tick **Add a README file**. The project must not be empty.
   - Click **Create repository**.

Then put the program online. In **GitHub Desktop**:

1. Choose **File → Add local repository**, pick the folder `Documents\GitHub\OLA-Bulletin-Summary`, and if asked, choose to create a repository.
2. Commit everything with the summary "First version".
3. Click **Publish repository**. Untick "Keep this code private", because it must be public.

The `samples` and `mockup` folders are never uploaded: they are excluded on purpose.

## Step 3: Turn on the website

1. Open the `OLA-eBulletin-Summary` project on github.com.
2. Go to **Settings → Pages**.
3. Under **Source** choose **Deploy from a branch**. Then choose branch **main** and folder **/ (root)**, and click **Save**.
4. After about a minute the page is at `https://ola-rouse-hill.github.io/OLA-eBulletin-Summary/`.

## Step 4: Set up "Sign in with Google"

1. Go to **console.cloud.google.com** and sign in with your Gmail account.
2. Create a project:
   - Click the project list at the top and choose **New project**.
   - Name it `OLA Bulletin` and click **Create**, then select it.
3. Open the menu (☰) and choose **APIs & Services → OAuth consent screen**. On newer screens this is **Google Auth Platform**. Click **Get started**.
   - App name: `OLA Online Bulletin`. Support e-mail: yours.
   - Audience: **External**. Contact e-mail: yours. Agree, then **Create**.
4. Under **Audience**, leave the app in **Testing**. Under **Test users**, add every Gmail address that may use the tool.
   - In Testing, Google itself lets only these people sign in. This is a second lock, on top of GitHub's list.
5. Under **Clients**, click **Create client**:
   - Application type: **Web application**. Name: `Bulletin page`.
   - Under **Authorized JavaScript origins** add `https://ola-rouse-hill.github.io`.
   - Click **Create** and copy the **Client ID**. It ends in `.apps.googleusercontent.com`.

The Client ID is **not** secret. It is already in `config.js`.

## Step 5: Make the tool key (two GitHub keys)

**First, let the organisation accept these keys** (once):
1. Open the organisation page **OLA-Rouse-Hill** on github.com.
2. Go to **Settings → Personal access tokens → Settings**.
3. Under **Fine-grained personal access tokens**, choose **Allow access via fine-grained personal access tokens**.
   - If it asks whether keys need approval, either choice is fine. With approval on, you approve the keys yourself under **Personal access tokens → Pending requests** after making them.
4. Click **Save**.

Then make the two keys. On github.com, click your picture and go to **Settings → Developer settings → Personal access tokens → Fine-grained tokens**.

**Key A** starts the AI:
1. Click **Generate new token**.
2. Name: `Bulletin - start`. **Resource owner: OLA-Rouse-Hill** (not your own name). Expiration: **Custom**, one year from today.
3. Repository access: **Only select repositories**, then choose **OLA-eBulletin-Summary**.
4. Permissions: **Actions: Read and write**. Nothing else.
5. Click **Generate** and copy the key.

**Key B** handles uploads and results:
1. Click **Generate new token** again.
2. Name: `Bulletin - data`. **Resource owner: OLA-Rouse-Hill**. Expiration: one year, the same as Key A.
3. Repository access: **Only select repositories**, then choose **OLA-eBulletin-Data**.
4. Permissions: **Contents: Read and write**. Nothing else.
5. Click **Generate** and copy the key.

The **tool key** is the two keys together: **Key A, a space, then Key B**.
- Give the tool key only to the people on your list.
- Neither key can change the program, so a lost tool key can't reveal the Gemini key.
- To shut a person out at once, remove their Gmail address in Step 6.
- In a year GitHub will e-mail you to renew both keys.

## Step 6: Give GitHub the keys and the list of people

Open the **`OLA-eBulletin-Summary`** project (not the Data one), click its **Settings** tab, and in the left column
open **Secrets and variables → Actions**. Don't use the **Codespaces** or **Dependabot** pages beside it,
nor **Environments**, nor the organisation's own settings: the program can't see entries saved there.

On the **Secrets** tab, click **New repository secret** for each of these:

| Name | Value |
|---|---|
| `GEMINI_API_KEY` | the Gemini key from Step 1 |
| `DATA_TOKEN` | Key B from Step 5 |
| `ALLOWED_EMAILS` | the Gmail addresses allowed in, separated by commas, e.g. `name1@gmail.com, name2@gmail.com` |

On the **Variables** tab, click **New repository variable** for each of these:

| Name | Value |
|---|---|
| `DATA_REPO` | `OLA-Rouse-Hill/OLA-eBulletin-Data` |
| `GOOGLE_CLIENT_ID` | the Client ID from Step 4 |

Optional, only if you ever want to pay for Claude: add a secret `ANTHROPIC_API_KEY`.

## Step 7: Try it

1. Open `https://ola-rouse-hill.github.io/OLA-eBulletin-Summary/`.
2. Click **Sign in with Google** at the top right.
3. Click **⚙ Settings**, paste the **tool key**, and tick **Remember on this computer**.
4. Choose this week's bulletin PDFs.
5. Under **Cover private parts**, drag over the prayer list with names.
6. Click **Read and generate**.
   - "GitHub is starting" appears first, then "the AI is reading".
   - You can watch the run on github.com under the **Actions** tab of `OLA-eBulletin-Summary`.
7. If something goes wrong, the message says what to fix, and **Details on GitHub** opens the run.

## Step 8: Publish, and link the Wix button

1. After checking the bulletin, click **Publish** in step 3 of the tool.
   - The first publication also creates the archive. It is kept on a separate branch called `published`; leave that branch alone.
2. The public page is `https://ola-rouse-hill.github.io/OLA-eBulletin-Summary/bulletin/`. It always shows the latest bulletin, and **Archive** lists the earlier ones.
3. In the **Wix Editor**, link the button that leads to the bulletin:
   - Click the button, then the link icon (🔗).
   - Choose **Web Address** and paste the address above.
   - Choose **Open in the current window**, so the bulletin's **← Back** button returns to your page.
   - Click **Done**, then **Publish** the Wix site.

You only do this once: the address stays the same every week.

### Common problems

| Message | What to do |
|---|---|
| "The tool key was not accepted" | Paste the tool key again (Key A, a space, Key B). |
| "GitHub could not find the projects…" | Check that the project names and the key permissions match Steps 2 and 5. |
| "This Google account is not on the list" | Add the address to `ALLOWED_EMAILS` (Step 6), and as a test user (Step 4). |
| "The tool is not fully set up on GitHub" | One of the Step 6 entries is missing or misspelt. |
| "The AI's free daily limit is used up" | Wait until tomorrow. The limit resets at midnight US Pacific time. |
| "The bulletin could not be saved on GitHub" | In the organisation's **Settings → Actions → General → Workflow permissions**, choose **Read and write permissions** and save. |
