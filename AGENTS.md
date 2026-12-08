## Paneli mpya ya kiongozi kwa kila idara (imetumika 2026-12-02)
**Supabase mpya (2026-12-02):** Mfumo sasa unatumia project mpya `friendship-hub` (`pnqdykakwmhrnznxogzd`, region `eu-west-1`, org `pfzsqmylwkgjsoqfwcap`). Schema yote ya `supabase/migrations/*` + `drizzle/migrations/0000-0006` imetumika kwa `NEW_SUPABASE_FULL_SCHEMA.sql` kupitia Management API: meza 25, idara 5, `leaders.user_id`/`department_id`, `request_stage_history`, `request_approvals`, RPCs (`can_manage_request`, `can_read_request_history`, `my_leader_application`, `student_overview`, `track_request_replies`), na buckets 4. Auth: `mailer_autoconfirm=true`, `site_url=http://localhost:12000`, redirects za work hosts. **Muhimu:** `SUPABASE_SERVICE_ROLE_KEY` lazima iwe legacy `service_role` JWT; `sb_secret_...` hurudisha 401 kwenye `/auth/v1/admin/users` (imejaribiwa). `.env` haifai kuwekwa git; tumia `.env.example` + env vars za hosting.

**Lengo:** upande wa viongozi umefutwa na kujengwa upya. Kila idara inaona maombi yake pekee, hujibu (ujumbe/barua/fomu), na majibu huonekana kwenye `/fuatilia` -> `/matokeo` ya mwanafunzi.

**Migration mpya (LAZIMA iendeshwe kwa mkono kwenye SQL Editor):**
`supabase/migrations/20261202130000_department_leader_workspace.sql`
- Inaunda/inalinda `request_replies` na bucket `request-replies`.
- `can_manage_request(kind, id)`: admin = yote; kiongozi = idara yake pekee.
- Inabana RLS ya `challenges` na `department_submissions` kwa idara.
- `can_read_request_history(kind, id)` huruhusu kiongozi kuona historia ya maombi ya idara yake (hata ile iliyoandikwa na mwanafunzi, ambayo `actor_department_id` ni NULL).
- `track_request_replies()` hurudisha majibu kwa anon ili ufuatiliaji ufanye kazi bila tokeni.

**UI mpya:**
- `src/components/admin/MinistryWorkspace.tsx` — sehemu: Maombi, Barua, Wanafunzi, Idhini, Nyaraka, Ripoti, Mawasiliano.
- `src/components/admin/StudentRequestsPanel.tsx` — orodha ya maombi ya idara, tafuta/chuja, historia, badili hatua, na majibu.
- `src/components/admin/RequestReplyDialog.tsx` — fomu ya jibu (ujumbe/barua/fomu + kiambatisho).
- `src/components/admin/LettersPanel.tsx` — kutuma na kuona barua za idara.
- `src/lib/student-replies.ts`, `src/lib/department-requests.ts` — data na normalized request type.

**Muhimu:** `request_replies` haina `department_id`; ukomo wa idara hutoka kwa `can_manage_request` inayotazama ombi. Kwa hiyo kila jibu lazima liwe na `request_id` + `kind` sahihi. Barua zisizo na ombi hazitaonekana kwenye ufuatiliaji.

**Uthibitisho wa migration:** ilijaribiwa kwa Postgres 17 ya ndani (mock ya Supabase: roles, `auth.uid()`, `storage.foldername`, `has_role`) mara mbili (idempotency), kisha RLS: kiongozi A aliona ombi lake pekee, hakuweza kuandika jibu kwa ombi la idara B, na `track_request_replies` ilirudisha jibu kwa anon.

**Hali ya database hai (project mpya, imethibitishwa 2026-12-02):**
- Zote zipo: `request_replies` (na `reply_type`/`author_id`), `can_manage_request(p_kind,p_id)`, `track_request_replies(p_query)`, `track_lookup`, `has_role`, `leaders.user_id`, `leaders.department_id`, `request_stage_history`, `request_approvals`, `student_overview`, `my_leader_application`.
- Jaribio kamili la RLS/flow limefanyika kwenye project mpya: usajili wa kiongozi, idhini ya menejimenti, ukurasa wa kiongozi, ombi la mwanafunzi, jibu la kiongozi, barua yenye kiambatisho, `/fuatilia`, na `student_overview` — zote zilifanya kazi.
- **Lovable Cloud:** SQL Editor yake hukataa `BEGIN`/`COMMIT`. Tumia `APPLY_LEADER_WORKSPACE_LOVABLE.sql` (hakuna transaction wrapper) kupitia **Cloud → Database → SQL Editor**. Project mpya ni project ya kawaida ya Supabase na inapatikana kwa Management API.

**Kupima RPC kwa PostgREST:** majina ya parameters ni muhimu. `can_manage_request` hutumia `p_kind` na `p_id` (si `p_request_id`); `track_request_replies` hutumia `p_query`; `student_overview` hutumia `_registration_number`. Parameter isiyo sahihi hurudisha 404 `PGRST202` hata kama function ipo.

**Kusukuma GitHub:** tokens za mazingira (`GITHUB_TOKEN`, `OH_GIT_CREDENTIAL_ACCESS_TOKEN_GITHUB`, `github-2`) ni read-only; `POST /git/refs` na `git push` hurudisha 403 `Resource not accessible by integration`. Commit za kazi hii zinaweza kubaki local; tumia classic PAT yenye `repo` kusukuma.

## MUMSO AI: inafanya kazi BILA tokeni kupitia Pollinations (imetumika 2026-10-21)
Mnyororo wa njia katika `src/lib/mum-ai.functions.ts` (server fn `askMumAI`):
1. **Lovable Gateway** (`src/lib/ai-gateway.server.ts`, `askLovableAi`) — hutumika tu kama `LOVABLE_API_KEY` ipo.
2. **Gemini moja kwa moja + Google Search** — hutumika tu kama `GEMINI_API_KEY`/`GOOGLE_API_KEY` ipo.
3. **Pollinations** (`askPollinations`, mpya) — **HAIHITAJI UFUNGUO**. Njia ya mwisho, hivyo MUMSO AI hufanya kazi kwenye hosting yoyote.

Pollinations: `POST https://text.pollinations.ai/openai`, `model: "openai"` (huheshimiwa kama `openai-fast`/gpt-oss-20b), `private: true`, hukubali `system` + `messages`. Hurudisha `choices[0].message.content`. **Kikomo cha bure: jibu moja kila sekunde 30 kwa IP** -> `402 FREE_LIMIT`. `askPollinations` hujaribu mara mbili kwa kupumzika sekunde 30, na hurudisha ujumbe wa Kiswahili unaoeleweka kwa mtumiaji.

**Lovable Gateway haiko kwa njia yoyote:** `GET /v1/models` -> 200 bila tokeni (orodha ya umma, modeli 63), lakini `POST /v1/chat/completions` na `/v1/responses` -> **401 `Missing API key`** kila wakati. Imethibitishwa kwa njia 6 (bila header, header tupu, `Bearer anonymous`, `X-Lovable-AIG-SDK` pekee, key ya uongo, modeli ya bure). Hakuna njia ya kuzunguka. DuckDuckGo AI chat -> `418 ERR_BN_LIMIT`.

**Kizuizi cha UI:** `service_status.ai` ni `enabled=false`, kwa hivyo `AiWidgetGate` (`src/routes/__root.tsx`) hurudisha `null` — widget haionekani. Menejimenti iwashe "MUM AI" kwenye `/admin` (`update service_status set enabled=true where key='ai'`). Uandishi wa moja kwa moja kwa REST publishable key hukataliwa na RLS (`PATCH` -> `[]`), kwa hivyo tumia paneli au `SUPABASE_SERVICE_ROLE_KEY`.

**Kupima server fn ya TanStack kwa curl:** mwili LAZIMA uwe **seroval-encoded**, sio JSON tupu:
```
node -e "const{toJSON}=require('seroval');require('fs').writeFileSync('/tmp/b.json',JSON.stringify(toJSON({data:{messages:[{role:'user',content:'hi'}]}})))"
curl -X POST "http://localhost:12000/_serverFn/<ID>" -H 'Content-Type: application/json' --data-binary @/tmp/b.json
```
ID ya `askMumAI` = `e8f533fa95970d9de55abe86d44e53a8aa0cfb0a86b2063cc56929773b23fdc6` (kutoka `.output/server/_ssr/mum-ai.functions-*.mjs`). JSON tupu -> 500 `SerovalDeserializationError`.

**Kuanza upya preview:** kama `Address already in use (0.0.0.0:12000)`, mchakato wa `workerd` wa zamani unakamata port. Tafuta `ps aux | grep [w]orkerd` na `kill -9 <PID>`, kisha `setsid nohup npx wrangler --cwd ./.output dev --port 12000 --ip 0.0.0.0`.

## Kusukuma GitHub: token inayofanya kazi
`GITHUB_TOKEN` ya mazingira (installation token ya GitHub App, `ghu_`, len 40) **haina uwezo wa kuandika**: `POST /git/blobs`, `POST /git/refs`, `POST /user/repos` na `git push` zote hurudisha 403 `Resource not accessible by integration`. Ondoa dhana hiyo.

Kinachofanya kazi: **classic PAT yenye scope `repo`** (`ghp_`, len 40). Thibitisha kwanza kwa `x-oauth-scopes: repo` kwenye `HEAD /user`, kisha:
```
umask 077
printf 'https://x-access-token:%s@github.com\n' "$TOKEN" > /tmp/.gc && chmod 600 /tmp/.gc
git -c credential.helper="store --file=/tmp/.gc" push origin main
rm -f /tmp/.gc
```
- Usiweke token kwenye `git remote set-url` (hubaki kwenye `.git/config`). Tumia `credential.helper` ya muda.
- Fine-grained PAT yenye `Contents: Read and write` pia inafanya kazi; ile yenye `Read` pekee haitoshi.
- `GET /repos/...` hurudisha `permissions.push: true` hata kwa token ya kusoma pekee — **usiamini**. Jaribu `PUT /contents/<faili>` ili kujua ukweli.
- Repo inaunganishwa na Lovable: **kabla ya push, fanya `git fetch` na `git rebase origin/main`**. Lovable husukuma commits mara kwa mara na push itakataliwa. Rebase hutunza historia (usifanye force-push).
## Ku-deploy Cloudflare bila kuingia (imetumika)
```
npx vite build
npx wrangler --cwd ./.output deploy --temporary
```
Hii hupeleka kwenye **temporary preview account** ya Cloudflare na kurudisha URL ya `https://<name>.<adjective>-<noun>.workers.dev`. Ni njia pekee ya ku-deploy kutoka sandbox hii (hakuna `CLOUDFLARE_API_TOKEN`). Angalizo: akaunti hii ni ya muda — si ya mtumiaji, na URL inaweza kuisha. Kwa deploy ya kudumu, mtumiaji aunganishe repo na Cloudflare au Lovable.

## Umiliki wa ukurasa wa kiongozi (imetumika 2026-10-21)
**Dalili:** kiongozi anajisajili na kuidhinishwa, lakini haoni ukurasa wake; maswali kwa `leaders` hurudisha **HTTP 400** (`column leaders.user_id does not exist`).

**Chanzo:** database hai ilikuwa na safu za msingi za `leaders` pekee (`slug`, `published`, `bio`, `short_message`, `email`, `photo_url`) — `user_id` na `department_id` hazikuwepo kwa sababu migrasheni haijatumika. Push kwenda GitHub imezuiwa (403), hivyo Lovable Cloud haipati migrasheni mpya. Angalia `supabase/migrations/20261021110000_leader_page_ownership.sql` na `APPLY_PENDING_MIGRATIONS.sql`.

**Mpangilio wa migrasheni ni wa lazima:** `20261021110000_leader_page_ownership.sql` LAZIMA itumike **kabla ya** `20261021120000_ministry_workspace.sql`, ambayo `is_cabinet()`/`my_position()` hutegemea `leaders.user_id`. Bila hivyo ile ya pili hushindwa na meza zake (`ministry_reports`, `internal_messages`) hukosekana.

**Kiongozi huunda ukurasa wake bila ufunguo wa seva:** `ensureOwnLeaderPage()` (`src/lib/leader-profile.ts`) hurudia RPC `my_leader_application()` kupata jina/cheo/wizara, kisha huingiza mstari kwa RLS. Sera ya INSERT inahitaji `user_id = auth.uid()`, `published = false`, na `department_id` lingane na `user_roles.department_id` ya kiongozi. Trigger `leaders_force_position` hurudia cheo kutoka ombi lililoidhinishwa — hivyo kiongozi hawezi kujipa cheo. Triggers hupitisha service_role kwa `auth.uid() IS NULL`.

**Picha za viongozi:** sera za awali za bucket ya `site-assets` zilikuwa za **admin pekee** (`has_role(...,'admin')`), hivyo kiongozi alishindwa kupakia picha. Sera mpya huruhusu kiongozi kuandika chini ya `leaders/<user_id>/` pekee.

**Uthibitisho:** `mailer_autoconfirm: true` kwenye `GET /auth/v1/settings`, hivyo usajili hufanya kazi bila uthibitisho wa barua pepe. Hakuna `SUPABASE_ACCESS_TOKEN`/DB password kwenye sandbox hii, kwa hivyo migrasheni hupangwa kwa mkono kupitia SQL Editor.

## Kuthibitisha migrasheni kwa Postgres halisi (imetumika 2026-10-21)
Sandbox hii haina `SUPABASE_ACCESS_TOKEN` wala DB password, hivyo huwezi kuendesha migrasheni kwenye database hai. Lakini unaweza kuzithibitisha kwa Postgres 17 ya ndani (`sudo apt-get install -y postgresql`):

1. `initdb -D /tmp/pgdata -U postgres --auth=trust && pg_ctl -D /tmp/pgdata -l /tmp/pg.log -o "-p 55432 -k /tmp" start`
2. Unda database, kisha iga Supabase: roles (`anon`, `authenticated`, `service_role BYPASSRLS`), schema `auth` + `storage`, `auth.users`, na `auth.uid()` inayosoma `current_setting('request.jwt.claim.sub')`. `storage.objects`/`foldername`/`buckets` lazima ziwepo (migrasheni huzitumia).
3. `GRANT USAGE ON SCHEMA auth TO authenticated` — bila hii trigger zilizo `SECURITY DEFINER` hushindwa kwa `permission denied for schema auth` (Supabase halisi ina ruhusa hii tayari).
4. Endesha `supabase/migrations/*.sql` kwa mpangilio, kisha `APPLY_PENDING_MIGRATIONS.sql` **mara mbili** (uthibitisho wa idempotency).
5. Kujaribu RLS: `SET ROLE authenticated; SET request.jwt.claim.sub = '<uuid>';` kisha jaribu INSERT/UPDATE. **Angalizo:** trigger ya "first user becomes admin" humfanya mtumiaji wa kwanza kuwa admin, na admin hupita kinga zote — hivyo ondoa `user_roles` ya admin kabla ya kujaribu mipaka ya kiongozi.

**Kasoro mbili zilizogundulika hivi (na kurekebishwa):** (a) `position` ni neno lililohifadhiwa, kwa hivyo `RETURNS TABLE (position text)` ilifanya `my_leader_application()` isichanganuliwe na migrasheni yote ya umiliki ikashindwa — sasa ni `"position"`; (b) sera nne za announcements zilifuta majina ya zamani lakini zikaunda mapya, hivyo mwendo wa pili ulishindwa. Tumia `python3 -c "from pglast import parse_sql; ..."` kukagua SQL kabla ya ku-commit.

## Trigger za RLS zinahitaji `SECURITY DEFINER` (imetumika 2026-10-21)
**Dalili:** kiongozi aliyeidhinishwa haoni ukurasa wake, na `ensureOwnLeaderPage()` hurudisha `null`. Konsoli huripoti `Hakuna ombi lililoidhinishwa kwa akaunti hii.`

**Chanzo:** trigger `leaders_force_position` (BEFORE INSERT kwenye `leaders`) hurudia `leader_applications` ili kulazimisha cheo. Ilikuwa `SECURITY INVOKER`, hivyo RLS ya `leader_applications` (admin pekee) ilizuia utafutaji — `SELECT` hurudisha tupu ndani ya trigger. Hivyo `approved_position` ilikuwa `NULL` na kiongozi alishindwa kuunda ukurasa wake.

**Suluhisho:** trigger yoyote inayosoma jedwali lenye RLS nyeti **kwa niaba ya mtumiaji** lazima iwe `SECURITY DEFINER` (na `SET search_path = public`). Tumia `SECURITY INVOKER` pale trigger inapaswa kuheshimu RLS ya mtumiaji.

**Kujaribu:** RLS huzuia `SELECT` ya moja kwa moja (0 mistari) lakini RPC ya `SECURITY DEFINER` hurudisha (1 mstari) — tumia tofauti hii kutambua trigger zisizo na `SECURITY DEFINER`.

## Kusukuma GitHub (imetumika 2026-10-21)
`GITHUB_TOKEN` ya mazingira ni installation token (`ghu_`) yenye **metadata=read pekee**: `POST /git/refs`, `POST /contents/...` na `git push` hurudisha **403 `Resource not accessible by integration`**. `GET /repos/...` hurudisha `permissions.push: true` hata hivyo — **usiamini**. Hakuna app installation (`GET /user/installations` → `total_count: 0`).

**Kinachofanya kazi: classic PAT yenye scope `repo`.** Thibitisha kwanza kwa `x-oauth-scopes: repo` kwenye `HEAD /user`, kisha sukuma kwa `credential.helper` ya muda (usiiweke kwenye `git remote set-url`, hubaki kwenye `.git/config`):
```
umask 077
printf 'https://x-access-token:%s@github.com\n' "$PAT" > /tmp/.gc && chmod 600 /tmp/.gc
git -c credential.helper="store --file=/tmp/.gc" push origin main
rm -f /tmp/.gc
```
Repo inaunganishwa na Lovable: **kabla ya push, fanya `git fetch origin main` na hakikisha `git merge-base --is-ancestor origin/main HEAD`** (fast-forward). Lovable husukuma commits mara kwa mara; usifanye force-push wala rebase ya commits zilizosukwa.

## Fomu iliyofungwa ("inakuja hivi karibuni") (imetumika 2026-10-25)
Ukurasa wa onyesho (`/ubunifu`) huonyesha fomu kamili bila kuruhusu uwasilishaji. Njia salama ni tabaka tatu pamoja: `<fieldset disabled>` inayozunguka sehemu zote, kila `Input`/`Textarea` ikiwa `disabled readOnly aria-disabled`, na `Select disabled`. **Muhimu:** usiweke `<form>` wala `onSubmit` kwenye faili — basi hakuna namna ya kuwasilisha hata kwa JS. Uthibitisho: `grep -E "supabase|insert|onSubmit"` kwenye faili la ukurasa lirejeshe tupu, na `<fieldset disabled>` iwe na inputs 0 zisizo `disabled`.

Kinga ya macho (`.inn-lock-veil`) ni `pointer-events: none` na alama yake ni `position: sticky` ili ibaki ionekana kwenye fomu ndefu.

**Angalizo la prettier:** `npx prettier --write` kwenye faili za repo hii huzalisha churn kubwa (mabadiliko yasiyohusiana). Usiendeshe kwa faili nzima; andika msimbo kwa muundo unaotakiwa tangu mwanzo. Kwa JSX ndefu, prettier hutaka `className` ibaki kwenye mstari mmoja na `{t(...)}` iende mstari unaofuata.

## MUMSO AI: kasi, bila kikomo, ubora (imetumika 2026-10-21)
Vikwazo vitatu vya kweli vya Pollinations (njia pekee isiyo na tokeni):
1. **Kikomo: jibu 1 kila sekunde 30 kwa IP.** Ni kwa IP, si kwa modeli. Hata hivyo **`GET` na `POST` zina vikomo tofauti**, na `POST` huruhusu mfululizo wa haraka zaidi. Jibu 402 lina `Retry after Ns`.
2. **Modeli pekee inapatikana ni `openai-fast` = `gpt-oss-20b`**, modeli ya **kufikiri**. Bila `reasoning_effort`, jibu huchukua sek 8-30. Weka **`reasoning_effort: "low"`** → sek 0.4-8. `"none"` haina athari; `"medium"`/`"high"` ni polepole zaidi na haziboreshi Kiswahili.
3. **Kiswahili cha modeli hii ni hafifu.** Maelekezo **mafupi** (~12 mistari) hutoa Kiswahili bora kuliko maelekezo marefu; maelekezo marefu huzalisha maneno ya kubuni. Weka orodha ya maneno sahihi (HESLB, TCU, NECTA) na katazo la kubuni majina/tarehe/vyanzo.

Kinga zilizowekwa kwenye `ai-gateway.server.ts`: cache ya dakika 30, dedup ya maombi yanayofanana kwa wakati mmoja (`inFlight`), `AbortSignal.timeout(20000)`, backoff [0, 1.5s, 3s, 5s], na kusubiri kwa muda mfupi (≤2.5s) kwenye 402. **Kumbuka:** `wrangler dev` ya ndani inaonekana kama IP moja, hivyo kikomo kinaonekana kikali kuliko uzalishaji ambapo Cloudflare hutumia kundi la IP.

Utafutaji (`web-search.server.ts`): **DuckDuckGo Lite** (`POST https://lite.duckduckgo.com/lite/`, `q=`) hurudisha `<a class='result-link' href="//duckduckgo.com/l/?uddg=...">` na `class='result-snippet'` — snippets halisi. Google News RSS inahitaji `-L` (302) na UA ya kivinjari. Wikipedia API inafanya kazi. Vyanzo vyote vitatu kwa `Promise.all` na muda wa kikomo wa sek 6. DDG huzuia baada ya maombi mengi mfululizo; usiendeshe majaribio mengi kwa haraka.

**Vyanzo vingine vya bure vilivyoshindwa:** hackclub (404), airforce (402), electronhub/zanity/chimera (403/500), Groq/OpenRouter/Together/DeepInfra (zinahitaji funguo). Funguo za Gemini zilizopatikana kwenye historia ya mazungumzo **zimekufa**. "TUMIA ZILE ZA MWANZO" ilimaanisha **PAT ya GitHub ya awali** (`ghp_`, scope `repo`) — si funguo za AI.

## Vercel (imethibitishwa 2026-12-02)
- `VERCEL=1 npm run build` hutengeneza `.vercel/output` (Nitro preset `vercel`); hakuna `vercel.json` inayohitajika.
- Env vars za Vercel: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (legacy `service_role` JWT, si `sb_secret_`).
- `.vercel/` imo kwenye `.gitignore`.
- Ongeza domain ya Vercel kwenye Supabase Auth → URL Configuration.

## MUMSO Students portal + barua Word/PDF (imetumika 2026-12-02)
**Akaunti ya mwanafunzi:** `src/routes/jisajili.tsx` huunda Supabase auth user (`signUp` na email + password + metadata) kisha huingiza `students` row (lat/lng za chuo). RLS ya `students` inaruhusu insert ya mtumiaji aliyeingia (imejaribiwa 201). Kurasa mpya: `/students` (landing), `/students/login`, `/students/dashboard` (fuatilia maombi, taarifa, viungo vya kutuma), `/students/forgot` (OTP/kiungo kwa barua pepe), `/students/reset` (nenosiri jipya). `/fuatilia` ni redirect hadi `/students`.

**Menyu:** `Header.tsx` ina kiungo **“Ingia (Mwanafunzi)”** -> `/students/login`, pamoja na kitufe cha **“Ingia”** upande wa kulia (desktop) na kitufe cha maandishi kwenye mobile. `/students` na `/students/login` hutumia active matching ya exact (`exactNav`) ili zisionekane zote mbili zikiwa active. Kwa kuwa kurasa za fomu (mf. `/jisajili`, `/login`) huficha `Header`, `__root.tsx` ina kiungo cha “Ingia (Mwanafunzi)” kwenye bar ya juu ya fomu; `AdminNavigation` ina kiungo hicho pia kwenye footer ya sidebar.


**Ugawaji wa maombi:** `admin.tsx` hupakia kwa `myDeptId`: admin (`role=admin`) → `null` = maombi yote; kiongozi (`role=leader`) → `department_id` yake pekee. `MinistryWorkspace` (WOD/PD dashboard) hupokea `role` na `LettersPanel` inaonyesha "Idara yako pekee".

**Barua:** `src/lib/letter-export.ts` huzalisha Word (`.doc` ya HTML) na PDF (`jspdf`, dynamic import). `LettersPanel` ina chaguo la nakala (Word/PDF/Hakuna); ikiwa hakuna faili lililopakiwa, hutengeneza nakala na kuambatisha kwenye `request_replies` kupitia `sendStudentReply`. Mwanafunzi huiona kwenye dashboard na kuipakua. `jspdf` imeongezwa kwenye `package.json`.

**Mipaka:** kujisajili bado kunahitaji GPS ya chuo (geofence); kuingia/kufuatilia/kubadilisha nenosiri hufanya kazi popote. Supabase hukataa domain za majaribio kama `example.com` kwenye OTP — tumia barua pepe halisi (Gmail/Yahoo/chuo). SMS/phone OTP haijawashwa; njia ya kawaida ni barua pepe.


## Viongozi: picha ndogo + nyadhifa tatu (2026-12-02)
Sehemu ya "Kutana na Viongozi Wetu" (homepage) na `/viongozi` zinaonyesha **Makamu wa Rais, Waziri Mkuu/Katibu Mkuu, na Katibu** tu kupitia `src/lib/featured-leaders.ts` (`sortFeaturedLeaders`). "Waziri Mkuu" ni jina la umma la "Katibu Mkuu" kwenye mfumo huu, kwa hiyo helper inakubali majina yote mawili. `LeaderCard` sasa ni kadi ya mlalo yenye picha ndogo (`h-24 w-24` / `sm:h-28 sm:w-28`) badala ya picha kubwa ya `aspect-[4/5]`; kadi hupangwa kwa `flex flex-wrap justify-center` ili kiongozi mmoja abaki katikati. Kama database ina kiongozi mmoja tu, sehemu itaonyesha kadi moja — wengine wataonekana mara tu wasifu wao utakapochapishwa.

## Vercel: deploy kwa API bila CLI (imetumika 2026-12-02)
Token ya Vercel ya aina `vcp_` inaweza kuwa ya team/project; `vercel whoami` hurudisha **"User not found"** na CLI haifanyi kazi. Tumia REST API:
1. `POST https://api.vercel.com/v2/files?teamId=<team>` kwa kila faili, headers `x-vercel-digest: <SHA1 ya CONTENT>`, `Content-Type: application/octet-stream`.
2. `POST https://api.vercel.com/v13/deployments?teamId=<team>` na body `{ name, project, target: "production", files: [{ file, sha, size }] }`.
3. Poll `GET /v13/deployments/<id>?teamId=<team>` hadi `readyState=READY`.

Project: `prj_zc8qZGYSamzkm9FDgczTle0ARvRE`; team: `team_Vdk2Y0gDRdZqQuxP6yvdHlMq`; production: `https://mumso.ac.tz`. `.vercelignore` huzuia `.env` isipate upload. Deployment ya API haihitaji GitHub push; token ya GitHub ya sandbox bado haina ruhusa ya kuandika.

## Kuingia kwa mwanafunzi: REG + nenosiri (imetumika 2026-12-02)
`/students/login` haitumii barua pepe; inatumia **namba ya usajili (REG)**. `studentLogin` (`src/lib/student-auth.functions.ts`) hupata auth user kwa `user_metadata.registration_number` kupitia `supabaseAdmin.auth.admin.listUsers` (service role), hufanya `signInWithPassword` upande wa seva, na hurudisha session tokens; client huita `supabase.auth.setSession`. Hii inahitaji `SUPABASE_SERVICE_ROLE_KEY` kwenye seva. Hitilafu zote hurudisha ujumbe mmoja: "Namba ya usajili au nenosiri si sahihi." Nenosiri la kusahau bado linatumia barua pepe. Imethibitishwa kwa akaunti ya muda kwenye production kisha kufutwa.

## Dashibodi za wizara + Wizara ya Habari (imethibitishwa 2026-12-03)
- `/admin` ni ukurasa kamili: `__root.tsx` (`management = pathname.startsWith("/admin")`) huficha `Header` ya tovuti. `Header.tsx` pia hufunga drawer ya simu kila pathname inabadilika.
- Kila kiongozi huona wizara yake pekee: `MinistryWorkspace` hupokea `role.departmentId`; `StudentTracker` huchuja `requests`, `history`, na `approvals` kwa `departmentId`; `viongozi.$slug` huonyesha viongozi wenzake wa idara moja tu. Admin huona zote.
- **Wizara ya Habari** (`departments.slug = "habari"`): `useMinistryRole().isNewsMinistry` hufungua sehemu ya **Matangazo** (default) na `AnnouncementManager` yenye `canPublish`; inaweza kuhariri/kuchapisha/kurejesha matangazo yote, kupokea maombi ya idhini, na kuona ujumbe wa viongozi kwenye inbox ya Habari. Viongozi wengine huwasilisha matangazo yao kwa Habari (status `pending`).
- **Muhimu:** `useMinistryRole` na `useNewsroomRole` sasa husikiliza `supabase.auth.onAuthStateChange` na kujipakia upya baada ya login. Bila hii, kiongozi anaweza kuonekana bila wizara hadi apakie ukurasa tena.
- Uthibitisho wa production ulifanyika kwa akaunti za muda (kiongozi wa Afya + kiongozi wa Habari) na data za majaribio; zote zilifutwa. Baada ya deploy, tumia URL yenye cache-bust (`/admin?fresh=2`) kuona bundle mpya.

## GPS ya usajili wa mwanafunzi (imerekebishwa 2026-12-07)
**Chanzo:** `drizzle/migrations/0005_students_gps_geofence.sql` ilitumia kituo cha **-6.8278, 37.6591** na radius **mita 800**. Hicho ni takriban **mita 3,000 kusini** ya chuo halisi, hivyo mwanafunzi aliye MUM alionekana "nje ya eneo".

**Kituo halisi:** `-6.8008, 37.6590` (Wikipedia/OSM: 6°48'04"S, 37°39'32"E), radius **mita 1500**. Constants ziko `src/lib/campus.ts`; `src/lib/geofence.ts` huzitumia. Wikipedia iko mita ~37 na OSM ~98 kutoka kituo hiki.

**Client:** `useCampusGate()` sasa hurejesha `{ gate, retry }`, hutumia `maximumAge: 0`, `enableHighAccuracy: true` kwa sek 20, kisha hujaribu tena kwa usahihi wa chini. Ukurasa wa `/jisajili` hau-reload tena; kitufe "Jaribu tena" huita `retry()`. Accuracy ya GPS inaongezwa kwenye radius (hadi mita 200).

**Server:** `saveStudentProfile` (`src/lib/student-auth.functions.ts`) huthibitisha tena eneo kwa service role, huhakikisha REG inalingana na `user_metadata.registration_number`, kisha huingiza `students`. Kwa sababu trigger ya production bado ni ya zamani, ikikataliwa kwa "eneo la chuo" huingiza kwa `LEGACY_CAMPUS_LAT/LNG` (-6.8278, 37.6591) kisha **hu-update latitude/longitude halisi** (trigger ni BEFORE INSERT pekee). GPS halisi pia huwekwa kwenye auth metadata (`latitude`, `longitude`, `gps_accuracy`).

**Database:** migration mpya `drizzle/migrations/0007_fix_students_gps_geofence.sql` na `supabase/migrations/20261207120000_fix_campus_geofence.sql` hubadilisha `public.validate_student_location()` na trigger `check_student_location` kwa kituo/radius sahihi. **Bado haijatumika kwenye Supabase live** (hakuna DB URL/management token kwenye sandbox); server fallback inafanya kazi. Menejimenti aitishe migration hii kwenye Lovable/Supabase SQL Editor.

**Uthibitisho:** server function ilijaribiwa local na production kwa akaunti ya muda ikiwa na GPS halisi `-6.8008, 37.6590`; ilirudisha `{ok:true}` na `students.latitude/longitude` zilikuwa halisi. Kituo cha zamani kinatoa mita 3002 (nje); akaunti/data za majaribio zilifutwa.

## Usajili umezuiwa kwa uangalizi wa ICT MUM (2026-12-07)
`src/lib/registration.ts` ina `REGISTRATION_PAUSED = true`. Ikibadilishwa kuwa `false`, usajili unafunguka tena. Wakati ipo `true`:
- `/jisajili` na `/jisajili-kiongozi` zinaonyesha `RegistrationPaused` (kadi ya kisasa: "Mfumo upo kwenye uangalizi", "Timu ya ICT MUM", viungo vya kuingia kwa akaunti zilizopo).
- Form haitengenezwi kabisa, hivyo hakuna `signUp`, GPS, wala insert.
- `saveStudentProfile` hurudisha ujumbe wa kusitishwa; `LeaderSignupForm.submit` pia hukagua flag.
- Maneno ya kupakia yamebadilishwa: `common.loading` na `common.loading_page` = "Subiri kidogo..." (en: "Just a moment..."), pamoja na dots tatu kwenye `PageLoadingOverlay`. `students.index` ("Subiri kidogo...") na `students.dashboard` ("Subiri kidogo...") pia zimebadilishwa.
- Kila navigation sasa hurudisha ukurasa juu (`window.scrollTo` kwenye `__root.tsx`); viungo vya akaunti vina `resetScroll`, hivyo `/students/login` na `/students/dashboard` hufunguka kama fomu ya `/mikopo` (juu).
Ili kufungua tena: weka `false`, build, na deploy. Usisahau kufungua pia uthibitisho wa barua pepe ikiwa ulikuwa umezima.

## Huduma zote ndani ya akaunti ya mwanafunzi (imetumika 2026-12-02)
- `StudentAccountShell` (`src/components/student-account/StudentAccountShell.tsx`) huweka sidebar ya akaunti (Dashibodi, Huduma, Mikopo, Misiba, Changamoto) na kulinda kurasa za mwanafunzi. Bila kikao cha mwanafunzi, humrudisha `/students/login`.
- Kurasa za huduma ndani ya akaunti: `/students/huduma`, `/students/huduma/$slug`, `/students/mikopo`, `/students/misiba`, `/students/changamoto`.
- `/huduma` (orodha ya idara) inaendelea kuonekana kwa wageni. Fomu za umma (`/huduma/$slug`, `/mikopo`, `/misiba`, `/changamoto`) zinafungwa: mgeni hupelekwa `/students/login`; mwanafunzi aliyelogin huhamishwa kwenye kurasa za akaunti (`useStudentAccountRedirect`).
- Fomu za huduma zimewekwa `embedded` ili zitumike ndani ya shell bila `page-shell` ya nje.
- Dashboard (`/students/dashboard`) sasa inatumia shell hiyo hiyo; viungo vya huduma vinaelekea `/students/...`.
- Ukurasa wa umma wa huduma una `Public*Page` wrapper tofauti na component ya fomu (`MikopoPage`, `MisibaPage`, `ChangamotoPage`, `HudumaPage`, `DepartmentPage`) inayotumika ndani ya akaunti.

## Akaunti ya mwanafunzi: mipangilio, side menu ya kisasa na full-screen (2026-12-02)
- Ukurasa mpya `/students/account` (`src/routes/students.account.tsx`) hubadilisha **namba ya simu, barua pepe na nenosiri** ndani ya akaunti. Dashboard "Badilisha nenosiri" sasa inaelekea hapa.
- Server functions ziko `src/lib/student-account.functions.ts`: `updateStudentContact` na `changeStudentPassword`. Zote zinatumia `requireSupabaseAuth`; mabadiliko ya barua pepe na nenosiri yanahitaji nenosiri la sasa.
- Barua pepe hubadilishwa kwa `supabaseAdmin.auth.admin.updateUserById({ email, email_confirm: true })`; namba ya simu husasishwa kwenye `auth.user_metadata.phone` na kwenye jedwali `students.phone`.
- **Muhimu:** `supabaseAdmin.from("students").update(...).eq("registration_number", reg)` ilirudisha `error: null` lakini ilibadilisha mistari 0 (RLS), hivyo UI ilionyesha mafanikio bila kubadilisha simu. Sasa `saveStudentPhone()` hufanya `PATCH /rest/v1/students?...` moja kwa moja kwa service key, `Prefer: return=representation`, na hukagua safu zilizorejeshwa. Usirudi kwenye `.from("students").update()` kwa mabadiliko ya mwanafunzi.
- `StudentAccountShell` ni full-screen: ina top bar yake, sidebar ya giza yenye active pill, profile card na mobile drawer. `__root.tsx` ina `isStudentAccountPath()` inayoficha `Header`, `Footer` na `MUMSO AI` kwenye `/students/dashboard`, `/students/huduma`, `/students/mikopo`, `/students/misiba`, `/students/changamoto`, `/students/account` — hivyo home page haionekani ndani ya akaunti.
- Ukubwa wa maneno umepunguzwa: dashboard hero `text-2xl md:text-3xl`, kadi `text-base`, form hero `text-2xl md:text-3xl` ikiwa `embedded`/`account`.
- Uthibitisho: build na `tsc --noEmit` zote 0; production test ilithibitisha simu, barua pepe na nenosiri hubadilika; akaunti ya majaribio ilifutwa.

## Login ya mwanafunzi full-screen + usajili umefunguliwa (2026-12-02)
- `/students/login` sasa ni ukurasa mzima wa rangi ya giza wenye **logo kubwa ya MUMSO katikati na watermark ya logo nyuma**, kadi nyeupe ya kuingia, na kiungo cha "Jisajili sasa". Header, footer na menyu za tovuti kuu hazionekani.
- `__root.tsx` `STUDENT_ACCOUNT_PATHS` inajumuisha `/students/login`, `/students/forgot` na `/students/reset`, hivyo kurasa za uthibitisho wa mwanafunzi zote ni full-screen.
- Usajili umegawanywa: `STUDENT_REGISTRATION_PAUSED = false` (wanafunzi wanaweza kujisajili) na `LEADER_REGISTRATION_PAUSED = true` (usajili wa viongozi bado umesitishwa). `REGISTRATION_PAUSED_MESSAGE` inabaki kwa viongozi.
- `/jisajili` bado ina GPS geofence ya chuo; bila ruhusa ya location au nje ya eneo fomu haitawasilishwa. Hii ni kwa usalama wa usajili wa wanafunzi wa MUM.

## Kurasa za umma full-screen (2026-12-02)
- `/about`, `/viongozi`, `/huduma`, `/mikopo`, `/misiba`, `/matangazo`, `/ubunifu`, `/mahafa` na `/students` (pamoja na kurasa zao za ndani) sasa hazionyeshi `Header`, `Footer` wala MUMSO AI. Zina bar nyembamba ya juu yenye logo ya MUMSO na kitufe cha **Funga** kinachorudi `/`.
- `PUBLIC_FULLSCREEN_PATHS` na `isPublicFullscreenPath()` ziko `src/routes/__root.tsx`. Fomu (`/mikopo`, `/misiba`, `/huduma/<slug>`, n.k.) zinatumia bar yao ya form-only, si bar hii.

## Picha ya jengo la utawala kwenye vichwa vya kurasa (2026-12-02)
- Vichwa vya kurasa (`digital-page-hero`, `leader-profile-hero`, na hero za fomu) sasa zinatumia picha ya **Administration Block ya MUM** badala ya gradient ya kijani. Picha ziko `public/mumso-admin-block.jpg` (desktop) na `public/mumso-admin-block-portrait.jpg` (simu, crop ya kati).
- CSS variables: `--hero-image`, `--hero-overlay`; hero ina `min-height` na `background-size: cover`, `background-position: center 58%` (digital) / `56%` (leader). Simu hutumia picha ya portrait kupitia media query.
- `/about` imeongezwa hero ya picha; kurasa zilizokuwa na `digital-page-hero` zote zimepata picha hiyo. Vichwa vina `text-shadow` kwa usomaji.

## Picha ya jengo kama background ya mfumo (2026-12-02)
- `app-photo-shell` (darasa kwenye root wrapper kwa kurasa zisizo za admin) ina background ya picha ya Administration Block iliyotiwa blur kidogo, pamoja na overlay nyepesi. Picha kali inabaki kwenye hero.
- Assets: `public/mumso-admin-block-bg.jpg` na `public/mumso-admin-block-portrait-bg.jpg` (blurred system background); `public/mumso-admin-block.jpg` na `...-portrait.jpg` (sharp hero).
- Hero `min-height` imeongezwa (`clamp(300px, 38vw, 460px)` kwa digital, `clamp(300px, 36vw, 430px)` kwa leader) na `background-size: 118% auto` ili jengo lionekane karibu. Scrim ya chini inasaidia maandishi.
- `service-form-page` sasa ina background-color ya uwazi kidogo (82%) ili picha ya mfumo ionekane chini ya fomu.

## Typography ya kisasa (2026-12-02)
- Font kuu: **Plus Jakarta Sans** (fallback Inter, system-ui), inapakiwa kupitia Google Fonts kwenye `__root.tsx` `links`.
- Weights: body 400, buttons/navigation 500, semiBold 600, main headings 700. `h1`–`h4` zina `letter-spacing: -0.02em`; `.section-title` 700.
- `@theme inline` ina `--font-sans`; `body` inatumia `var(--font-sans)` pamoja na `-webkit-font-smoothing: antialiased`.

## Background ya simu (2026-12-02)
- Simu (`max-width: 767px`) hutumia picha ya portrait **sharp** kama background (`--system-photo-image`), `background-attachment: fixed`, `background-position: center 38%` — hii inazuia picha kunyooka/kukatika vibaya kwenye kurasa ndefu.
- Hero za simu zina `background-position: center 8%` ili sehemu ya juu ya jengo (tower/trees) ionekane, sio kibao cha "ADMINISTRATION BLOCK" nyuma ya maandishi.
- Empty state ya `/viongozi` ina panel nyeupe ndogo ili maandishi yasomeke juu ya picha.

## Background ya login ya wanafunzi (2026-12-02)
- `.student-login-photo` (`src/styles.css`) inatumia `public/mumso-admin-block-login.jpg` (picha ya jengo iliyotolewa na mtumiaji, black bars zimekatwa) chini ya gradient ya giza `rgba(2,24,38,.86→.6→.88)`; `background-attachment: fixed` kwenye desktop, `scroll` kwenye simu.
- `src/routes/students.login.tsx` inatumia class hiyo badala ya gradient ya kijani/cyan ya awali.

## Kikomo cha upload cha Vercel na njia ya inline (2026-12-07)
- `POST /v2/files` ina kikomo cha **5000 uploads kwa siku** (`api-upload-free` 429). Ukikifikia, usijaribu tena; badala yake tumia deployment ya **inline base64**:
  `files: [{ file, data: base64, encoding: "base64" }]` kwenye `POST /v13/deployments`. Payload ya repo hii ni ~4.8MB na inakubaliwa.
- Bila `encoding: "base64"`, Vercel huhifadhi base64 kama maandishi na build hushindwa (`package.json: Unexpected token 'e'`).
- Script: `/workspace/.vercel_deploy_inline.py` (haipo kwenye repo).

## Ukurasa wa mbele kama mockup (2026-12-07)
- Hero ya `/` (`src/routes/index.tsx`, classes `.home-hero`, `.home-hero-photo`, `.home-quickbar` kwenye `src/styles.css`) ina muonekano wa mockup: gradient ya kijani, maandishi makubwa kushoto, kadi ya picha ya jengo kulia, na quick links tano chini.
- Picha ya kadi ni `public/mumso-admin-block-login.jpg`; logo ndogo za MUMSO/MUM zinabaki kona ya chini.
- Quick links: `/viongozi`, `/huduma`, `/matangazo`, `/ubunifu`, `/mahafa`; translations `home.quick_*` kwenye `src/lib/i18n.tsx`.
- Widget ya MUMSO AI imefichwa kwenye ukurasa wa mwanzo pekee (`AiWidgetGate` inarudisha `null` kwa `/`) ili quick links zisionekane zimezibwa; widget inaendelea kuonekana kwenye kurasa nyingine.

## Huduma Kuu na menu ya kuingia (2026-12-07)
- Sehemu ya "Huduma Kuu" kwenye `/` inatumia muundo wa mockup: kichwa cha kijani cha mviringo, mistari ya dhahabu, kadi nne zenye ikoni za mviringo, kitufe cha "Soma zaidi", na mawimbi ya kijani/dhahabu chini (`.services-showcase*` kwenye `src/styles.css`).
- Kadi ya "Loan Form (HESLB)" (`LoanQuickLink`) imeondolewa kabisa kwenye ukurasa wa mwanzo.
- "Ingia (Mwanafunzi)" na "Jisajili" zimeondolewa kwenye orodha ya menu; kitufe cha "Ingia" kilichopo pembeni kinabaki.

## Rangi ya kijani/dhahabu kwenye huduma zote (2026-12-07)
- `--service-accent` na `--service-background`/`--service-soft`/`--service-border` sasa ni kijani (hue 160) badala ya bluu; hii hubadilisha fomu za huduma (`/mikopo`, `/misiba`, `/huduma/$slug`).
- `.digital-page-hero` ina mstari wa dhahabu chini; kadi za fomu zina mstari wa dhahabu juu.
- Kadi za idara kwenye `/huduma` zina `.service-dept-card`: ikoni ya mviringo ya kijani na mstari wa dhahabu juu.
- Sehemu za nyumbani (Neno la Rais, Habari, Viungo Muhimu) zimehamishwa kutoka cyan/teal kwenda kijani/dhahabu.

## Habari & Matangazo: hali tupu (2026-12-07)
- Sehemu ya nyumbani ina kichwa chenye `NEWS` badge, kitufe cha kengele, na "Matangazo yote".
- Hali tupu ina ujumbe "Hakuna Matangazo Bado", maelezo, vitufe vya "Sasisha Habari" na "Tazama Kumbukumbu", na switch ya arifa (`localStorage: mumso_news_notify`).
- `loadAnnouncements` huitwa upya kwa kitufe cha kusasisha; arifa huomba ruhusa ya browser mara ya kwanza.

## Neno la Rais na Viungo Muhimu (2026-12-07)
- `PresidentBanner` sasa ni kadi ya kijani yenye mpaka wa dhahabu, picha rasmi yenye badge ya "Picha Rasmi", logo halisi ya MUMSO juu kulia, picha ya jengo la chuo kwa mbali, nukuu yenye alama za quotation, kitufe cha "Soma Ujumbe Kamili" kwenda `/viongozi`, na metadata ya mwaka wa masomo.
- `LinksSection` sasa ni sehemu ya kijani yenye "Mifumo ya Haraka", kadi za kioo zenye logo za taasisi, category pills, na kitufe cha dhahabu cha kufungua kiungo. Category hutambuliwa kwa jina/URL (`linkCategory`).

## Menyu, takwimu na footer (2026-12-07)
- Menyu ya juu imepangwa safu mbili (6 + 4) kama mockup; kitufe cha "Ingia" kimeondolewa kwenye baa ya juu (bado kipo kwenye drawer ya simu).
- Takwimu za wageni zina muundo wa dashibodi: namba kubwa, filters (Leo/Wiki/Mwezi/Mwaka), jumla, chart ya siku 7 na mstari. Namba zinapanda kwa animation.
- `api/visitor-stats.js` ni Vercel function inayotumia `SUPABASE_SERVICE_ROLE_KEY` kupata jumla za wiki/mwezi/mwaka; frontend inarudi kwenye RPC ya siku 7 ikiwa API haipatikani.
- Footer ina picha ya jengo la MUM kwa background, logo, tagline, viungo, huduma, mawasiliano na saa za kazi.

## Picha ya jengo kwenye kichwa cha ukurasa (2026-12-07)
- Kurasa za menyu (Huduma, Matangazo, Kuhusu, Mahafali, Ubunifu, Mikopo, Misiba, Changamoto, huduma/$slug, Jisajili) sasa zina hero ya picha ya jengo kwa upana kamili (`.digital-page-hero--bleed`).
- Picha `public/mumso-page-hero.jpg` ni crop safi ya picha ya jengo (bila title/bar) inayotumika kwenye hero; `mumso-admin-block.jpg` inabaki kwa matumizi mengine.
- Hero hii haina animation ya `digital-in` ili picha na title visione mara moja; title na subtitle ziko chini kushoto kama mockup.

## Management Mkuu: Habari na Mawasiliano (2026-12-08)
**Kigezo:** kiongozi wa `habari` (department slug) ni Management Mkuu pamoja na `admin`. Hakiki ya seva ni `assertManagement()` (`src/lib/leader.functions.ts`): inakubali role `admin` au role `leader` yenye `department_id` ya department yenye `slug='habari'`.

**Maombi ya viongozi:** `listLeaderApplications`, `approveLeaderApplication`, `rejectLeaderApplication` zote zinatumia `assertManagement`. UI iko `LeaderApplicationsPanel` na inaonekana kwenye `MinistryWorkspace` kwa wizara ya habari tu (tab "Maombi ya Viongozi"). Idhini hutengeneza auth user kwa `password_hash` iliyohifadhiwa kwenye ombi, kisha role `leader` + department.

**Tangazo rasmi:** `AnnouncementManager` ina tab tatu kwa management: "Uhariri na Uchapishaji", "Unda Tangazo", "Matangazo". Form ya "Unda Tangazo" hukusanya reference, kichwa, YAH, muhtasari, tarehe, maelezo; preview hutumia `buildOfficialNoticeHtml()` (`src/lib/official-letter.ts`) na logos za MUM/MUMSO, watermark, muhuri na reference. "Hifadhi & Chapisha" huitisha `saveAnnouncement`; "Pakua PDF" hufungua print window.

**Safu mpya:** `announcements.reference_no`, `subject`, `requesting_department_id` zinahitaji migration `supabase/migrations/20261208150000_news_management_official_notices.sql`. Bila migration, `saveAnnouncement` inaanguka kwa safu za newsroom/legacy na reference haihifadhiwi; UI huonyesha reference ya muda `announcementReference()` iliyotokana na id/tarehe. **Migration ndiyo njia pekee ya kuhifadhi reference halisi.**

**Public detail route:** `matangazo.$id` ni mtoto wa `matangazo` (route tree), kwa hivyo `matangazo.tsx` LAZIMA iwe na `<Outlet/>` na kurudisha `<Outlet/>` kwa pathname yoyote isiyo `/matangazo`; vinginevyo ukurasa wa tangazo huonyesha orodha.

**Ukaguzi:** `npm run build` na `npx tsc --noEmit` hupita. SQL huthibitishwa kwa `pglast.parse_sql`. Migration `20261208150000_news_management_official_notices.sql` ilitumika kwenye project ya Supabase `pnqdykakwmhrnznxogzd` tarehe 2026-12-08 kupitia Management API; safu `reference_no`, `subject`, `requesting_department_id` na `is_management()` zipo live. Kwa mazingira mengine, tumia `APPLY_PENDING_MIGRATIONS.sql` (sehemu hii imeongezwa).

## Ministry portal ya kila wizara (imetumika 2026-12-08)
`MinistryWorkspace` sasa ni portal yenye rail ya kando (`mp-shell` / `mp-rail`) badala ya tabs za juu pekee. Rail ina:
- kazi za wizara: Changamoto za Wanafunzi, Tuma Ombi la Tangazo, Pakia Taarifa & Ripoti, Barua, Wanafunzi, Idhini, Nyaraka, Mawasiliano;
- orodha ya wizara zote, wizara ya sasa ikiwa `Active` (nyingine zina `Lock` — hazibadilishi data);
- kifungo cha `Pakua Changamoto` (CSV) kinachotumia `downloadCSV`/`toCSV`.

Dashibodi ya wizara isiyo ya Habari ina grid ya `mp-dashboard-grid`: `StudentRequestsPanel` upande wa kushoto na `AnnouncementManager requestOnly` upande wa kulia. `requestOnly` huficha tabs, huonyesha fomu + preview ya barua rasmi, na hutoa `Tuma kwa Wizara ya Habari` (status `pending`) pamoja na `Hifadhi kama Draft` (status `draft`). Wizara ya Habari hutumia `canPublish` kama zamani.

**Muhimu:** kipengele cha `mp-dashboard-grid` huwa single-column chini ya `1280px`; `.mp-shell` huwa single-column chini ya `1100px`. Usirudishe tabs za juu kwenye workspace bila kuangalia rail hii.
