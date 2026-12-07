// Racha : envoi des notifications WhatsApp et SMS (file `notifications_sortantes`).
// Appelée toutes les minutes par un cron Supabase (pg_cron + pg_net) avec l'en-tête x-cron-secret.
// Les clés sont des SECRETS Supabase (supabase secrets set ...), jamais dans le navigateur ni dans le dépôt.
//
// Secrets attendus :
//   CRON_SECRET            secret partagé avec le cron
//   WHATSAPP_TOKEN         jeton de l'API officielle WhatsApp Cloud (Meta)
//   WHATSAPP_PHONE_ID      identifiant du numéro WhatsApp Business
//   SMS_API_URL, SMS_API_KEY   fournisseur SMS (REST, voir sendSms)
//   NOTIF_TEST_PHONE       (facultatif) si présent, TOUS les messages vont à ce numéro : pour les essais
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const TEST = Deno.env.get("NOTIF_TEST_PHONE");

const TEXTES: Record<string, string> = {
  nouvelle_commande: "Racha : vous avez une nouvelle commande. Ouvrez app.racha.tn pour l'accepter.",
  colis_pret: "Racha : un colis est prêt à être récupéré.",
  mission: "Racha : une nouvelle mission de livraison vous attend sur app.racha.tn.",
  colis_recupere: "Racha : votre colis a été récupéré par le livreur.",
  colis_livre: "Racha : un colis vient d'être livré et encaissé.",
  colis_refuse: "Racha : un colis a été refusé à la livraison. Détails sur app.racha.tn.",
};

const normaliser = (tel: string) => (tel.startsWith("+") ? tel : "+216" + tel.replace(/\D/g, "").slice(-8));

async function sendWhatsapp(to: string, texte: string) {
  // Messages initiés par l'entreprise : Meta impose un MODÈLE approuvé (template). Créez un modèle
  // « racha_alerte » avec une variable {{1}} dans le gestionnaire WhatsApp, puis il part tel quel.
  const r = await fetch(`https://graph.facebook.com/v20.0/${Deno.env.get("WHATSAPP_PHONE_ID")}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${Deno.env.get("WHATSAPP_TOKEN")}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp", to: to.replace("+", ""), type: "template",
      template: { name: "racha_alerte", language: { code: "fr" }, components: [{ type: "body", parameters: [{ type: "text", text: texte }] }] },
    }),
  });
  if (!r.ok) throw new Error("WhatsApp " + r.status + " " + (await r.text()).slice(0, 200));
}

async function sendSms(to: string, texte: string) {
  // Adaptez le corps à votre fournisseur (opérateur tunisien, Twilio, Vonage...).
  const r = await fetch(Deno.env.get("SMS_API_URL")!, {
    method: "POST",
    headers: { Authorization: `Bearer ${Deno.env.get("SMS_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ to, text: texte, sender: "Racha" }),
  });
  if (!r.ok) throw new Error("SMS " + r.status + " " + (await r.text()).slice(0, 200));
}

Deno.serve(async (req) => {
  if (req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) return new Response("interdit", { status: 403 });
  const { data: file } = await db.from("notifications_sortantes")
    .select("id, profil_id, canal, modele, essais")
    .eq("statut", "a_envoyer").in("canal", ["whatsapp", "sms"]).lt("essais", 3)
    .order("cree_le").limit(50);
  let envoyes = 0, echecs = 0;
  for (const n of file ?? []) {
    try {
      const { data: p } = await db.from("profils").select("telephone").eq("id", n.profil_id).single();
      const to = TEST ?? normaliser(p!.telephone);
      const texte = TEXTES[n.modele] ?? "Racha : vous avez une nouvelle alerte sur app.racha.tn.";
      if (n.canal === "whatsapp") await sendWhatsapp(to, texte); else await sendSms(to, texte);
      await db.from("notifications_sortantes").update({ statut: "envoye", envoye_le: new Date().toISOString(), essais: n.essais + 1 }).eq("id", n.id);
      envoyes++;
    } catch (e) {
      const essais = n.essais + 1;
      await db.from("notifications_sortantes").update({ essais, statut: essais >= 3 ? "echec" : "a_envoyer", erreur: String(e).slice(0, 300) }).eq("id", n.id);
      echecs++;
    }
  }
  return Response.json({ envoyes, echecs });
});
