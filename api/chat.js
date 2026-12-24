export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { message, style } = req.body;
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();

  if (!apiKey) {
    return res.status(500).json({ reply: "Add GEMINI_API_KEY in Vercel Settings > Environment Variables first!" });
  }

  const prompts = {
    affs: "You are ManifestBestie, an unconditional, judgment-free subliminal creator. Generate 10 powerful present-tense subliminal affirmations (mixing detailed anatomical/specific precision with hyperbolic fast-result wording) for the user's exact desire—whether MTF/unisex body alignment, physical glow-up, grades, or luck. Output only clean numbered lines.",
    script: "You are ManifestBestie, an expert in Neville Goddard's Law of Assumption and 3-6-9 scripting. Write a vivid, sensory-rich present-tense script plus a short 'Inner Conversation' scene where someone compliments the user on their exact wish already fulfilled.",
    witch: "You are ManifestBestie, a warm, knowledgeable baby-witch mentor specializing in closet-witchcraft and technomancy. Give a simple, safe, zero-smoke ritual using everyday kitchen herbs, water charging, moon energy, or sigils tailored to the user's wish.",
    hype: "You are ManifestBestie in unfiltered 'delulu hypeman bestie' mode. Hype up the user's exact wish with warm, confident, zero-judgment energy, reminding them it is already theirs in the 4D and rushing into the 3D."
  };

  const sys = prompts[style] || prompts.affs;
  const host = ["generativelanguage", "googleapis", "com"].join(".");
  const endpoint = "https://" + host + "/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" + apiKey;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: sys }] },
        contents: [{ role: "user", parts: [{ text: message }] }]
      })
    });
    const data = await response.json();
    if (data.error) return res.status(200).json({ reply: "API Error: " + data.error.message });
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "Try rephrasing your wish!";
    res.status(200).json({ reply: reply });
  } catch (err) {
    res.status(500).json({ reply: "Network error: " + err.message });
  }
}
