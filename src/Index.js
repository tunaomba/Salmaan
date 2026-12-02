// Tuma ombi kwa Telegram API
async function callTelegram(token, method, body) {
  const url = `https://api.telegram.org/bot${token}/${method}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  return response.json();
}

// Tuma ujumbe
async function sendMessage(token, chatId, text, buttons = null) {
  const body = {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
  };

  if (buttons) {
    body.reply_markup = { inline_keyboard: buttons };
  }

  return callTelegram(token, "sendMessage", body);
}

// Weka webhook
async function setWebhook(token, workerUrl) {
  const webhookUrl = `${workerUrl}/webhook`;
  return callTelegram(token, "setWebhook", { url: webhookUrl });
}

// Shughulikia update inayoingia
async function handleUpdate(update, env) {
  const token = env.BOT_TOKEN;

  if (!update.message) return;

  const chatId = update.message.chat.id;
  const text = update.message.text || "";
  const firstName = update.message.from?.first_name || "Rafiki";

  if (text.startsWith("/start")) {
    await sendMessage(
      token,
      chatId,
      `👋 <b>Karibu, ${firstName}!</b>\n\nChagua chaguo hapa chini:`,
      [
        [
          { text: "👋 Salimia", callback_data: "greet" },
          { text: "ℹ️ Taarifa", callback_data: "info" },
        ],
      ]
    );
  }
}

// Cloudflare Workers entry point
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // GET /setup?key=TOKEN — Weka webhook kiotomatiki
    if (path === "/setup") {
      const token = url.searchParams.get("key");

      if (!token) {
        return new Response("❌ Weka token: /setup?key=TOKEN_YAKO", {
          status: 400,
        });
      }

      const workerUrl = `${url.protocol}//${url.host}`;
      const result = await setWebhook(token, workerUrl);

      if (result.ok) {
        return new Response(
          `✅ Imefanikiwa!\n\nWebhook imewekwa:\n${workerUrl}/webhook\n\nSasa weka BOT_TOKEN kwenye Environment Variables za Cloudflare.`,
          { status: 200 }
        );
      } else {
        return new Response(
          `❌ Imeshindwa!\n\n${JSON.stringify(result, null, 2)}`,
          { status: 400 }
        );
      }
    }

    // POST /webhook — Telegram inatuma updates hapa
    if (path === "/webhook" && request.method === "POST") {
      const update = await request.json();
      await handleUpdate(update, env);
      return new Response("OK", { status: 200 });
    }

    return new Response("🤖 Bot inafanya kazi!", { status: 200 });
  },
};
