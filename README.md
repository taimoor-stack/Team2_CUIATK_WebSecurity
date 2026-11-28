# Team2_CUIATK_Web - Web Security Assessment & Remediation Lab

## Folder Structure
- vulnerable_app/ : Intentionally vulnerable portal (Port 5000)
- fixed_app/      : Remediated secure portal with all 5 fixes (Port 5000)
- pentest_tool/   : Browser-based security verification tool (Port 5001)
- evidence/       : Before/after JSON & CSV reports, screenshots, and report.md
- requirements.txt: Runtime and package dependencies

## Setup, Seed/Reset & Run Commands
1. Start Vulnerable Portal (Port 5000):
   cd vulnerable_app
   npm install
   node seed.js
   node server.js

2. Start Security Verification Tool (in a second terminal on Port 5001):
   cd pentest_tool
   npm install
   node server.js
   Open http://127.0.0.1:5001 in your browser.

3. Stop vulnerable_app (Ctrl+C) and Start Fixed Portal (Port 5000):
   cd fixed_app
   npm install
   node seed.js
   node server.js

## Dummy Competition Accounts
- alice / alice123 (role: user, ID: 1)
- bob / bob123 (role: user, ID: 2)
- admin / admin123 (role: admin, ID: 3)

## Controlled Lab Test Inputs (V1-V5)
- V1 SQL Injection (/api/login): username = admin' -- , password = anything
- V2 Auth Bypass (/api/quick-login): username = bob , password = (blank)
- V3 Privilege Escalation (/api/admin): signed in as alice, request /api/admin?role=admin
- V4 IDOR (/api/profile/:id): signed in as alice (ID 1), request /api/profile/2
- V5 Reflected XSS (/search?q=): <span id=xss-probe>XSS_MARKER</span>

## Known Limitations
- This is a local educational security lab bound strictly to 127.0.0.1.
- Passing these five checks does not make the application production-secure; production deployments also require HTTPS/TLS, CSRF tokens, rate limiting, persistent session stores, and CSP headers.
