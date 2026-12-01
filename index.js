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

// Tuma ujumbe wenye vitufe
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

// Shughulikia update inayoingia
async function handleUpdate(update, env) {
  const token = env.BOT_TOKEN;
  const miniAppUrl = env.MINI_APP_URL;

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
        [
          {
            text: "🚀 Fungua Mini App",
            web_app: { url: miniAppUrl },
          },
        ],
      ]
    );
  }
}

// Cloudflare Workers entry point
export default {
  async fetch(request, env) {
    if (request.method === "POST") {
      const update = await request.json();
      await handleUpdate(update, env);
    }

    return new Response("OK", { status: 200 });
  },
};

