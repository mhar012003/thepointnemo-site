// Trigger Global Guestbook preview build
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname !== "/api/guestbook") {
      return env.ASSETS.fetch(request);
    }

    const json = (data, status = 200) =>
      Response.json(data, {
        status,
        headers: {
          "Cache-Control": "no-store"
        }
      });

    try {
      if (request.method === "GET") {
        const { results } = await env.DB.prepare(
          "SELECT * FROM guestbook ORDER BY id DESC LIMIT 100"
        ).all();

        return json(results);
      }

      if (request.method === "POST") {
        const data = await request.json();

        const city = String(data.city || "").trim().slice(0, 100);
        const region = String(data.region || "").trim().slice(0, 100);
        const country = String(data.country || "").trim().slice(0, 100);
        const type = String(data.greeting_type || "birthday").slice(0, 30);

        const miles = data.distance_miles == null
          ? null
          : Number(data.distance_miles);

        if (!city || (miles !== null &&
          (!Number.isFinite(miles) || miles < 0 || miles > 12500))) {
          return json({ error: "Invalid location" }, 400);
        }

        await env.DB.prepare(
          `INSERT INTO guestbook
          (city, region, country, distance_miles, greeting_type)
          VALUES (?, ?, ?, ?, ?)`
        ).bind(
          city, region, country, miles, type
        ).run();

        return json({ success: true }, 201);
      }

      return json({ error: "Method not allowed" }, 405);

    } catch (error) {
      console.error(error);
      return json({ error: "Guestbook unavailable" }, 500);
    }
  }
};
