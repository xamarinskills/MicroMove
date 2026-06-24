# Google Calendar OAuth Setup Guide

This guide provides step-by-step instructions for configuring the Google OAuth consent screen, generating credentials, and authorizing test accounts for the MicroMove calendar integration.

---

## 📋 Prerequisites
1. A Google account.
2. A Google Cloud project (created at the [Google Cloud Console](https://console.cloud.google.com/)).

---

## 🎨 Phase 1: Configure the OAuth Consent Screen

### Step 1: Navigate to OAuth Platform Configuration
1. Open the [Google Cloud Console](https://console.cloud.google.com/).
2. Select your project from the top dropdown menu.
3. In the left navigation menu, go to **APIs & Services** ➔ **OAuth consent screen** (or search "OAuth" in the top bar).

### Step 2: Configure Consent Screen Sections

#### 1. App Information (Completed in your screenshot)
* **App name**: `MicroMove`
* **User support email**: Select your Google email address from the dropdown.
* **App logo**: Skip (Optional).

#### 2. Audience (Your current screen)
* Select **External** (Recommended).
  * *Why?* **External** allows you to test with any standard Google account (like your test account `cadburyboy2012@gmail.com`). **Internal** is restricted only to accounts inside your specific Google Workspace domain.
* Click **Next**.

#### 3. Contact Information
* **Developer contact email**: Enter your email address (used for technical notifications about your app).
* Click **Next** / **Create** to finish.

---

## 🧪 Phase 2: Add Test Users (CRITICAL)

Since your Google OAuth app is in **Testing** mode (External), **only users explicitly added as test users can authenticate**. If you skip this step, you will receive an `Access Blocked: Project has not been verified` error.

1. Go back to the **OAuth consent screen** tab in the left sidebar.
2. Scroll down to the **Test users** section.
3. Click **+ ADD USERS**.
4. Enter the email address of the account you will use for testing:
   * `cadburyboy2012@gmail.com`
   * *(Also add any other personal or test Google accounts you intend to use)*
5. Click **Save**.

---

## 🔑 Phase 3: Create OAuth Credentials

1. In the left sidebar, click **Credentials**.
2. Click the **+ CREATE CREDENTIALS** button at the top and select **OAuth client ID**.
3. Set **Application type** to **Web application**.
4. Set **Name** to `MicroMove Local Dev`.
5. Under **Authorized redirect URIs**, click **+ ADD URI**.
6. Enter the local development callback URL:
   * `http://localhost:5001/api/integrations/google/callback`
7. Click **Create**.
8. A modal will pop up with your **Client ID** and **Client Secret**. Copy these credentials.

---

## ⚙️ Phase 4: Configure backend Environment

Open your backend [.env](file:///Users/sumit/Documents/Posture/Test/micromove-api/.env) file and append the following variables:

```env
GOOGLE_CLIENT_ID=your-copied-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-copied-client-secret
GOOGLE_REDIRECT_URI=http://localhost:5001/api/integrations/google/callback
```

Save the file. Nodemon will automatically restart. You are now fully configured to test Google Calendar sync!
