# 🤖 Telegram Bot — Cloudflare Workers

Bot ya mfano kwa kujifunzia, imeandikwa kwa **JavaScript safi** (bila library yoyote).

---

## 📁 Faili

| Faili | Maelezo |
|---|---|
| `worker.js` | Code kuu ya bot — inafanya kazi kwenye Cloudflare Workers |
| `miniapp.html` | Mini App — inafunguka ndani ya Telegram |

---

## ⚙️ Jinsi ya Kuweka

### Hatua ya 1 — Pata Token ya Bot
1. Fungua Telegram, tafuta **@BotFather**
2. Tuma `/newbot` na fuata maagizo
3. Nakili token uliyopewa (inaonekana kama: `1234567890:ABCdef...`)

### Hatua ya 2 — Pakia Mini App
Pakia `miniapp.html` mahali ambapo inaweza kufikiwa na URL ya umma:
- **GitHub Pages** (bure): Weka kwenye repo, washa Pages
- **Cloudflare Pages** (bure): `npx wrangler pages deploy .`
- **Netlify / Vercel**: Drag & drop

### Hatua ya 3 — Weka Worker kwenye Cloudflare
1. Nenda: https://dash.cloudflare.com → Workers & Pages → Unda Mpya
2. Bandika maudhui ya `worker.js`
3. Nenda **Settings → Variables** na weka:
   - `BOT_TOKEN` = token yako kutoka BotFather
   - `MINI_APP_URL` = URL kamili ya miniapp.html yako

### Hatua ya 4 — Register Webhook
Baada ya Worker deploy, fungua browser uweke URL hii (badilisha sehemu mbili):

```
https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://<WORKER_URL>/webhook
```

Mfano:
```
https://api.telegram.org/bot1234567890:ABCdef.../setWebhook?url=https://my-bot.username.workers.dev/webhook
```

Ukiona `{"ok":true}` — imefanikiwa! 🎉

### Hatua ya 5 — Jaribu Bot
1. Fungua Telegram, tafuta bot yako kwa jina
2. Tuma `/start`
3. Bonyeza kitufe cha "🚀 Fungua Mini App"

---

## 🧠 Muundo wa Code (kwa kujifunzia)

```
Telegram → POST /webhook → Worker
                              │
                    handleUpdate(update)
                              │
              ┌───────────────┴───────────────┐
              │                               │
        update.message               update.callback_query
              │                               │
        (ujumbe wa text)            (kitufe kilichobonyezwa)
              │                               │
        amri: /start, /help, /echo    data: "greet", "info"
```

### Jinsi Mini App Inavyotuma Data kwa Bot

```
Mini App → tg.sendData(json) → Bot inapokea kwenye:
                                 update.message.web_app_data.data
```

> **Kumbuka:** `tg.sendData()` inafunga Mini App otomatiki. 
> Kwa kuendelea mazungumzo, tumia API ya kawaida badala yake.

---

## 🔍 Angalia Kama Bot Inafanya Kazi

```
GET https://<WORKER_URL>/ping
```

Itarudi JSON na taarifa za bot yako.

---

## 📚 Vitu vya Kujifunzia Zaidi

- [Telegram Bot API](https://core.telegram.org/bots/api)
- [Telegram Mini Apps](https://core.telegram.org/bots/webapps)
- [Cloudflare Workers Docs](https://developers.cloudflare.com/workers/)
