import { getResendClient } from "@/lib/resend";

const requestTypes: Record<string, string> = {
  certification: "Certification du compte",
  "trusted-certifier": "Candidature comme certificateur de confiance",
  both: "Certification et candidature comme certificateur de confiance",
};

const accountCategories: Record<string, string> = {
  individual: "Personne ou compte individuel",
  "public-figure": "Personnalité, artiste ou créateur",
  business: "Entreprise ou marque",
  nonprofit: "Association, fondation ou ONG",
  institution: "Institution ou administration",
  media: "Média ou organisme de presse",
  education: "Université, école ou organisme éducatif",
  other: "Autre",
};

type Data = Record<string, unknown>;

function text(data: Data, key: string, maxLength = 5000) {
  const value = data[key];
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "'": "&#39;",
    '"': "&quot;",
  })[character] ?? character).replace(/\n/g, "<br>");
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function row(label: string, value: string) {
  return `<tr><td style="padding:10px 14px;color:#746b7e;border-bottom:1px solid #eee9f2;vertical-align:top;width:34%">${escapeHtml(label)}</td><td style="padding:10px 14px;color:#251b31;border-bottom:1px solid #eee9f2;line-height:1.5">${escapeHtml(value || "Non renseigné")}</td></tr>`;
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 60_000) return Response.json({ error: "Demande trop volumineuse." }, { status: 413 });

  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) return Response.json({ error: "Origine refusée." }, { status: 403 });
    } catch {
      return Response.json({ error: "Origine refusée." }, { status: 403 });
    }
  }

  let data: Data;
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Invalid body");
    data = body as Data;
  } catch {
    return Response.json({ error: "Données invalides." }, { status: 400 });
  }

  if (text(data, "website", 200)) {
    return Response.json({ ok: true, requestId: "KS-RECU" });
  }

  const startedAt = Number(data.formStartedAt);
  if (Number.isFinite(startedAt) && Date.now() - startedAt < 2500) {
    return Response.json({ error: "Envoi trop rapide." }, { status: 400 });
  }

  const contactName = text(data, "contactName", 150);
  const email = text(data, "email", 254).toLowerCase();
  const handle = text(data, "handle", 200);
  const profileUrl = text(data, "profileUrl", 1000);
  const country = text(data, "country", 120);
  const requestType = text(data, "requestType", 50);
  const accountCategory = text(data, "accountCategory", 50);
  const otherCategory = text(data, "otherCategory", 150);
  const officialWebsite = text(data, "officialWebsite", 1000);
  const socialLinks = text(data, "socialLinks");
  const evidence = text(data, "evidence");
  const reason = text(data, "reason");
  const additionalInfo = text(data, "additionalInfo");
  const wantsCertifier = requestType === "trusted-certifier" || requestType === "both";

  const requiredValues = [contactName, email, handle, profileUrl, country, requestType, accountCategory, evidence, reason];
  if (requiredValues.some((value) => !value)) return Response.json({ error: "Des champs obligatoires sont manquants." }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: "Adresse e-mail invalide." }, { status: 400 });
  if (!isHttpUrl(profileUrl) || (officialWebsite && !isHttpUrl(officialWebsite))) return Response.json({ error: "Un lien est invalide." }, { status: 400 });
  if (!requestTypes[requestType] || !accountCategories[accountCategory]) return Response.json({ error: "Sélection invalide." }, { status: 400 });
  if (accountCategory === "other" && !otherCategory) return Response.json({ error: "La catégorie doit être précisée." }, { status: 400 });
  if (data.accuracyAccepted !== true || data.reviewAccepted !== true || data.decisionAccepted !== true) {
    return Response.json({ error: "Les confirmations sont obligatoires." }, { status: 400 });
  }

  const certifierFields = {
    community: text(data, "community"),
    estimatedAccounts: text(data, "estimatedAccounts", 300),
    criteria: text(data, "criteria"),
    membersKnowledge: text(data, "membersKnowledge"),
    safeguards: text(data, "safeguards"),
    experience: text(data, "experience"),
  };
  if (wantsCertifier && Object.values(certifierFields).some((value) => !value)) {
    return Response.json({ error: "La partie certificateur doit être complétée." }, { status: 400 });
  }

  const resend = getResendClient();
  if (!resend) {
    console.error("RESEND_API_KEY is not configured");
    return Response.json({ error: "Le service d’envoi n’est pas encore configuré." }, { status: 503 });
  }

  const requestId = `KS-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const categoryLabel = accountCategory === "other" ? otherCategory : accountCategories[accountCategory];
  const rows = [
    row("Référence", requestId), row("Contact", contactName), row("E-mail", email),
    row("Identifiant", handle), row("Profil Kelo Social", profileUrl), row("Pays", country),
    row("Type de demande", requestTypes[requestType]), row("Catégorie", categoryLabel),
    row("Site officiel", officialWebsite), row("Autres réseaux", socialLinks),
    row("Preuves d’authenticité", evidence), row("Motif de la demande", reason),
    row("Informations complémentaires", additionalInfo),
  ];
  if (wantsCertifier) {
    rows.push(
      row("Communauté concernée", certifierFields.community),
      row("Nombre de comptes", certifierFields.estimatedAccounts),
      row("Critères", certifierFields.criteria),
      row("Connaissance des membres", certifierFields.membersKnowledge),
      row("Prévention des abus", certifierFields.safeguards),
      row("Expérience", certifierFields.experience),
    );
  }

  const from = process.env.CERTIFICATION_FROM_EMAIL ?? "Kelo Social <noreply@kelosocial.eu>";
  const to = process.env.CERTIFICATION_TO_EMAIL ?? "contact@kelosocial.eu";
  const { error } = await resend.emails.send({
    from,
    to: [to],
    replyTo: email,
    subject: `[${requestId}] ${requestTypes[requestType]} — ${handle}`,
    text: `Nouvelle demande Kelo Social\n\nRéférence : ${requestId}\nContact : ${contactName} <${email}>\nCompte : ${handle}\nProfil : ${profileUrl}\nPays : ${country}\nDemande : ${requestTypes[requestType]}\nCatégorie : ${categoryLabel}\n\nPreuves :\n${evidence}\n\nMotif :\n${reason}\n\nInformations complémentaires :\n${additionalInfo}`,
    html: `<div style="background:#f7f3fa;padding:28px;font-family:Arial,sans-serif"><div style="max-width:720px;margin:auto;background:white;border-radius:20px;overflow:hidden;border:1px solid #e9e2ee"><div style="padding:24px 28px;background:linear-gradient(120deg,#4e207d,#9a5dc9);color:white"><div style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;opacity:.8">Kelo Social</div><h1 style="margin:8px 0 0;font-size:24px">Nouvelle demande de certification</h1></div><table style="border-collapse:collapse;width:100%;font-size:14px">${rows.join("")}</table><p style="margin:0;padding:20px 28px;color:#766d80;font-size:12px">Répondez directement à cet e-mail pour contacter le demandeur.</p></div></div>`,
  });

  if (error) {
    console.error("Resend error", error);
    return Response.json({ error: "L’envoi de la demande a échoué." }, { status: 502 });
  }

  return Response.json({ ok: true, requestId }, { headers: { "Cache-Control": "no-store" } });
}
