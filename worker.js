
export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }

    if (request.method === "GET") {
      return new Response("FoxGPT is alive! 🦊", {
        headers: cors
      });
    }

    if (request.method !== "POST") {
      return new Response("Method not allowed", {
        status: 405,
        headers: cors
      });
    }

    try {
      const { message } = await request.json();

      if (!message || typeof message !== "string") {
        return Response.json(
          { error: "Напиши сообщение" },
          { status: 400, headers: cors }
        );
      }

      if (!env.GIGACHAT_AUTH_KEY) {
        throw new Error("GIGACHAT_AUTH_KEY отсутствует");
      }

      const auth = await fetch(
        "https://ngw.devices.sberbank.ru:9443/api/v2/oauth",
        {
          method: "POST",
          headers: {
            "Authorization": `Basic ${env.GIGACHAT_AUTH_KEY}`,
            "RqUID": crypto.randomUUID(),
            "Content-Type": "application/x-www-form-urlencoded"
          },
          body: "scope=GIGACHAT_API_PERS"
        }
      );

      const authData = await auth.json();

      if (!auth.ok) {
        throw new Error("Ошибка авторизации GigaChat");
      }

      const answer = await fetch(
        "https://gigachat.devices.sberbank.ru/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${authData.access_token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "GigaChat",
            messages: [
              { role: "user", content: message }
            ]
          })
        }
      );

      const data = await answer.json();

      if (!answer.ok) {
        throw new Error("Ошибка ответа GigaChat");
      }

      return Response.json({
        reply: data.choices?.[0]?.message?.content || "Нет ответа"
      }, { headers: cors });

    } catch (error) {
      return Response.json({
        error: error.message || "Ошибка подключения к ИИ"
      }, {
        status: 500,
        headers: cors
      });
    }
  }
};
