# Production Deployment Note: Google Calendar OAuth Configuration

When deploying the live backend API to Vercel, ensure that the following environment variables are configured in the Vercel Project Dashboard for the calendar integrations flow to function:

| Environment Variable | Description | Production Value |
|---|---|---|
| `GOOGLE_CLIENT_ID` | Production Google OAuth Client ID | `780365217303-g6hksdhmkpmt7reqofub4e9lfhhh55mt.apps.googleusercontent.com` |
| `GOOGLE_CLIENT_SECRET` | Production Google OAuth Client Secret | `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` |
| `GOOGLE_REDIRECT_URI` | Production Callback Redirect URI | `https://micromove-api.vercel.app/api/integrations/google/callback` |

---

### Setup Instructions on Vercel:
1. Open the [Vercel Dashboard](https://vercel.com/) and navigate to your `micromove-api` project settings.
2. Go to **Settings ➔ Environment Variables**.
3. Add the three keys listed above with their respective values for the **Production** environment.
4. Redeploy or promote your deployment for the new variables to take effect.
