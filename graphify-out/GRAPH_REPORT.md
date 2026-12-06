# Graph Report - truthful-pro-api  (2026-12-06)

## Corpus Check
- 201 files · ~174,033 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: (none) 3, .ttf 3, .toml 1)

## Summary
- 1979 nodes · 4798 edges · 135 communities (95 shown, 40 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 58 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `cbf78624`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- ref_react
- approvedBanners.ts
- dashboard/package.json
- Txt
- Board.tsx
- src/App.tsx
- App
- mobile/src/api.ts
- expo
- CompanyBanner.tsx
- finance.ts
- NewRequestScreen.tsx
- dashboard/src/api.ts
- RegisterScreen.tsx
- mobile/App.tsx
- deploy-staging.yml
- PhoneField.tsx
- src/index.ts
- staff.ts
- bannerPhotos.ts
- i18n.tsx
- categories.ts
- test-sync-map.mts
- lib.cjs
- ops.ts
- tr
- api/package.json
- crypto.ts
- validate-services.cjs
- Login.tsx
- RequestDetail.tsx
- clientStorage.ts
- مشروع تروثفل برو (TRUTHFUL PRO) — الوثيقة الشاملة
- RequestWizard.tsx
- bridge
- security.ts
- api.test.ts
- compilerOptions
- tabs.ts
- syncMap.ts
- serviceDetails.ts
- legal.ts
- LoginScreen
- requestDetail.test.tsx
- Deploying the API (truthful-pro-api-v2) and building the app
- search.ts
- dependencies
- mail.ts
- RegisterScreen
- ClientWorkspace.tsx
- ClientWorkspace
- hasSession
- test-client-workspace.cjs
- test-network.mts
- clientModel.ts
- Glass.tsx
- launch
- backup-drill.cjs
- Icon
- compilerOptions
- طلب للباك إند (Codex): الدخول بـ Google وApple
- mobile/package.json
- install-approved-banners.cjs
- Props
- Staging: preview both apps and build the APK
- ServicesScreen.tsx
- dev-seed.cjs
- e2e-finance.cjs
- totp.ts
- Apple design guidelines for the mobile app
- TRUTHFUL PRO — App overview for an independent type-safety / defect review
- Props
- server.mjs
- e2e-workflow.cjs
- TRUTHFUL PRO — تقرير التدقيق المستقل (20 نوفمبر 2026)
- TRUTHFUL PRO — Staff Dashboard (company hub): plan
- Props
- DetailsActions
- mobile/tsconfig.json
- Progress — Truthful Pro
- dev-wa.cjs
- Dubai Clearance — Glassmorphism Refactor Plan
- d1-restore-order.cjs
- Project rules
- Backup and restore
- Preview the team dashboard locally (or in a GitHub Codespace)
- Gap analysis: "Claude Code Request Workflow" spec (20 Nov 2026) vs what is built
- scripts
- priceGuide.ts
- Props
- Props
- scanner-service/package.json
- P
- Repositories: single source of truth
- Props
- backup-restore-drill.sh
- e2e-run.sh
- Ctx
- Document review: manual review is the official method (no OCR)
- Legal text for TypeSafe review (Terms + Privacy, English source)
- Pricing: manual quote per request, approved by the customer
- TRUTHFUL PRO — approved mobile implementation contract
- Props
- Props
- Props
- ref_fs
- App Store / Google Play readiness (checked 22 Nov 2026)
- طلب للباك اند (كودكس): الأرشيف + بيانات الحساب
- ملاحظات الإطلاق
- Props
- Props
- Props
- mobile/index.ts
- Props
- Props
- ASSETS_RIGHTS.md
- STAGING_URLS.md
- TESTING.md
- expo-document-picker
- expo-file-system
- expo-font
- expo-haptics
- expo-image-manipulator
- expo-image-picker
- expo-local-authentication
- expo-secure-store
- expo-splash-screen@^58.0.14
- expo-status-bar@~58.0.5
- react@19.3.0
- react-dom@19.3.0
- @react-native-masked-view/masked-view
- react-native-web@~0.21.4
- react-native-worklets@0.13.0
- README.md

## God Nodes (most connected - your core abstractions)
1. `App()` - 66 edges
2. `Txt()` - 58 edges
3. `isRTL()` - 55 edges
4. `Icon()` - 54 edges
5. `ScalePressable()` - 51 edges
6. `tr()` - 48 edges
7. `react-native` - 47 edges
8. `useI18n()` - 42 edges
9. `pick()` - 40 edges
10. `RequestWizard()` - 38 edges

## Surprising Connections (you probably didn't know these)
- `5. Known gaps / pending` --references--> `allow()`  [INFERRED]
  docs/APP-OVERVIEW-FOR-REVIEW.md → api/src/security.ts
- `5) أمور إضافية` --references--> `Env`  [INFERRED]
  docs/BACKEND-REQUEST-SOCIAL-AUTH-AR.md → api/src/types.ts
- `طلب إضافي (صغير): رابط العودة إلى التطبيق بعد تأكيد واتساب` --references--> `Env`  [INFERRED]
  docs/BACKEND-REQUEST-SOCIAL-AUTH-AR.md → api/src/types.ts
- `Typography` --references--> `Txt()`  [INFERRED]
  .claude/skills/apple-design/SKILL.md → mobile/src/ui/Txt.tsx
- `New Request (Step 4)` --references--> `createRemoteRequest()`  [INFERRED]
  docs/PLATFORM_GUIDE.md → mobile/src/api.ts

## Import Cycles
- None detected.

## Communities (135 total, 40 thin omitted)

### Community 0 - "ref_react"
Cohesion: 0.06
Nodes (58): Field, Language, Section, styles, ui, COPY, Row(), s (+50 more)

### Community 1 - "approvedBanners.ts"
Cohesion: 0.03
Nodes (10): arabicCompanyFrames, BannerSet, bilingualCompanyFrames, Bounds, FRAMES, individualReferences, Language, referenceOrder (+2 more)

### Community 2 - "dashboard/package.json"
Cohesion: 0.06
Nodes (43): dependencies, @fontsource/ibm-plex-sans-arabic@^5.1.0, @fontsource/plus-jakarta-sans@^5.1.0, qrcode@^1.5.4, react@^19.0.0, react-dom@^19.0.0, @simplewebauthn/browser@^14.0.0, devDependencies (+35 more)

### Community 3 - "Txt"
Cohesion: 0.13
Nodes (48): dateText(), COPY, MissingDocumentsScreen(), styles, COPY, ext(), GROUPS, RequestFilesScreen() (+40 more)

### Community 4 - "Board.tsx"
Cohesion: 0.08
Nodes (44): ListItem, Lang, Board(), colAt(), commit(), drop(), end(), onCancel() (+36 more)

### Community 5 - "src/App.tsx"
Cohesion: 0.13
Nodes (28): api, Role, setExpiredHandler(), signedIn(), App(), cur(), link(), Me (+20 more)

### Community 6 - "App"
Cohesion: 0.12
Nodes (26): App(), applyServerName(), continueFromNew(), draftFor(), editDraft(), go(), open(), openCatalogue() (+18 more)

### Community 7 - "mobile/src/api.ts"
Cohesion: 0.10
Nodes (43): acceptQuote(), API_URL, ApiError, call(), clearTokens(), createRemoteRequest(), declineQuote(), deleteAccount() (+35 more)

### Community 8 - "expo"
Cohesion: 0.06
Nodes (33): backgroundColor, foregroundImage, monochromeImage, adaptiveIcon, package, predictiveBackGestureEnabled, softwareKeyboardLayoutMode, projectId (+25 more)

### Community 9 - "CompanyBanner.tsx"
Cohesion: 0.06
Nodes (3): aliases, artwork, companyBannerFonts

### Community 10 - "finance.ts"
Cohesion: 0.08
Nodes (31): acceptQuote(), AcceptResult, allocateManually(), approvePayment(), CODE, declineQuote(), DocRow, DocType (+23 more)

### Community 11 - "NewRequestScreen.tsx"
Cohesion: 0.17
Nodes (25): DashboardScreen(), enter(), Skeleton(), HomeScreen(), isRTL(), ScrollView, useTabBarHeight(), copy (+17 more)

### Community 12 - "dashboard/src/api.ts"
Cohesion: 0.07
Nodes (29): ApiError, AuthPay, Bi, call(), CustomerDetail, CustomerRow, DeliveryRow, doRefresh() (+21 more)

### Community 13 - "RegisterScreen.tsx"
Cohesion: 0.11
Nodes (39): AText(), AuthScaffold(), authStyles, AuthText, Backdrop, BlurCtx, BlurRef, ConsentRow() (+31 more)

### Community 14 - "mobile/App.tsx"
Cohesion: 0.10
Nodes (24): AppText(), copy, DetailTab, emptyDraft, font(), fonts, Language, LocalFile (+16 more)

### Community 15 - "deploy-staging.yml"
Cohesion: 0.07
Nodes (26): concurrency, runs-on, steps, env, CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN, PAGES_PROJECT, SECRETS (+18 more)

### Community 16 - "PhoneField.tsx"
Cohesion: 0.17
Nodes (20): COUNTRIES, Country, countryName(), DEFAULT_COUNTRY, flagOf(), confirmNumber(), e164From(), isEmail() (+12 more)

### Community 17 - "src/index.ts"
Cohesion: 0.14
Nodes (20): authed, stagingTester(), WA_TEXT, scanBytes(), ScannerMode, scannerMode(), ScanStatus, uploadsBlocked() (+12 more)

### Community 18 - "staff.ts"
Cohesion: 0.10
Nodes (17): ALL_STATUS, canSee(), FIN, FIN_VIEW, finRequest(), guarded, LABEL, loadFile() (+9 more)

### Community 20 - "i18n.tsx"
Cohesion: 0.30
Nodes (10): Status, CustomerDetail(), dict, I18n, STATUS_LABEL, ORDER, Overview(), Requests() (+2 more)

### Community 21 - "categories.ts"
Cohesion: 0.12
Nodes (19): seen, shared, Branch, branchesFor(), byService, CATEGORIES, categoriesFor(), CategoryId (+11 more)

### Community 22 - "test-sync-map.mts"
Cohesion: 0.10
Nodes (20): a, dFiles, done, dRow(), local, m, money10, noFinal (+12 more)

### Community 23 - "lib.cjs"
Cohesion: 0.15
Nodes (18): fs, fs, customer(), fs, crypto, dashLogin(), fs, J() (+10 more)

### Community 24 - "ops.ts"
Cohesion: 0.13
Nodes (23): newId(), creditFor(), govFor(), totalsFor(), customerFinance(), activeSubmission(), Actor, fireReminders() (+15 more)

### Community 25 - "tr"
Cohesion: 0.22
Nodes (21): fetchDocumentHtml(), makeId(), openHtmlDocument(), pickClientFile(), Act, aed(), aedToFils(), bi() (+13 more)

### Community 26 - "api/package.json"
Cohesion: 0.11
Nodes (22): dependencies, hono@^4.6.0, @simplewebauthn/server@^14.1.0, devDependencies, @cloudflare/workers-types@latest, typescript@^5.6.0, vitest@^4.1.0, wrangler@^4.0.0 (+14 more)

### Community 27 - "crypto.ts"
Cohesion: 0.16
Nodes (21): aesKey(), b64(), b64url(), dec, enc, hashPassword(), hex(), hmacHex() (+13 more)

### Community 28 - "validate-services.cjs"
Cohesion: 0.10
Nodes (17): app, assert, catalogue, counts, details, fs, glass, i18n (+9 more)

### Community 29 - "Login.tsx"
Cohesion: 0.20
Nodes (20): useI18n(), CodeForm(), go(), digits(), e164(), Login(), PhoneField(), SetupForm() (+12 more)

### Community 30 - "RequestDetail.tsx"
Cohesion: 0.13
Nodes (15): CheckRow, FileRow, Key, move(), DeliveryCard(), FileChecks(), moveStatus(), Preview (+7 more)

### Community 31 - "clientStorage.ts"
Cohesion: 0.14
Nodes (21): 2. ما أُصلح فعلاً, dubaiDay(), validateFile(), db(), downloadFile(), esc(), exportSummary(), getBytes() (+13 more)

### Community 32 - "مشروع تروثفل برو (TRUTHFUL PRO) — الوثيقة الشاملة"
Cohesion: 0.10
Nodes (19): 10. التشغيل والاختبار, 11. التوافق مع متجري أبل وGoogle, 12. ما بقي (بالأولوية), 13. مراجع داخل المستودع, 1. فكرة المشروع, 2. مكوّنات المشروع, 3. قرارات المالك المعتمدة, 4. الخدمات (24 خدمة في 13 فئة) (+11 more)

### Community 33 - "RequestWizard.tsx"
Cohesion: 0.11
Nodes (28): 7. UI update for review — 6 Dec 2026 (branch `fix/ui-regressions`, PR #1, not merged), applicantAge(), ClientRequest, phoneDigits(), Applicant, CORE, digit(), INDIVIDUAL_ONLY (+20 more)

### Community 34 - "bridge"
Cohesion: 0.10
Nodes (19): command, depends_on, environment, image, ports, restart, volumes, working_dir (+11 more)

### Community 35 - "security.ts"
Cohesion: 0.15
Nodes (18): randomToken(), sha256Hex(), issueSession(), loginPhone(), allow(), audit(), C, clientIp() (+10 more)

### Community 36 - "api.test.ts"
Cohesion: 0.14
Nodes (11): app, addCalendarMonths(), daysIn(), Outcome, pad(), passportValidity(), RULES, call() (+3 more)

### Community 37 - "compilerOptions"
Cohesion: 0.11
Nodes (16): compilerOptions, types, extends, include, compilerOptions, jsx, lib, module (+8 more)

### Community 38 - "tabs.ts"
Cohesion: 0.17
Nodes (11): Authentication (Step 2), Checklist before release (needs real devices), Cross-platform guide (iOS + Android), Database rule for the email, Email is essential contact data, Login screen (main entry), Navigation (Step 1), New Request (Step 4) (+3 more)

### Community 39 - "syncMap.ts"
Cohesion: 0.13
Nodes (17): fetchRequest(), pullRequests(), ClientFile, ClientFinance, MissingDocument, iso(), mapFinance(), parse() (+9 more)

### Community 40 - "serviceDetails.ts"
Cohesion: 0.12
Nodes (17): actionIcons, ActionSpec, actionSpecs, bi(), definitions, doc(), DocumentRequirement, draftNote (+9 more)

### Community 41 - "legal.ts"
Cohesion: 0.18
Nodes (12): block(), esc(), out, page(), COMPANY, LEGAL_VERSION, LegalDoc, PRIVACY (+4 more)

### Community 42 - "LoginScreen"
Cohesion: 0.24
Nodes (15): armBiometric(), biometricArmed(), biometricSessionSaved(), resumeBiometricSession(), biometricReady(), biometricSignIn(), biometricSupported(), check() (+7 more)

### Community 43 - "requestDetail.test.tsx"
Cohesion: 0.16
Nodes (10): Detail, Finance, I18nProvider(), Call, detail(), fakeServer(), finance(), Handler (+2 more)

### Community 44 - "Deploying the API (truthful-pro-api-v2) and building the app"
Cohesion: 0.12
Nodes (15): 1. Create resources (once), 2. Secrets (never commit), 2b. WhatsApp sign-in (free: the customer sends us a message), 2c. Staff dashboard (same Worker), 3. Deploy and check, 4. Point the app at it, Customer email (welcome + invoice), Deploying the API (truthful-pro-api-v2) and building the app (+7 more)

### Community 45 - "search.ts"
Cohesion: 0.24
Nodes (14): bannerFor(), title(), hits(), both(), cache, haystack(), matchesService(), normalize() (+6 more)

### Community 46 - "dependencies"
Cohesion: 0.12
Nodes (16): dependencies, expo-blur@~58.0.6, @expo-google-fonts/ibm-plex-sans-arabic@0.4.2, @expo-google-fonts/plus-jakarta-sans@0.4.2, expo-linear-gradient@~58.0.4, @expo/metro-runtime@~58.0.17, expo-sharing@~58.0.23, react-native@0.88.1 (+8 more)

### Community 47 - "mail.ts"
Cohesion: 0.25
Nodes (14): confirmEmail(), emailMode(), esc(), flushAll(), flushUser(), invoiceMail(), Mail, mailbox (+6 more)

### Community 48 - "RegisterScreen"
Cohesion: 0.14
Nodes (14): logout(), me(), AuthFlow(), Props, s, Screen, inputFontFor(), social() (+6 more)

### Community 49 - "ClientWorkspace.tsx"
Cohesion: 0.17
Nodes (5): Lang, Layer, Props, SyncStatus, PREVIEW_TOOLS

### Community 50 - "ClientWorkspace"
Cohesion: 0.23
Nodes (16): canSendMissing(), confirmReceipt(), demoRequests(), event(), shareRequest(), ClientWorkspace(), act(), openDetails() (+8 more)

### Community 51 - "hasSession"
Cohesion: 0.28
Nodes (9): Dashboard (Step 3), createClientRequest(), saveClientRecords(), syncNow(), wipeLocal(), writeLocal(), hasSession(), needsSync() (+1 more)

### Community 52 - "test-client-workspace.cjs"
Cohesion: 0.14
Nodes (12): ack, assert, at, delivered, fs, m, path, result (+4 more)

### Community 53 - "test-network.mts"
Cohesion: 0.15
Nodes (8): attempt(), bytes(), keys, local, now, Req, server, synced

### Community 55 - "clientModel.ts"
Cohesion: 0.21
Nodes (11): ClientGov, LOCALE, money(), NOT_SET, QuoteLine, remaining(), shareSummary(), statusLabels (+3 more)

### Community 56 - "Glass.tsx"
Cohesion: 0.11
Nodes (24): Status, steps, copy, Draft, flow, Lang, RequestCard(), s (+16 more)

### Community 57 - "launch"
Cohesion: 0.18
Nodes (9): code(), crypto, unb32(), code(), crypto, fs, unb32(), launch() (+1 more)

### Community 59 - "backup-drill.cjs"
Cohesion: 0.22
Nodes (9): file(), crypto, customer(), fs, J(), staffLogin(), totp(), unb32() (+1 more)

### Community 61 - "Icon"
Cohesion: 0.14
Nodes (17): AccountScreen(), menuRow(), shortcut(), PhotoButton(), Icon(), IconName, paths, s (+9 more)

### Community 62 - "compilerOptions"
Cohesion: 0.17
Nodes (11): compilerOptions, lib, module, moduleResolution, noEmit, noUncheckedIndexedAccess, skipLibCheck, strict (+3 more)

### Community 64 - "طلب للباك إند (Codex): الدخول بـ Google وApple"
Cohesion: 0.17
Nodes (11): 1) جدول الهويات المرتبطة (migration جديد), 3) `POST /v1/auth/social/link` (**مصادقة مطلوبة** بجلسة), 4) تدفق العميل (للتوضيح), 5) أمور إضافية, (اختياري، طلب منفصل) إصلاحات أمنية ضاعت من فرع قديم, الاختبارات المطلوبة (vitest، في `api/test/`), التسليم, التصميم المطلوب (+3 more)

### Community 65 - "mobile/package.json"
Cohesion: 0.20
Nodes (11): @expo-google-fonts/cairo@^0.4.2, devDependencies, @types/react@~19.3.0, typescript@~6.0.3, @types/react, typescript, main, name (+3 more)

### Community 66 - "install-approved-banners.cjs"
Cohesion: 0.17
Nodes (10): approved, crypto, expected, fs, ids, manifest, path, root (+2 more)

### Community 69 - "Staging: preview both apps and build the APK"
Cohesion: 0.18
Nodes (10): After staging, before launch (not covered here), Environment variables for staging (names only: no values are in the code), Expo (APK build), How staging is deployed (chosen 22 Nov 2026), Must stay unset in staging, Plain variables, Secrets, Staging: preview both apps and build the APK (+2 more)

### Community 71 - "ServicesScreen.tsx"
Cohesion: 0.19
Nodes (16): Category, serviceForBranch(), CategoryMedallion(), Art(), CategoryBanner(), countLabel(), s, Audience (+8 more)

### Community 72 - "dev-seed.cjs"
Cohesion: 0.24
Nodes (9): crypto, deliver(), fs, login(), path, PDF, people, req() (+1 more)

### Community 73 - "e2e-finance.cjs"
Cohesion: 0.24
Nodes (6): code(), crypto, fs, refresh(), unb32(), myRequests()

### Community 74 - "totp.ts"
Cohesion: 0.31
Nodes (8): base32(), hotp(), newSecret(), otpauthUri(), STEP, RFC-6238, unbase32(), verifyTotp()

### Community 75 - "Apple design guidelines for the mobile app"
Cohesion: 0.22
Nodes (8): Apple design guidelines for the mobile app, Colour, Components and patterns, Cross-platform behaviour (native on each OS), Do / Don't (mobile), Principle, Spacing and layout, Typography

### Community 76 - "TRUTHFUL PRO — App overview for an independent type-safety / defect review"
Cohesion: 0.22
Nodes (8): 1. Parts, 2. Customer app screens / flows, 3. API surface (customer), 3a. Staging, 4. Data handling (owner decisions), 5. Known gaps / pending, 6. Questions for the reviewer, TRUTHFUL PRO — App overview for an independent type-safety / defect review

### Community 78 - "server.mjs"
Cohesion: 0.28
Nodes (5): CLAMD_PORT, PORT, safeEq(), scanWithClamd(), server

### Community 79 - "e2e-workflow.cjs"
Cohesion: 0.31
Nodes (7): code(), crypto, customer(), deliver(), fs, J(), unb32()

### Community 80 - "TRUTHFUL PRO — تقرير التدقيق المستقل (20 نوفمبر 2026)"
Cohesion: 0.25
Nodes (7): 1. قرار الإطلاق: **غير جاهز**, 3. ما اختُبر وبيئته, 4. المتبقي مرتباً (غير مُصلح), 5. يحتاج قراراً أو صلاحية منك, 6. المقارنة البصرية بالأصول الحقيقية (96/96 بصمة مطابقة), TRUTHFUL PRO — تقرير التدقيق المستقل (20 نوفمبر 2026), renewalDue()

### Community 81 - "TRUTHFUL PRO — Staff Dashboard (company hub): plan"
Cohesion: 0.25
Nodes (7): Built so far (20 Nov 2026), Decisions (my calls; change any of them), Further owner decisions (20 Nov 2026, batch 2), Not decided yet / needs the owner, Owner decisions (20 Nov 2026), Phases (each is built, tested and pushed before the next), TRUTHFUL PRO — Staff Dashboard (company hub): plan

### Community 84 - "mobile/tsconfig.json"
Cohesion: 0.25
Nodes (7): compilerOptions, jsx, noEmit, strict, exclude, extends, expo/tsconfig.base

### Community 85 - "Progress — Truthful Pro"
Cohesion: 0.25
Nodes (7): API (`api/`, Cloudflare Worker + Hono + D1 + R2), Mobile app (`mobile/`, Expo SDK 58 / React Native, TypeScript, iOS + Android), Next steps, Progress — Truthful Pro, Staff dashboard (`dashboard/`, React + Vite, installable web), Tech stack, What is built

### Community 86 - "dev-wa.cjs"
Cohesion: 0.25
Nodes (6): [code, phone = '0501234567'], crypto, fs, path, raw, vars

### Community 87 - "Dubai Clearance — Glassmorphism Refactor Plan"
Cohesion: 0.25
Nodes (7): Bugs fixed during the refactor, Dubai Clearance — Glassmorphism Refactor Plan, Legacy screens — all refactored ✅, Per-screen checklist, Scope, Shared design foundation, Verification and rollout

### Community 88 - "d1-restore-order.cjs"
Cohesion: 0.36
Nodes (7): count(), fs, kind(), ordered, out, sql, unknown

### Community 89 - "Project rules"
Cohesion: 0.29
Nodes (6): `dashboard/`, `api/` and HTML templates, `mobile/` (strict), Project rules, ثوابت المحادثة (أمر المالك، دائماً), شاشات مجمّدة (قرار المالك، 6 ديسمبر 2026): لا تُعدَّل أبدًا, قاعدة العمل على الصفحات (من المالك)

### Community 90 - "Backup and restore"
Cohesion: 0.29
Nodes (6): Backup and restore, Drill schedule, Key escrow (do this once, before real data exists), Restore into a SEPARATE database (verified procedure), Routine protection, What must be backed up: all four, or a restore is incomplete

### Community 91 - "Preview the team dashboard locally (or in a GitHub Codespace)"
Cohesion: 0.29
Nodes (6): 1. First time only, 2. Every time (two terminals), 3. Sample data (optional, once), 4. Signing in locally, Notes, Preview the team dashboard locally (or in a GitHub Codespace)

### Community 92 - "Gap analysis: "Claude Code Request Workflow" spec (20 Nov 2026) vs what is built"
Cohesion: 0.29
Nodes (6): Batch log, Decisions recorded from the owner (20 Nov 2026), Gap analysis: "Claude Code Request Workflow" spec (20 Nov 2026) vs what is built, (older) Still open after batch 2, Owner instructions for batch 3 (20 Nov 2026) and how they were met, Still open after batch 3

### Community 93 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, android, ios, start, test, typecheck, web

### Community 94 - "priceGuide.ts"
Cohesion: 0.38
Nodes (5): formatRange(), PRICE_GUIDE, PriceGuide, PriceRange, catalogueServices

### Community 98 - "scanner-service/package.json"
Cohesion: 0.29
Nodes (6): name, private, scripts, start, type, version

### Community 100 - "Repositories: single source of truth"
Cohesion: 0.33
Nodes (5): Cautions, Decision, If the owner later wants one repository only (owner's call; none of this is done), Repositories: single source of truth, Why there are two repositories

### Community 103 - "backup-restore-drill.sh"
Cohesion: 0.60
Nodes (5): keys(), mkcopy(), serve(), backup-restore-drill.sh script, stop()

### Community 104 - "e2e-run.sh"
Cohesion: 0.60
Nodes (5): cleanup(), rnd(), e2e-run.sh script, start_api(), stop_api()

### Community 106 - "Document review: manual review is the official method (no OCR)"
Cohesion: 0.40
Nodes (4): Document review: manual review is the official method (no OCR), If OCR is added later, What that means in the product, Why this is safe to launch with

### Community 107 - "Legal text for TypeSafe review (Terms + Privacy, English source)"
Cohesion: 0.40
Nodes (4): Business logic the text must reflect, English text, Legal text for TypeSafe review (Terms + Privacy, English source), Please check

### Community 108 - "Pricing: manual quote per request, approved by the customer"
Cohesion: 0.40
Nodes (4): Flow, Placeholder fees, Pricing: manual quote per request, approved by the customer, Tests

### Community 109 - "TRUTHFUL PRO — approved mobile implementation contract"
Cohesion: 0.40
Nodes (4): Integration gating, Service data architecture, TRUTHFUL PRO — approved mobile implementation contract, Visual truth

### Community 114 - "App Store / Google Play readiness (checked 22 Nov 2026)"
Cohesion: 0.50
Nodes (3): App Store / Google Play readiness (checked 22 Nov 2026), Met in the app, Must be done before submitting (owner decisions or external)

### Community 115 - "طلب للباك اند (كودكس): الأرشيف + بيانات الحساب"
Cohesion: 0.50
Nodes (3): طلب للباك اند (كودكس): الأرشيف + بيانات الحساب, ١) `GET /v1/me` يرجع رقم الهاتف, ٢) الاحتفاظ بملفات العميل في الأرشيف

### Community 116 - "ملاحظات الإطلاق"
Cohesion: 0.50
Nodes (3): شاشات مجمّدة (قرار المالك، 6 ديسمبر 2026): لا تُعدَّل أبدًا, شاشة الدخول والتسجيل (قرار المالك), ملاحظات الإطلاق

## Knowledge Gaps
- **3 isolated node(s):** `RFC-6238`, `RFC-6238`, `expo/tsconfig.base`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 899 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **40 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `file()` connect `backup-drill.cjs` to `test-sync-map.mts`?**
  _High betweenness centrality (0.128) - this node is a cross-community bridge._
- **What connects `RFC-6238`, `RFC-6238`, `expo/tsconfig.base` to the rest of the system?**
  _3 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `ref_react` be split into smaller, more focused modules?**
  _Cohesion score 0.05802469135802469 - nodes in this community are weakly interconnected._
- **Why does `react-native` connect `ref_react` to `approvedBanners.ts`, `Txt`, `mobile/src/api.ts`, `CompanyBanner.tsx`, `NewRequestScreen.tsx`, `RegisterScreen.tsx`, `mobile/App.tsx`, `bannerPhotos.ts`, `tr`, `clientStorage.ts`, `RequestWizard.tsx`, `LoginScreen`, `dependencies`, `RegisterScreen`, `ClientWorkspace.tsx`, `Glass.tsx`, `Icon`, `mobile/package.json`, `ServicesScreen.tsx`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **Should `approvedBanners.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.028985507246376812 - nodes in this community are weakly interconnected._
- **Why does `TRUTHFUL PRO — App overview for an independent type-safety / defect review` connect `TRUTHFUL PRO — App overview for an independent type-safety / defect review` to `RequestWizard.tsx`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._
- **Should `dashboard/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.05990338164251208 - nodes in this community are weakly interconnected._