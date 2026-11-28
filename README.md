# SecForge — Web Security Assessment & Remediation Lab

**Live Interactive Demo:** [https://secforge-mu.vercel.app](https://secforge-mu.vercel.app)

An interactive full-stack Application Security lab featuring an intentionally vulnerable employee portal, a hardened production counterpart, and a browser-based automated security verification suite.

---

## Architecture & Live Modes

All three environments are unified behind a single serverless Express router and accessible from the top navigation bar on the live deployment:

1. **Verification Suite (`/`)** — Automated HTTP exploit runner that executes vulnerability checks (`V1`–`V5`), validates session and DOM markers, compares Before/After states, and exports audit logs as JSON or CSV.
2. **Vulnerable Portal (`/vulnerable`)** — Baseline employee workspace containing five intentional OWASP Top 10 / CWE flaws.
3. **Hardened Portal (`/fixed`)** — Remediated portal implementing parameterized queries, salted `scrypt` password hashing, server-side RBAC, object-level ownership checks, and JSX output escaping.

---

## Demo Accounts

| Username | Password | Role | Purpose |
| :--- | :--- | :--- | :--- |
| `alice` | `alice123` | `user` | Standard employee account for IDOR and privilege escalation tests |
| `bob` | `bob123` | `user` | Target account (`id: 2`) for horizontal IDOR testing |
| `admin` | `admin123` | `admin` | Privileged administrator account |

---

## Vulnerability & Remediation Matrix

| ID | Vulnerability | CWE | Endpoint | Exploit Vector | Remediation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **V1** | SQL Injection | CWE-89 | `POST /api/login` | `admin' --` | Parameterized SQLite prepared statements |
| **V2** | Authentication Bypass | CWE-287 | `POST /api/quick-login` | Blank password login | Unified `scrypt` password verification (`timingSafeEqual`) |
| **V3** | Privilege Escalation | CWE-269 | `GET /api/admin` | `?role=admin` query override | Strict server-side session role enforcement (`u.role !== 'admin'`) |
| **V4** | Broken Object Level Auth (IDOR) | CWE-639 | `GET /api/profile/:id` | Accessing `/api/profile/2` as `alice` | Ownership and admin authorization check (`u.id !== targetId`) |
| **V5** | Reflected Cross-Site Scripting | CWE-79 | `GET /search?q=` | `<span id=xss-probe>XSS_MARKER</span>` | Removed `dangerouslySetInnerHTML`; safe React JSX text escaping |

---

## Tech Stack

* **Frontend:** React 18, Babel Standalone, HTML5/CSS3
* **Backend:** Node.js 22, Express 5, `node:sqlite`, `crypto` (`scrypt`)
* **Deployment:** Vercel Serverless Functions