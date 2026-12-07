import crypto from "node:crypto";
import { env } from "../config/env.js";
import { TranslationModel } from "../models/notificationModel.js";
import { languageName } from "../utils/languages.js";

const UNAVAILABLE = { error: "Translation is unavailable right now." };

/** Translate peer content into the reader's language, cached per (text, language). */
export async function translateText(text, target) {
  const hash = crypto.createHash("sha256").update(text).digest("hex");
  const cached = await TranslationModel.get(hash, target);
  if (cached) return { text: cached };
  if (!env.openaiKey) return UNAVAILABLE;
  try {
    const res = await fetch(`${env.openaiBaseUrl}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${env.openaiKey}` },
      body: JSON.stringify({
        model: env.openaiModel,
        messages: [
          {
            role: "system",
            content:
              `You translate short peer-learning messages between home-healthcare workers into ${languageName(target)}. ` +
              "The source may be Hinglish or another romanised Indian language. Keep medical terms accurate. Reply with the translation only.",
          },
          { role: "user", content: text },
        ],
      }),
    });
    console.log(res);
    if (!res.ok) {
      console.error("[translate]", res.status, await res.text());
      return UNAVAILABLE;
    }
    const out = (await res.json()).choices?.[0]?.message?.content?.trim();
    if (!out) return UNAVAILABLE;
    await TranslationModel.put(hash, target, out);
    return { text: out };
  } catch (e) {
    console.error("[translate]", e);
    return UNAVAILABLE;
  }
}
