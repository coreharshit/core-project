SETUP (Netlify)
1. Put all these files in a GitHub repo (e.g. harshit-site).
2. Netlify > Add new site > Import from GitHub > pick the repo > Deploy.
3. Site settings > Environment variables > add ADMIN_PASSWORD = (your secret password). Then Deploys > Trigger deploy.
4. Open yoursite.netlify.app/#admin > tap Admin > enter password > edit > Save and publish.

SECURITY
- Server checks ADMIN_PASSWORD on every save/upload (timing-safe compare).
- 5 wrong passwords in 15 minutes locks that device/network for 15 minutes.
- Use a long password (12+ characters) and keep it only in Netlify environment variables.
