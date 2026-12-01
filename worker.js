/**
 * ============================================================
 *  TELEGRAM BOT — Cloudflare Workers (Bila Library)
 *  Lugha: JavaScript (Vanilla)
 *  Mwandishi: Kwa kujifunza
 * ============================================================
 *
 *  HATUA ZA KUWEKA:
 *  1. Nenda kwenye: https://dash.cloudflare.com → Workers & Pages
 *  2. Unda Worker mpya, bandika code hii
 *  3. Weka Environment Variables:
 *       BOT_TOKEN  = token yako kutoka @BotFather
 *       MINI_APP_URL = URL ya mini app yako (inaweza kuwa Worker mwingine au GitHub Pages)
 *  4. Baada ya deploy, register webhook:
 *       https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://<worker-url>/webhook
 * ============================================================
 */

// ─── Kuwasiliana na Telegram API ───────────────────────────────────────────

/**
 * Tuma ombi kwa Telegram API
 * @param {string} token - Bot token
 * @param {string} method - Jina la method (sendMessage, answerCallbackQuery, n.k.)
 * @param {object} body   - Data ya kutuma
 */
async function callTelegram(token, method, body) {
  const url = `https://api.telegram.org/bot${token}/${method}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = await response.json();

  if (!data.ok) {
    console.error(`Telegram API error [${method}]:`, data);
  }

  return data;
}

// ─── Kutuma ujumbe wa maandishi ──────────────────────────────────────────────

async function sendMessage(token, chatId, text, extra = {}) {
  return callTelegram(token, "sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    ...extra,
  });
}

// ─── Kutuma ujumbe wenye vitufe (Inline Keyboard) ───────────────────────────

async function sendWithButtons(token, chatId, text, buttons) {
  return sendMessage(token, chatId, text, {
    reply_markup: {
      inline_keyboard: buttons,
    },
  });
}

// ─── Kujibu Callback Query (mtumiaji alibonyeza kitufe) ─────────────────────

async function answerCallback(token, callbackQueryId, text = "") {
  return callTelegram(token, "answerCallbackQuery", {
    callback_query_id: callbackQueryId,
    text,
    show_alert: false,
  });
}

// ─── Kupata taarifa za bot ───────────────────────────────────────────────────

async function getMe(token) {
  return callTelegram(token, "getMe", {});
}

// ─── Kushughulikia ujumbe unaoingia ─────────────────────────────────────────

/**
 * Hii ndiyo sehemu kuu — inashughulikia kila aina ya update
 * kutoka Telegram: ujumbe, callback queries, n.k.
 */
async function handleUpdate(update, token, miniAppUrl) {
  // ── Ujumbe wa kawaida ─────────────────────────────
  if (update.message) {
    const msg = update.message;
    const chatId = msg.chat.id;
    const text = msg.text || "";
    const user = msg.from;
    const firstName = user?.first_name || "Rafiki";

    console.log(`Ujumbe kutoka ${firstName} (${chatId}): ${text}`);

    // Amri: /start
    if (text.startsWith("/start")) {
      await sendWithButtons(token, chatId,
        `👋 <b>Karibu, ${firstName}!</b>\n\n` +
        `Mimi ni bot ya mfano kwa kujifunzia.\n\n` +
        `Chagua chaguo hapa chini:`,
        [
          // Mstari wa 1 — vitufe vya maandishi
          [
            { text: "👋 Salimia", callback_data: "greet" },
            { text: "ℹ️ Taarifa", callback_data: "info" },
          ],
          // Mstari wa 2 — kitufe cha kufungua Mini App
          [
            {
              text: "🚀 Fungua Mini App",
              web_app: { url: miniAppUrl },
            },
          ],
        ]
      );
      return;
    }

    // Amri: /help
    if (text.startsWith("/help")) {
      await sendMessage(token, chatId,
        `📖 <b>Msaada:</b>\n\n` +
        `/start — Anza upya\n` +
        `/help  — Ona msaada huu\n` +
        `/echo [ujumbe] — Rudia ujumbe\n\n` +
        `Au bonyeza vitufe kwenye menyu.`
      );
      return;
    }

    // Amri: /echo
    if (text.startsWith("/echo ")) {
      const rudia = text.slice(6).trim();
      if (rudia) {
        await sendMessage(token, chatId, `🔁 ${rudia}`);
      } else {
        await sendMessage(token, chatId, "⚠️ Andika kitu baada ya /echo");
      }
      return;
    }

    // Ujumbe wa kawaida (si amri)
    await sendMessage(token, chatId,
      `Umesema: "<i>${text}</i>"\n\n` +
      `Jaribu /help kuona amri zinazopatikana.`
    );
  }

  // ── Callback Query (mtumiaji alibonyeza kitufe) ───
  if (update.callback_query) {
    const cb = update.callback_query;
    const chatId = cb.message.chat.id;
    const data = cb.data;
    const firstName = cb.from?.first_name || "Rafiki";

    // Jibu Telegram kwanza (inaondoa "mzunguko" kwenye kitufe)
    await answerCallback(token, cb.id);

    if (data === "greet") {
      await sendMessage(token, chatId,
        `😄 Habari, <b>${firstName}</b>! Umekuwa ukifanya nini leo?`
      );
      return;
    }

    if (data === "info") {
      await sendMessage(token, chatId,
        `ℹ️ <b>Taarifa za Bot:</b>\n\n` +
        `• Imeandikwa kwa: JavaScript (Vanilla)\n` +
        `• Inafanya kazi kwenye: Cloudflare Workers\n` +
        `• Haitumii library yoyote\n` +
        `• Mini App: Inafungua ukurasa wa web ndani ya Telegram`
      );
      return;
    }

    // Callback isiyojulikana
    await sendMessage(token, chatId, `❓ Kitufe kisichojulikana: ${data}`);
  }
}

// ─── Kujibu Webhook ─────────────────────────────────────────────────────────

async function handleWebhook(request, env) {
  // Telegram inatuma POST peke yake
  if (request.method !== "POST") {
    return new Response("Njia mbaya. Telegram inatuma POST tu.", { status: 405 });
  }

  let update;
  try {
    update = await request.json();
  } catch {
    return new Response("JSON batili", { status: 400 });
  }

  const token = env.BOT_TOKEN;
  const miniAppUrl = env.MINI_APP_URL;

  if (!token) {
    console.error("BOT_TOKEN haijawekwa kwenye environment variables!");
    return new Response("Hitilafu ya seva", { status: 500 });
  }

  if (!miniAppUrl) {
    console.error("MINI_APP_URL haijawekwa kwenye environment variables!");
    return new Response("Hitilafu ya seva", { status: 500 });
  }

  try {
    await handleUpdate(update, token, miniAppUrl);
  } catch (err) {
    console.error("Hitilafu ya kushughulikia update:", err);
  }

  // Lazima urudishe 200 haraka — Telegram itajaribu tena ikipata hitilafu
  return new Response("OK", { status: 200 });
}

// ─── Njia ya kujua bot inafanya kazi (/ping) ────────────────────────────────

async function handlePing(env) {
  const token = env.BOT_TOKEN;
  if (!token) {
    return new Response(JSON.stringify({ error: "BOT_TOKEN haijawekwa" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const me = await getMe(token);
  return new Response(JSON.stringify({ status: "inafanya kazi", bot: me.result }), {
    headers: { "Content-Type": "application/json" },
  });
}

// ─── Kuingia kuu (fetch handler) ────────────────────────────────────────────

export default {
  /**
   * Cloudflare Workers inaita fetch() kwa kila ombi linaloingia
   */
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // POST /webhook → Telegram inatuma updates hapa
    if (path === "/webhook") {
      return handleWebhook(request, env);
    }

    // GET /ping → Angalia kama bot inafanya kazi
    if (path === "/ping") {
      return handlePing(env);
    }

    // Ukurasa wa msingi
    return new Response(
      "🤖 Bot inafanya kazi!\n\n" +
      "Njia:\n" +
      "  POST /webhook — Telegram webhook\n" +
      "  GET  /ping    — Angalia hali ya bot",
      { status: 200, headers: { "Content-Type": "text/plain; charset=utf-8" } }
    );
  },
};
