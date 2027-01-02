# Quỷ Môn Quan (Ghost Gate)

A 2D side-scrolling RPG in the style of Ghost Online / MapleStory, set in an Asian wuxia world full of ghosts and demons.
It plays like an MMO. On the Node server, real players on the same map see each other move and can chat (map chat, or world chat with a leading `!`), each player gets personal loot that only they can see (rolled and saved by the server the moment it is picked up), and players can trade (T). Monsters are shared: everyone on a map fights the same ones; in a party (G) EXP is split evenly and each member gets their own drops, otherwise EXP follows damage and the top damager gets the loot. Bots that pretend to be other players (they hunt, rest, chat, and reply when you talk) keep the maps lively. See [docs/MULTIPLAYER.md](docs/MULTIPLAYER.md).

- **3 classes**: Kiếm Khách (swordsman, melee), Đạo Sĩ (taoist, talismans and elements), Thích Khách (assassin, throwing darts)
- **4 active skills + 4 passive skills per class**, arranged in a skill tree, with a respec option
- **12 maps**, each with its own parallax background and weather (snow, fireflies, embers, blood-moon petals…):
  Làng Trúc Lâm (village) → Rừng Ma Trơi → Cánh Đồng Hoang (→ side branch Đầm Lầy Sương Mù) → Nghĩa Địa Cổ → Quỷ Môn Quan (boss)
  → Tuyết Sơn → Huyền Băng Động → Hỏa Diệm Sơn → Kỳ Lân Đài (boss) · hidden zone Huyền Môn Cổ Tự → Chính Điện (final boss)
- **15 monster types, 3 chapter bosses, 4 story bosses, 5 field bosses**. Monsters scale with their level, get smarter at higher levels, and can roll Elite variants with affixes such as damage reflect, life steal, self-destruct, teleport, slow, poison and shields
- **Elements Fire / Ice / Lightning / Poison**: monsters have weaknesses and resistances, gear gives resistances, element orbs can be socketed into weapons
- **Equipment enhancement +1 → +10** at the blacksmith, with failure chance and protection charms
- **Gem sockets**: 5 gem types × 3 grades, socket, unsocket and fuse gems
- **Crafting** at the embroiderer NPC: outfits and consumables from farmed materials
- **9 outfits (cosmetic slot)** with capes, crowns, fox ears and tails, animated silk ribbons and auras. Rare drops from bosses, some craftable
- **Server event "Xâm Lăng Dương Ác"** (vượt ải): Saturday and Sunday 15:00 the whole server runs 9 floors of traps, monsters and gates up to the Silver Guard. Live top 10 by damage; everyone who took part is rewarded, the top 10 get more
- **Flowing capes (own slot, worn with an outfit)**: simulated cloth that trails while running
- **Vạn Bảo Các (premium shop)**: capes, outfits and utilities for Nguyên Bảo, earned in game only (daily check-in, chieftains, field bosses, chapter finales); live try-on preview; online the server owns the balance
- **Main story "Huyền Môn Phong Ấn"**: a prologue + 3 chapters (32 quests), voiced-style dialogue with character portraits, an in-story choice that changes the ending, story-gated zones that require leveling up
- Tutorial quests, side quests, daily bounty quests, daily gifts, titles shown above the character
- **World quests** (Genshin style): four story chains found around the world, two cheerful and two dark, each ending with a choice that changes how the story ends; rewards include Nguyên Bảo, titles and a cape
- Context-aware NPC dialogue (story progress, time of day, class, pet, gear…) and NPCs that chat with each other
- A pet ghost (Tiểu Quỷ) that follows you and picks up loot in range, even on high platforms
- Double jump and variable jump height
- Chibi characters with big heads and big eyes. Every graphic is drawn in code; no art from any other game is used
- **Plain JavaScript on a canvas**, with a small Node server (`node:http`, `node:sqlite`, `node:crypto`). One runtime dependency, `ws` (WebSocket, multiplayer), so run `npm install` before starting the server; external libraries are allowed when they earn their place (see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md))


> Picking up the project (new developer or AI)? Start with [HANDOFF.md](HANDOFF.md) (content ids, conventions, traps, history, open items) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) (stack, why each technology was chosen, saving/queue design, decisions log, multiplayer plan). AI agents also read [CLAUDE.md](CLAUDE.md).

## Quick start on Windows

**Step 1. Install Node.js** (one time only)

Go to https://nodejs.org, download the **LTS** build (22 or 24) and install it like any other program.
Open a new **PowerShell** or **Terminal** window and run:

```powershell
node -v
```

Anything from `v22.13.0` upwards works.

**Step 2. Open a terminal in the project folder**

The easiest way is to open the project folder in **VS Code** and press `` Ctrl + ` `` to open the built-in terminal.
Or, in PowerShell:

```powershell
cd path\to\quy-mon-quan
```

**Step 3. Run the game**

```powershell
copy .env.example .env
npm install
npm run dev
```

`npm install` is needed once (and again after pulling changes to `package.json`): the server uses the `ws` package for multiplayer and will not start without it.

When you see `Quỷ Môn Quan đang chạy: http://localhost:3000`, open that address in your browser.
The first time, click "Tạo tài khoản" (create account), pick a name, create a character and play.
Press `Ctrl + C` in the terminal to stop the server.

The line `ExperimentalWarning: SQLite is an experimental feature` is a normal Node warning, not an error.

**Step 4. Edit the game**

- Edit files in `client/src/` or `shared/` → save → press **F5** in the browser.
- Edit files in `server/src/` → the server restarts by itself.

**Step 5. Production build**

```powershell
npm ci --omit=dev
npm run build
npm start
```

`npm ci --omit=dev` installs only the runtime dependencies (`ws`) exactly as pinned in `package-lock.json`.
`npm run build` creates `client/dist/index.html` (a single file containing the whole game).
`npm start` runs the server against the built file. This is also the command hosting platforms run.

## Requirements

- **Node.js 22.13 or newer** (for `node:sqlite`). Check with `node -v`.
- **Run `npm install` (or `npm ci`) before `npm run dev` or `npm start`.** The server needs the `ws` runtime dependency (WebSocket, multiplayer); without it it fails with `Cannot find package 'ws'`. `npm install` also installs `playwright-core` for the tests; run `npm run uat:browser` once after it.
- Opening `client/dist/index.html` straight from disk (single-player, no server) needs no install.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development mode: serves `client/src` and `shared/` directly, restarts the server when `server/src` changes |
| `npm run build` | Bundles the whole client into `client/dist/index.html` |
| `npm start` | Runs the server in production mode, serving the built file |
| `npm run check` | Scans the files that would be committed for leaked secrets |
| `npm run hooks` | Installs a git pre-commit hook that runs `npm run check` on every commit |
| `npm test` | Unit tests (`node --test`): data integrity, character model, config. A few seconds, no browser |
| `npm run uat` | Builds the client and runs every end-to-end acceptance scenario in `tests/e2e/` in headless Chromium (about 3–4 minutes) |
| `npm run uat:browser` | One-time: downloads the Chromium used by the scenarios (after `npm install`) |

## Build

`tools/build.mjs` is a tiny hand-written bundler. It follows the `import`s starting at `client/src/main.js`,
concatenates the modules in dependency order, and inlines the JS and CSS into a single HTML file.
Because everything ends up in one scope, two modules must not declare the same top-level name; the build fails if they do.

`client/dist/index.html` also works when opened directly from disk (no server).
In that case the game saves to the browser's localStorage.

## Where the game saves

`client/src/storage/storage.js` tries, in order:

| Situation | Storage | Login |
|---|---|---|
| A server is running (`npm start`) | SQLite through the REST API | Yes (username + password) |
| Running inside a Claude artifact link | The artifact's database (per Claude account) | No |
| HTML file opened directly | Browser localStorage | No |

## Deployment

The server is a plain Node process that listens on `PORT` and keeps its database in `DATA_DIR`.
**SQLite needs a disk that survives redeploys**, so pick a host with a volume / persistent disk.

### Option 1: VPS (DigitalOcean, Vultr, your own machine…)

```bash
git clone <your repo> quy-mon-quan && cd quy-mon-quan
npm ci --omit=dev
npm run build
cp .env.example .env
# edit .env: NODE_ENV=production, DATA_DIR=/var/lib/quymonquan, TOKEN_SECRET=<random string>, TRUST_PROXY=true if Nginx/Caddy sits in front
node server/src/index.js
```

To keep it running in the background and restart it on boot, use pm2:

```bash
npm i -g pm2
pm2 start server/src/index.js --name quymonquan
pm2 save && pm2 startup
```

For a domain name and HTTPS, put Nginx or Caddy in front and proxy to `localhost:3000`. Multiplayer uses a WebSocket at `/ws` on the same port: Caddy forwards it automatically; Nginx needs the upgrade headers:

```nginx
location /ws {
  proxy_pass http://localhost:3000;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_read_timeout 120s;
}
```

### Option 2: Docker

```bash
docker build -t quymonquan .
docker run -d -p 3000:3000 -v quymonquan-data:/data -e TOKEN_SECRET=<random-64-char-string> --name quymonquan quymonquan
```

The image runs in production mode, so `TOKEN_SECRET` is required. Do not pass your dev `.env` with `--env-file`, because it would override `DATA_DIR` and `NODE_ENV`.

### Option 2b: AWS EC2 (Terraform, free tier, automatic deploys)

`infra/terraform` creates one free tier EC2 instance (`t3.micro` in Singapore by default) in the default VPC, with an Elastic IP, a firewall that opens only 80, 443 and SSH from your IP, and a separate encrypted EBS disk for player data. The game runs in Docker behind nginx. Every push to `main` that passes CI is deployed automatically. Everything is created in your AWS account, so review the plan before you apply it.

You need [Terraform](https://developer.hashicorp.com/terraform/install) 1.9+, AWS credentials (`aws configure` or the `AWS_PROFILE` / `AWS_ACCESS_KEY_ID` variables), an SSH key, the [GitHub CLI](https://cli.github.com/) and `jq`.

**1. Create the infrastructure**

```bash
cd infra/terraform
cp terraform.tfvars.example terraform.tfvars   # set ssh_allowed_cidr to your IP
terraform init
terraform plan
terraform apply
```

If this account already has the GitHub Actions OIDC provider, set `create_github_oidc_provider = false`. For a fork or a renamed repository, set `github_oidc_subject_prefix` to the output of `gh api repos/OWNER/REPO/actions/oidc/customization/sub --jq .sub_claim_prefix` (this repository uses GitHub's immutable subject, which contains the owner and repository ids).

**2. Connect GitHub Actions**

```bash
terraform output -json github_variables | jq -r 'to_entries[] | "\(.key) \(.value)"' | while read -r name value; do
  gh variable set "$name" --body "$value"
done
```

These values are identifiers rather than secrets, and no AWS keys are stored in GitHub.

**3. Deploy**

Push to `main`. The `deploy` job in `.github/workflows/ci.yml` runs after `check` and `uat` pass, and stays skipped until step 2 is done. To deploy without GitHub Actions, run `infra/deploy.sh` (over SSH). `terraform output game_url` prints the address.

How a deploy works: the job gets short-lived AWS credentials through OIDC (only the `main` branch of this repository can), uploads `git archive HEAD` to a private S3 bucket and runs one fixed SSM document on the instance. That runs `infra/server-deploy.sh`, which builds the image on the server and restarts the game, dropping connected players for a few seconds. If the new version fails its health check, the last working version is started again and the job fails.

- **HTTPS:** without a domain the game runs on plain HTTP, so passwords and login tokens travel unencrypted. Use that only for testing. To enable HTTPS, point a domain's A record at `terraform output public_ip`, set `domain` in `terraform.tfvars`, run `terraform apply` and deploy. certbot gets the certificate and a daily systemd timer renews it.
- **nginx:** edit `infra/nginx/` (`proxy.inc`, `http.conf`, `https.conf`). The next deploy runs `nginx -t` on the new config before changing anything live. Keep `X-Forwarded-For $remote_addr` in `proxy.inc`: the server rate limits by the first address in that header, so `$proxy_add_x_forwarded_for` would let clients fake their IP.
- **Cost:** the plan fails unless AWS reports the instance type as free tier eligible for your account. Disks total 18 GB of the 30 GB allowance. CPU credits are set to `standard`, so a busy server slows down rather than adding charges. The free tier has limits (time, credits, traffic), so set up an AWS budget alert. Other instances, disks or an IP left idle in the same account count too.
- **Secrets:** first boot generates `TOKEN_SECRET` into `/srv/quymonquan/app.env` on the data disk, so it is not in Terraform state or user data. Other settings from the table below (such as `ALLOW_REGISTER`) go in the same file and apply on the next deploy.
- **Data:** `game.db`, `app.env`, the nginx config and the certificates live on the data disk at `/srv/quymonquan`. They survive replacing the instance. Database backups: see below.
- **Backups:** every night at 03:30 Vietnam time a systemd timer (`quymonquan-backup`, installed by `infra/server-deploy.sh`) takes a consistent snapshot of `game.db` while the game keeps running (`tools/backup.mjs`: `VACUUM INTO`, an integrity check, gzip). The newest 7 stay on the data disk (`/srv/quymonquan/game/backups`) and each one is copied to a private, versioned S3 bucket that expires files after 30 days (`terraform output backup_bucket`). The server may only add files there: it cannot read, overwrite or delete them. The first time, run `terraform apply` (creates the bucket and the permission) and deploy; check with `sudo systemctl start quymonquan-backup && journalctl -u quymonquan-backup -n 20`. A failed run shows up in `systemctl status quymonquan-backup`.
- **Restoring a backup** (do this from your own machine for the download, you need AWS credentials that can read the bucket):

  ```bash
  aws s3 ls s3://<backup bucket>/backups/
  aws s3 cp s3://<backup bucket>/backups/game-<time>.db.gz .
  node tools/backup.mjs --verify game-<time>.db.gz     # integrity: ok and the row counts
  scp game-<time>.db.gz ec2-user@<ip>:
  # on the server:
  sudo docker stop quymonquan
  sudo mv /srv/quymonquan/game/game.db /srv/quymonquan/game/game.db.broken
  sudo rm -f /srv/quymonquan/game/game.db-wal /srv/quymonquan/game/game.db-shm
  gunzip -c game-<time>.db.gz | sudo tee /srv/quymonquan/game/game.db > /dev/null
  sudo chown 1000:1000 /srv/quymonquan/game/game.db
  sudo docker start quymonquan
  ```

  Everything after the backup time is lost, so restore only when the database is damaged. Try a restore on a spare machine once, before you need it.
- **Replacing the instance:** after a replacement, run `ssh-keygen -R <public_ip>` (the host key changes), update `DEPLOY_INSTANCE_ID` by repeating step 2, and deploy again (containers live on the old root disk).
- **Your IP changed:** update `ssh_allowed_cidr` and run `terraform apply`.
- **Removing everything:** `terraform destroy` stops at the data disk on purpose. To really delete all player data, remove the `prevent_destroy` block from `aws_ebs_volume.data` in `main.tf` and run it again.

### Option 3: Railway (easiest for a first deploy)

**3a. Push the code to GitHub**

1. Create an account at https://github.com, click **New repository**, name it, keep it **Private**, click Create.
2. Install Git for Windows from https://git-scm.com.
3. In a terminal in the project folder:

```powershell
git init
npm run hooks
npm run check
git add .
git status
git commit -m "First version"
git branch -M main
git remote add origin https://github.com/<your-name>/<repo-name>.git
git push -u origin main
```

Git opens a GitHub login window on the first push. `git status` must not show `.env` or `data/`.

**3b. Deploy on Railway**

1. Go to https://railway.com and sign in with GitHub.
2. **New Project → Deploy from GitHub repo** → pick your repo. Railway detects the `Dockerfile` and builds it.
3. Open the new service → **Settings → Volumes → Add Volume**, mount path `/data`.
   This step is required. Without a volume, every redeploy wipes all accounts and characters.
4. **Variables** tab: add `NODE_ENV=production`, `TRUST_PROXY=true` and `TOKEN_SECRET` = a random string of at least 32 characters (see the command under Environment variables).
   `DATA_DIR=/data` and `PORT` already come from the Dockerfile; Railway assigns the port.
5. **Settings → Networking → Generate Domain** gives you a link like `your-app.up.railway.app`.

After that, every change is just:

```powershell
git add .
git commit -m "describe the change"
git push
```

Railway rebuilds and redeploys automatically; the data in the volume is kept.

### Option 3b: Render / Fly.io

Same idea as Railway: create a service from the GitHub repo and let the platform pick up the `Dockerfile`.
Without Docker: build command `npm ci --omit=dev && npm run build`, start command `npm start`.
Attach a **Persistent Disk** at `/data` and set `DATA_DIR=/data`, `NODE_ENV=production`, `TRUST_PROXY=true` and `TOKEN_SECRET`.
Note: Render's free tier has no persistent disk, so data is lost on every redeploy.

### Option 4: Static hosting only (no backend)

Upload just `client/dist/index.html` to GitHub Pages, Netlify or Vercel.
The game still works; progress is stored in each player's browser.

## Environment variables (.env)

Copy the template and edit it:

```bash
cp .env.example .env        # Windows: copy .env.example .env
```

The server loads `.env` on startup with Node's built-in `process.loadEnvFile` (no dotenv package). Variables set by the platform (Railway, Docker…) always win over `.env`.

| Variable | Default | Meaning |
|---|---|---|
| `NODE_ENV` | `development` | With `production`, a `TOKEN_SECRET` of 32+ characters is mandatory; the server refuses to start without it |
| `PORT` / `HOST` | `3000` / `0.0.0.0` | Port and address to listen on |
| `DATA_DIR` | `./data` | Folder holding `game.db` |
| `TOKEN_SECRET` | auto-generated in dev | Key used to sign login tokens. Generate one: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `TOKEN_DAYS` | `30` | Login token lifetime in days |
| `ALLOW_REGISTER` | `true` | `false` blocks new account sign-ups (handy when only you play) |
| `MAX_CHARS_PER_USER` | `6` | Characters per account |
| `LOGIN_LIMIT_PER_MIN` | `10` | Max login / register attempts per minute per IP |
| `API_LIMIT_PER_MIN` | `240` | Max API requests per minute per IP |
| `TRUST_PROXY` | `false` | Turn on behind a proxy (Railway, Render, Nginx) so rate limits use the real player IP |
| `CORS_ORIGIN` | empty | Only set when the game page and the API live on different origins |
| `EVENT_ALWAYS_OPEN` | `false` | Local play and tests: keep the server event open all the time (a run starts when the first player joins) instead of Saturday and Sunday 15:00 |
| `EVENT_RUN_SEC` | `0` | Local play and tests: end each event run after this many seconds (`0` = at the end of its window) |

## Security and publishing to GitHub

**Never committed** (already in `.gitignore`): `.env`, the `data/` folder (player database and `secret.key`), any `*.db`, `*.key`, `*.pem`. Only `.env.example` is committed.

**Before the first push:**

```bash
git init
npm run hooks      # install the pre-commit hook: every commit is scanned for secrets
npm run check      # scan right now
git add .
git status         # double-check: no .env, no data/
git commit -m "Quỷ Môn Quan"
```

`npm run check` (`tools/check-secrets.mjs`) blocks `.env` files, databases, key files, and content that looks like GitHub / AWS / Google / OpenAI tokens, private keys, or `SECRET=` / `PASSWORD=` assignments with a value. GitHub Actions (`.github/workflows/ci.yml`) runs the same scan, builds the client and boots the server on every push, runs the unit tests, then the end-to-end acceptance scenarios (`npm run uat`) in headless Chromium; screenshots are uploaded as the `uat-screenshots` artifact.

**If a secret was pushed by mistake:** deleting it in a new commit is not enough, because git history still has it. Rotate `TOKEN_SECRET` immediately (players just have to log in again), then clean the history.

**What the server already does:**

- Passwords hashed with salted scrypt and compared in constant time. Login tokens signed with HMAC-SHA256 and expiring.
- Rate limits on login / register and on total API requests per IP.
- Security headers: Content-Security-Policy (no scripts from other origins), `nosniff`, framing restricted, HSTS in production.
- JSON-only request bodies, 256 KB limit per request, header and request timeouts against slow-connection attacks.
- Static files: `../` path traversal and all dotfiles (`.env`, `.git`…) are blocked.
- Save validation: rejects level > 50, negative or absurd gold, stat or skill points above what the level allows, and malformed items. An account can only modify its own characters.
- The Docker image runs as a non-root user.

**Limits to keep in mind:**

- Client code (`client/`) is always visible in the browser, even if the repo is private. Never put secrets in client code.
- Game logic runs in the browser and the result is sent to the server, so the server rejects impossible values but cannot fully prevent cheating. Online, drops, pickups and trades are decided by the server, and uploaded saves cannot add monster-only items or change item stats (see docs/MULTIPLAYER.md).
- The `__game()` debug helpers are only exposed on `localhost`, when opening the file locally, or with `?debug` in the URL.
- To keep the source private, set the GitHub repo to **Private**. If you make it public, add a LICENSE file stating how others may use the code.

## Project structure

```
shared/                 code and data used by BOTH the browser and the Node server (plain JS, no DOM, no Node-only imports)
  config.js             GAME: every balance / tuning number in one place
  util.js               small helpers (clamp, rand, pick, fmtNum, escapeHtml...)
  data/                 GAME DATA: classes, skills, items, monsters, maps, NPCs, quests, bots
    premium.js          Vạn Bảo Các offers and tabs
    dungeons.js         server events: Xâm Lăng Dương Ác (schedule rules, phases, rewards, ranking tiers)
    world.js            world quest chains (choices, flags)
    story.js            main story: speakers, chapters, order; the quests are in story/ (prologue, chapter1-3, scenes, tutorial)
    chatter.js          everyday NPC lines and NPC-to-NPC conversations
    affixes.js          monster affixes, intelligence tiers, elites, story and field bosses
    recipes.js          crafting recipes
    legacy.js           old (pre-English) id map, migrates saves made before the rename
  rules/                game rules that run offline in the browser and online on the server
    character.js        the character model (new / normalize / stats / EXP), re-exports the parts in character/
    character/          entries (rolling, stats, names), gems, crafting, passives, inventory + enhancing, quests
    mobsim.js           monster AI, spawns, bosses
    physics.js          gravity and platforms
    combat.js           damage formulas
    loot.js             drop tables and what a client save may add
    premium.js          Nguyên Bảo rules: check-in, kill and quest rewards, offline purchases
client/
  index.html            dev page (loads src/main.js as an ES module)
  src/
    main.js             startup, game loop, wires the UI to the game world
    engine/             keyboard / touch input
    touch.css           phone and tablet layout (only under html.touch-ui)
    gfx/
      draw.js           drawing toolkit: hi-res canvases, outlines, shading, gradients
      humanoid.js       chibi characters: drawBody, drawHumanoid, sprite sheet (humanoid/ has frames, parts, outfit;
                        pixelart.js + art/ = characters made from stored pixel art: all player classes;
                        pixeltails.js = their nine fox tails, swaying)
      cape.js           flowing capes: cloth simulation + drawing, behind the character
      capepixels.js     the same capes drawn as pixel art, for the pixel art characters
      wisp.js           will-o'-wisps circling some outfits
      skillfx.js        skill effects as pixel art: sword arcs, magic circle, golden bell, lightning, dash shadows, poison fog
      skillshots.js     flying skills as pixel art: sword wave, fire dragon, thunder orb
      monsters.js       monster sprite sheets and the MAKERS table (monsters/ has one file per region)
      icons.js          item icons and the plain projectiles
      backgrounds.js    map graphics builder and portals (backgrounds/ has theme, scenery, ground)
    game/
      traps.js          event traps on a shared clock: spikes, flames, teeth, lasers, gas, wheels, rocks, fireballs, slabs, mud
      entities.js       player, monster sprites (their state lives in rules/mobsim.js), drops, projectiles
      world.js          GameWorld core: map loading, update loop, player movement
      world/            the rest of GameWorld: combat, drops, net (online glue), fx (particles, weather), render,
                        event (server event floors: trap clock, exits) and eventgfx (drawing traps and gates)
      bots.js           fake-player bot AI and chat
      chatter.js        picks context-aware NPC lines without repeating
    ui/                 login screens, skill glyphs, and the in-game UI:
      hud.js            GameUI core: HUD bars, toasts, chat, minimap, window switching
      hud/              the windows: panels (inventory, character, skills, quests), npc (dialogue, shop, quests), forge, trade, actions,
                        event (server event: keeper button, live damage ranking, results)
      premium.js        Vạn Bảo Các window: balance, check-in, offers, try-on preview
    storage/            the 3 storage backends (API / Claude / browser)
    net/realtime.js     WebSocket client: position sync, other players, chat, loot, trades, reconnect
    style.css
server/src/
  index.js              HTTP server, API routing, security headers, rate limits, static files
  dungeon.js            server event: schedule, one run for everyone, floors, exits, damage ranking, rewards
  realtime.js           WebSocket server at /ws: presence, movement, chat, loot, trades, premium requests
  premium.js            Vạn Bảo Các: purchases, check-in, quest and kill Nguyên Bảo (server owns the balance)
  mobs.js               shared monsters: one simulation per room (a map, or an event floor of a run), hits, rewards
  party.js              parties
  loot.js               personal loot: drops, pickup commit queue
  trade.js              player-to-player trades
  config.js             reads environment variables and .env
  db.js                 SQLite schema, migrations, character read / write
  db/                   the rest of the database: schema, helpers, items (custody, trades, ledger), premium (ingots), events (server event windows, EXP counters, queued rewards)
  auth.js               password hashing (scrypt), login tokens (HMAC)
tools/
  build.mjs             bundles the client into one HTML file
  check-secrets.mjs     secret scanner used by `npm run check` and the pre-commit hook
  backup.mjs            database backup (snapshot, integrity check, gzip, rotation) and --verify
.env.example            configuration template
infra/
  terraform/            AWS EC2 free tier server and deploy permissions (see Deployment)
  nginx/                nginx site config
  server-deploy.sh      runs on the server: build, restart, roll back on failure, nginx, certificate
  ci-deploy.sh          runs in GitHub Actions: uploads the release and starts the deploy
  deploy.sh             manual deploy over SSH
  backup.sh             runs on the server: nightly database backup to the data disk and S3
Dockerfile              production image
```

## Database

4 tables (see `server/src/db.js`):

- `users`: accounts and password hashes
- `characters`: stats, level, gold, position, skills (JSON), pet, title, `flags` (JSON: story choices)
- `items`: one row per item; a non-NULL `equip_slot` means equipped; `enhance` is the enhancement level, `el` the socketed element, `gems` (JSON) the socketed gems
- `quests`: progress per quest; `day` is the completion date (for daily quests)

When a new column is added (for example `pet`), `migrate()` in `db.js` runs `ALTER TABLE` on old databases at startup, so existing data is never lost.

To inspect the data, open `data/game.db` with [DB Browser for SQLite](https://sqlitebrowser.org/).

## API

| Method | Path | Description |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/auth/register` | `{username, password}` → `{token}` |
| POST | `/api/auth/login` | `{username, password}` → `{token}` |
| GET | `/api/characters` | List characters (token required) |
| POST | `/api/characters` | Create a character `{character}` |
| PUT | `/api/characters/:id` | Save progress `{character}` → `{ok, itemRev, stale, items?}` (see docs/MULTIPLAYER.md §3) |
| GET | `/api/characters/:id/changes?since=rev` | Item and gold changes the server made after `rev` (pickups, trades) |
| DELETE | `/api/characters/:id` | Delete a character |
| GET | `/api/leaderboard` | Top 10 by level |

Send the token in the `Authorization: Bearer <token>` header. Request bodies must be `Content-Type: application/json`.

## Extending the game

**Where to change things:**

| What | File |
|---|---|
| Balance and feel: speeds, jump, sprint, regen, EXP curve, points per level, monster scaling, elite and chieftain rates, drop rarity, enhancement rates, autosave and retry timing | `shared/config.js` (`GAME`) |
| Content: classes, skills, items, monsters, maps, NPCs, quests, dialogue, recipes, named bosses | `shared/data/*.js` |
| Server deployment: port, secrets, registration, rate limits, CORS | `.env` (see `.env.example`), read by `server/src/config.js` |

The server imports `shared/config.js` too, so values both sides must agree on (class ids, equipment slots, level cap, points per level, max enhancement) come from one place.

**Conventions.** Code, ids and comments are in English. Only player-facing text (dialogue, item and map names, UI labels, error messages shown on screen) is Vietnamese. Ids are lowercase snake_case: classes `swordsman` / `taoist` / `assassin`, elements `fire` / `ice` / `thunder` / `poison`, maps such as `village` or `ghost_gate`. If you rename an id that can be stored in a save, add the old name to `shared/data/legacy.js` so existing characters keep loading.

Almost all content lives in `shared/data/`, so most changes are data edits:

- **New monster**: add it to `shared/data/monsters.js`, draw it in `gfx/monsters.js` (register the draw function in `MAKERS`), then place it in a map's `spawns`.
- **New map**: add it to `maps.js` (platforms, portals, spawns, NPCs) and pick an existing `theme` (`village`, `forest`, `field`, `graveyard`, `hell`, `swamp`, `snow`, `icecave`, `volcano`, `temple`) or add a theme in `gfx/backgrounds.js`. Remember to add portals in both directions. Weather per theme lives in `updateWeather` (`game/world.js`).
- **New boss**: set `behavior: 'boss'`, `proj` (projectile), `summon` (summoned minion) and `lines` (dialogue) in `shared/data/monsters.js`.
- **New named / field boss**: add an entry to `NAMED` in `shared/data/affixes.js` based on an existing monster, with multipliers, affixes, drops and either a `quest` (story boss) or an `every` respawn timer (field boss).
- **New item**: add it to `items.js`, then to a monster's drop table, an NPC shop in `npcs.js`, or a recipe in `recipes.js`.
- **New quest**: add it to `QUESTS` in `npcs.js` (side quests), to `story.js` (story, tutorials) or to `world.js` (world quest chains: `chain`, `choice`, `needFlag`), then add its id to the NPC's `quests` list.
- **New NPC line**: add it to `shared/data/chatter.js`. Conditional lines are written as `['line', { a: 'st7' }]` (only said after quest st7 is done).
- **Balancing**: stat formulas in `calcStats`, EXP curve in `expToNext` (`shared/rules/character.js`), damage in `hitDamage` (`shared/rules/combat.js`, used by the browser and the server).

While testing, open DevTools (F12) and type:

```js
__game().giveExp(5000)          // add EXP
__game().ch.gold += 10000       // add gold
__game().loadMap('ghost_gate', 200) // teleport to the first boss
```

## Controls

| Key | Action |
|---|---|
| ← → | Move (double-tap and hold = sprint) |
| Space / X | Jump (hold = higher, press again in the air = double jump) |
| ↓ + Space / Ctrl + ↓ | Drop down through a platform |
| ↓ (standing still) | Sit and rest, regenerates 3× faster |
| Z / J (hold) | Basic attack |
| A S D | Skills |
| 1 / 2 | HP potion / MP potion |
| ↑ / E | Use portal, talk to NPC |
| I C K L | Inventory, Character, Skills, Quests |
| Enter | Chat with players on this map (bots reply); start with `!` for world chat |
| P | Summon / dismiss the pet |
| T | Trade with the player standing next to you (online) |
| B | Vạn Bảo Các: premium shop, daily check-in |
| G | Invite the player standing next to you to your party (online) |
| Esc | Close window / system menu |

**Phones and tablets** get their own layout (`client/src/touch.css`, `ui/hud/touch.js`), at once on a touch device and after the first touch on a laptop with a touch screen:

| Touch | Action |
|---|---|
| ◀ ▶ ▲ ▼ pad | Move, portal, sit; slide the thumb to change direction, tap twice and hold to sprint, ▼ + Nhảy drops down |
| Đánh, Nhảy, Nói | Attack (hold), jump (again in the air = double jump), talk |
| Round buttons | Three skills around the attack button, HP and MP potions |
| ☰ | All windows, trade, party invite, pet, full screen (not on iPhones) |
| 💬 | Chat |

Held sideways the game fills the screen; held upright it sits at the top with the controls below.

## Game systems

**Elements** (`shared/data/elements.js`)

- Monsters have a `res` table: positive values resist, negative values are weaknesses. For example the scarecrow's `res: { fire: -0.5 }` takes 50% extra fire damage.
- An attack takes its element from the skill (Lôi Phù = lightning, Hỏa Long Phù = fire, Độc Vụ = poison). Skills without an element use the weapon's element.
- Weapons get an element from a socketed orb (fire / ice / lightning / poison orb, used from the inventory) or have one built in (tier 5 weapons are ice, tier 6 are fire).
- Players get resistances from gear (`res_fire`, `res_ice`…), capped at 75%. See the Character window (C).

**Enhancement** (`shared/data/items.js` → `ENHANCE_*`, `shared/rules/character.js` → `enhanceEntry`)

- Each level adds 10% of the item's base stats.
- Success rate drops with level: +1 is 100%, +10 is 22%. From +5 upwards a failure drops the item one level unless a protection charm is used.
- Cost: `1 + level/3` enhancement stones plus gold that scales with item level.

**Daily quests**: quests with `daily: true` store the completion date and can be taken again the next day (local time).

**Titles**: a quest reward `title`, shown above the character's head.

**Passive skills** (`shared/data/classes.js` → `PASSIVES`)

- Each class has 4 passives in a tree, unlocking at levels 5 / 10 / 16 / 22. Each node requires the previous one at a certain level. Max level 5.
- Passives share skill points with active skills (+1 point per level), so you have to choose a build.
- Swordsman: HP/defense → attack/crit damage → life steal → bonus when low on HP. Taoist: MP → elemental damage → lower MP cost → all resistances. Assassin: dodge/move speed → crit chance → crit damage → heal on kill.
- Respec from the Skills window costs `level × 150` gold.

**Monster scaling** (`shared/data/affixes.js`, `game/entities.js` → `Monster`)

- Every monster rolls its own level, 0–3 above its species level. Per level: HP +12%, attack +7%, defense +5%, EXP +15%.
- Intelligence tiers by level: 1–5 only chase after being hit · 6–12 aggro on sight, ranged monsters keep their distance · 13–20 dodge projectiles, call nearby allies, wind up and charge · 21+ lead their shots, attack faster, retreat to heal when low.
- **Elites** (★, gold name, glow): 3–7% depending on zone level. HP ×4, attack ×1.4, 1–2 random affixes, better drops.
- **Affixes**: Reflect (bounces 18% of your damage back), Life Steal, Regeneration, Enrage, Self-Destruct (red warning circle, then explodes), Teleport, Frost (slows you), Poison, Shield. Some species always have one: ice golems reflect, poison frogs poison, lava beasts explode, ice bats slow…

**Chieftains** (`CHIEF` in `shared/data/affixes.js`): now and then (1.5% per spawn, max one per map) a regular monster spawns as a bigger "Đầu Lĩnh" with ×7 HP, harder hits and better drops.

**Server event Xâm Lăng Dương Ác** (`shared/data/dungeons.js`, floors in `shared/data/maps.js`, traps in `client/src/game/traps.js`, server in `server/src/dungeon.js`)

Every **Saturday and Sunday at 15:00 (Vietnam time) for 30 minutes** the gate of the demon city opens for the whole server. World chat warns 5 and 1 minutes before. Talk to Thủ Ải in the village (level 12+) and choose *Tham chiến*: everyone who joins runs the same floors together. Each floor's exit opens when its goal is met, then press ↑ at the gate. A run has 9 floors:

| Phase | Floors (picked at random each run) | Goal |
|---|---|---|
| 1 | Bậc Đá Rơi (always first: climb while rocks fall) + two of Bạch Thương Trận (white spearmen), Hắc Trần Môn (break the iron door, dust drifts around), Hỏa Cầu Mê Lộ (rolling fireballs) | reach / clear / break |
| Gate | Thiết Giáp Môn: the Armored Gate, ledge lasers (a glint first), gas, spears rising from the floor | boss |
| 2 | three of Ấu Quỷ Sào (teeth snap shut, every 4th gate is safe, slowing gas), Noãn Sào (eggs and half-silver men), Lam Hỏa Tâm (climb to the flame core and break it), Quỷ Trụ (three pillars that keep calling dust), Hỏa Luân Trận (fire wheels that take 90% HP) | reach / clear / break |
| End | Thạch Cự Nhân (stone giants), then Ngân Vệ Tướng, the Silver Guard | clear, boss |

Traps warn before they strike and run on a clock shared by everyone on the floor, so you can wait for the right moment. Their damage is a share of max HP (`GAME.dungeon`). Dying inside costs no EXP: you get up where you fell.

The server ranks every player's damage to the event's monsters; a panel shows the live **top 10** and your place. When the Silver Guard falls (win) or time runs out (loss) **everyone who took part** gets a reward: Đá Cường Hóa ×2, Bình Máu Lớn ×5 and a quarter of a level of EXP; a win adds a gem, Sương Đêm and another quarter level. The top 10 get more: 1st Hắc Long Bào + a top-grade gem + Bùa Bảo Hộ ×3; 2nd–3rd a top-grade gem, Sương Đêm ×2, Bùa Bảo Hộ ×2; 4th–10th two gems and a Bùa Bảo Hộ. Offline the keeper offers a practice run of the same floors, without rewards.

**Named bosses** (`NAMED` in `data/affixes.js`)
**Named bosses** (`NAMED` in `shared/data/affixes.js`)

- Story bosses: Bù Nhìn Đầu Đàn, Lão Đăng Quỷ, Băng Dực Vương, Huyết Thi Tướng. They only appear while the matching quest is active.
- Field bosses: Cửu Vĩ Hồ Vương (Rừng Ma Trơi), Cương Thi Vương (Nghĩa Địa Cổ), Tuyết Sơn Ma Vương (Tuyết Sơn), Nham Ma Hỏa Thú (Hỏa Diệm Sơn), Bạch Diện Quỷ Chủ (Cổ Tự). They respawn every 4–10 minutes while you are on that map, with an announcement in chat.

**Outfits** (5th equipment slot, `slot: 'outfit'` in `shared/data/items.js`)

| Outfit | Level | Source |
|---|---|---|
| Ma Trơi Tinh Nghịch | 1 | Wisps (extremely rare), Cửu Vĩ Hồ Vương, elites |
| Cửu Vĩ Hồ Y (nine flowing fox tails fanned out behind the back) | 10 | Cửu Vĩ Hồ Vương 7%, crafting |
| Hắc Long Bào | 14 | Hắc Quỷ Vương 3%, Cương Thi Vương 6% |
| Nghê Thường Tiên Y (white fairy) | 15 | Crafting · 1.5–2% from Tuyết Sơn Ma Vương, Băng Dực Vương, Bạch Diện Quỷ Chủ |
| Đào Hoa Tiên Y (pink fairy) | 15 | Crafting · 1.5–2% from Cửu Vĩ Hồ Vương, Cương Thi Vương |
| Thanh Liên Tiên Y | 18 | Băng Dực Vương 8%, Bạch Diện Quỷ Chủ 4%, elites 0.4% |
| Bạch Hồ Cừu (nine white fox tails) | 20 | Tuyết Sơn Ma Vương 7% |
| Phượng Vũ Y | 24 | Hỏa Kỳ Lân 4%, Nham Ma Hỏa Thú 6% |
| Huyết Nguyệt Chiến Giáp | 28 | Huyền Cơ 4%, Huyết Thi Tướng 6%, Bạch Diện Quỷ Chủ 7% |

Outfits change the character's look (animated silk ribbons orbiting the body, capes, crowns, fox ears and tails, masks, auras) and add a few stats. Rare drops show a light pillar on the ground and a chat announcement.

**Capes** (6th equipment slot, `slot: 'cape'`, worn together with an outfit)

| Cape | Level | Source |
|---|---|---|
| Áo Choàng Lữ Khách | 1 | Crafting (fox tails, ghost straw) |
| Nguyệt Ảnh Phi Phong | 12 | Crafting (ice silk, wisp flames, ice crystals) |
| Anh Đào Phi Phong · Băng Tinh Phi Phong · Phượng Hoàng Phi Phong · U Minh Quỷ Bào · Kim Long Phi Phong | 1 | Vạn Bảo Các (120–240 Nguyên Bảo) |

A cape is a small cloth simulation (`gfx/cape.js`, tuned in `GAME.cape`): it hangs behind the back, trails and ripples while running, and some shed particles. A cape replaces an outfit's own cape; outfits with a built-in cape (Hắc Long Bào, Phượng Vũ Y, Huyết Nguyệt Chiến Giáp) now have it flowing too. Other players and some bots show theirs.

**Story pacing**

- Portals to new zones are **sealed** until the matching story step is done (`lock` in `maps.js`), e.g. the swamp needs the fog-clearing incense and the snow mountain needs the first chapter boss.
- Level requirements are spread out and story EXP rewards are only 12–65% of a level (`main()` in `story.js`), so you have to grind between steps. The quest tracker suggests a map to level up on.

**Crafting** (`shared/data/recipes.js`, NPC Tú Nương in the village)

| Item | Materials |
|---|---|
| Đào Hoa Tiên Y | 40 Cánh Đào Ma, 20 Đuôi Hồ Ly, 20 Lửa Ma Trơi, 1 Tiên Lộ, 15,000 gold |
| Nghê Thường Tiên Y | 40 Tơ Băng Tằm, 20 Lông Tuyết Hồ, 15 Băng Tinh, 2 Tiên Lộ, 30,000 gold |
| Cửu Vĩ Hồ Y | 60 Đuôi Hồ Ly, 15 Cánh Đào Ma, 1 Tiên Lộ, 10,000 gold |
| Large HP ×5 / Large MP ×5 / Enhancement Stone / Protection Charm / random grade-1 gem | common monster materials |

Materials: **Cánh Đào Ma** (ghost peach petal: fox spirits 6%, scarecrows 5%, wisps 3%), **Tơ Băng Tằm** (ice silk: ice bats 8%, snow foxes 5%, yetis 4%), **Tiên Lộ** (fairy dew: guaranteed from field and chapter bosses, 50% from story bosses, 8% from elites). A new recipe is one more line in `RECIPES`.

**Gem sockets** (`shared/data/items.js` → `GEM_*`, `shared/rules/character.js` → `socketGem`, `fuseGems`)

- 5 gem types: Hồng (attack), Hoàng (crit), Lục (HP), Tử (defense), Lam (MP); each in 3 grades: Sơ / Trung / Thượng.
- Sockets: 1, +1 for Quý (epic) rarity or better, +1 from enhancement +7 (max 3).
- Weapons accept Hồng / Hoàng / Lam, hats and armor accept Lục / Tử / Lam, accessories accept all (`GEM_SLOTS`).
- Fusing: 3 identical gems → 1 gem of the next grade. Sơ → Trung always succeeds, Trung → Thượng 75% (a failure destroys one gem).
- Unsocketing costs a small fee and returns the gem intact. In drop tables, `GEM1` / `GEM2` / `GEM3` mean a random gem of that grade.

**Story** (`shared/data/story.js`)

The main line is a prologue plus 3 chapters (32 quests, level 1 → 32):

- **Prologue · Người Đến Từ Màn Sương**: you wake up with no memory in the village, holding half of a broken soul-summoning bell.
- **Chapter 1 · Mệnh Thuần Âm**: the girl Tiểu Lan is kidnapped; follow the trail to the Ghost Gate and defeat the Black Ghost King.
- **Chapter 2 · Huyết Ma Châu**: two estranged disciples of the Huyền Môn sect, a fire qilin corrupted by a blood pearl.
- **Chapter 3 · Mặt Nạ Trắng**: the truth about the village taoist, the hidden temple, and the choice of whether to ring the bell.

How quests are written:

- Each quest has an `intro` (on accept) and an `outro` (on turn-in). Each line is `[speaker, text, condition?]`; the speaker is an NPC id, `'me'`, `'sys'` (narration) or a monster id. The condition `'bell=ring'` shows the line only if the player chose to ring the bell.
- `type`: `talk` (go meet `target`), `kill`, `collect`, `act` (tutorial action; `target` is an event name: `djump`, `potion`, `buy`, `stat`, `skillup`, `enhance`, `socket`, `fuse`, `orb`, `daily`, `craft`).
- `turnIn`: the NPC that receives the quest; `drop`: a quest item dropped by monsters while active; `give`: items handed out on accept; `hint`: a tip shown in the quest log.
- `SCENES`: cutscenes played when entering a map while a quest is active, optionally with choices (stored in `ch.flags`).
- In `maps.js`, NPCs can have `after` (appear after a quest is done), `until` (disappear once a quest is accepted) and `hideWhile` (absent while a quest is active); portals can have `req` (hidden until a quest is done) and `lock` (visible but sealed).
- When inserting a quest into the main line, add its id to `MAIN_ORDER` in the right place; characters already past that point automatically get it marked as done.

**Tutorial quests**: the village chief (double jump, stat points, pet), the healer (potions, shopping), the taoist (skills, elements), the blacksmith (enhancement, gem sockets, gem fusing), the bounty officer (daily bounties) and the embroiderer (crafting). Marked with a blue **!** above the NPC.

**NPC dialogue** (`shared/data/chatter.js`): each NPC has `lines` (spoken when you stand nearby), `greet` (opening line when you talk to them) and `hi` (said as you walk up). Lines change with story progress, time of day, level, class, pet, title and weapon. `BANTER` holds NPC-to-NPC conversations.

## How the graphics are drawn

The game uses no image files. At startup every character and monster is drawn with Canvas 2D (Bézier curves,
gradients, dark outlines) at 3× resolution into an in-memory sprite sheet; during play the game just copies
frames from the sheet to the screen. Drawing large and scaling down keeps everything smooth instead of pixelated.

To change a class's robe colors, hair style or eye color, edit `look` in `shared/data/classes.js`
(`robe`, `trim`, `hair`, `hairStyle` 0–5, `eye`, `skin`). NPC looks are in `shared/data/npcs.js`.

The three player classes are the exception: their frames are pixel art stored as packed text in `gfx/humanoid/art/` (still no image
files) and put together by `gfx/humanoid/pixelart.js`, which recolours robe, trim, weapon metal, boots and gloves from the
look and adds hats, hoods, crowns and outfit parts. A class uses it with `art: '<key>'` in its `look`.

If you later want hand-drawn PNG art instead of code-drawn sprites, create sheets with the same shape
`{ img, fw, fh, s, frames }` in `gfx/` and the rest of the game keeps working unchanged.
