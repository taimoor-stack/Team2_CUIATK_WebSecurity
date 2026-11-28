# Vulnerability Assessment & Remediation Evidence Report

## 1. V1 - SQL Injection
- Finding / Route: V1 | POST /api/login | Test account: admin
- Before Fix: Input admin' -- with arbitrary password bypassed authentication; expected HTTP 401 rejection, observed HTTP 200 with LOGGED_IN_MARKER as admin. Evidence: before_fix_report.json, Screenshot 2026-11-28 113527.png.
- Remediation: Root cause was raw string concatenation in vulnerable_app/server.js. Fixed in fixed_app/server.js (handleAuth) and fixed_app/seed.js using parameterized SQLite queries (SELECT * FROM users WHERE username = ?) and crypto.scryptSync password hashing.
- After Fix: Same input admin' -- rejected with HTTP 401 (ok: false); legitimate login (alice / alice123 and admin / admin123) succeeded. Evidence: after_fix_report.json, Screenshot 2026-11-28 115614.png.

## 2. V2 - Authentication Bypass
- Finding / Route: V2 | POST /api/quick-login | Test account: bob
- Before Fix: Input bob with blank password granted a valid session (LOGGED_IN_MARKER); expected HTTP 401 rejection. Evidence: before_fix_report.json, Screenshot 2026-11-28 113527.png.
- Remediation: Root cause was missing password check in vulnerable_app/server.js (/api/quick-login). Fixed in fixed_app/server.js by routing /api/quick-login through handleAuth with crypto.timingSafeEqual hash verification.
- After Fix: Blank password rejected with HTTP 401; valid login with bob / bob123 succeeded. Evidence: after_fix_report.json, Screenshot 2026-11-28 115614.png.

## 3. V3 - Privilege Escalation
- Finding / Route: V3 | GET /api/admin | Test account: alice (role: user)
- Before Fix: Appending ?role=admin granted access to ADMIN_PANEL_MARKER (Welcome admin alice); expected HTTP 403 Forbidden. Evidence: before_fix_report.json, DevTools Network capture Screenshot 2026-11-28 114158.png.
- Remediation: Root cause was trusting req.query.role in vulnerable_app/server.js. Fixed in fixed_app/server.js (/api/admin) by ignoring URL query parameters and enforcing server-side session role u.role === admin.
- After Fix: /api/admin?role=admin returned HTTP 403 (Forbidden: admin only) for alice; genuine admin account accessed the panel normally. Evidence: after_fix_report.json, Screenshot 2026-11-28 115614.png.

## 4. V4 - IDOR / Broken Access Control
- Finding / Route: V4 | GET /api/profile/:id | Test account: alice (ID 1) -> target bob (ID 2)
- Before Fix: Requesting /api/profile/2 leaked Bob's profile and MARKER_BOB; expected HTTP 403 Forbidden. Evidence: before_fix_report.json, Screenshot 2026-11-28 113538.png.
- Remediation: Root cause was missing ownership validation in vulnerable_app/server.js. Fixed in fixed_app/server.js (/api/profile/:id) by enforcing u.id === targetId or admin role.
- After Fix: /api/profile/2 returned HTTP 403 (Forbidden: not your profile) for alice; /api/profile/1 (own profile) still returned HTTP 200. Evidence: after_fix_report.json, Screenshot 2026-11-28 115614.png.

## 5. V5 - Reflected Cross-Site Scripting (XSS)
- Finding / Route: V5 | GET /search?q= | Input: <span id=xss-probe>XSS_MARKER</span>
- Before Fix: Query rendered as raw HTML via dangerouslySetInnerHTML in vulnerable_app/src/App.jsx; expected escaped text. Evidence: before_fix_report.json, Screenshot 2026-11-28 113538.png.
- Remediation: Root cause was dangerouslySetInnerHTML in vulnerable_app/src/App.jsx. Fixed in fixed_app/src/App.jsx using safe React JSX interpolation {shownQ}.
- After Fix: Submitted markup rendered harmlessly as literal text; normal search queries continue to display properly. Evidence: after_fix_report.json, Screenshot 2026-11-28 115614.png.
