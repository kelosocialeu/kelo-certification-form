"use client";

import { FormEvent, useState } from "react";

type StepId = "account" | "proofs" | "certifier" | "declarations";

type FormState = {
  contactName: string;
  email: string;
  handle: string;
  profileUrl: string;
  country: string;
  requestType: string;
  accountCategory: string;
  otherCategory: string;
  officialWebsite: string;
  socialLinks: string;
  evidence: string;
  reason: string;
  additionalInfo: string;
  community: string;
  estimatedAccounts: string;
  criteria: string;
  membersKnowledge: string;
  safeguards: string;
  experience: string;
  accuracyAccepted: boolean;
  reviewAccepted: boolean;
  decisionAccepted: boolean;
  website: string;
};

const initialState: FormState = {
  contactName: "",
  email: "",
  handle: "",
  profileUrl: "",
  country: "",
  requestType: "",
  accountCategory: "",
  otherCategory: "",
  officialWebsite: "",
  socialLinks: "",
  evidence: "",
  reason: "",
  additionalInfo: "",
  community: "",
  estimatedAccounts: "",
  criteria: "",
  membersKnowledge: "",
  safeguards: "",
  experience: "",
  accuracyAccepted: false,
  reviewAccepted: false,
  decisionAccepted: false,
  website: "",
};

const stepLabels: Record<StepId, string> = {
  account: "Compte",
  proofs: "Authenticité",
  certifier: "Certificateur",
  declarations: "Confirmation",
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export default function CertificationForm() {
  const [data, setData] = useState<FormState>(initialState);
  const [currentStep, setCurrentStep] = useState<StepId>("account");
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [requestId, setRequestId] = useState("");
  const [formStartedAt] = useState(() => Date.now());

  const wantsCertifier = data.requestType === "trusted-certifier" || data.requestType === "both";
  const steps: StepId[] = wantsCertifier
    ? ["account", "proofs", "certifier", "declarations"]
    : ["account", "proofs", "declarations"];
  const stepIndex = Math.max(0, steps.indexOf(currentStep));

  function updateField<K extends keyof FormState>(field: K, value: FormState[K]) {
    setData((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
    if (status === "error") setStatus("idle");
  }

  function validateStep(step: StepId) {
    const nextErrors: Partial<Record<keyof FormState, string>> = {};
    const required = (field: keyof FormState, message = "Ce champ est obligatoire.") => {
      const value = data[field];
      if (typeof value === "string" && !value.trim()) nextErrors[field] = message;
      if (typeof value === "boolean" && !value) nextErrors[field] = message;
    };

    if (step === "account") {
      required("contactName");
      required("email");
      required("handle");
      required("profileUrl");
      required("country");
      required("requestType", "Sélectionnez un type de demande.");
      required("accountCategory", "Sélectionnez une catégorie.");
      if (data.accountCategory === "other") required("otherCategory");
      if (data.email && !emailPattern.test(data.email)) nextErrors.email = "Adresse e-mail invalide.";
      if (data.profileUrl && !isHttpUrl(data.profileUrl)) nextErrors.profileUrl = "Indiquez une adresse complète commençant par https://.";
    }

    if (step === "proofs") {
      required("evidence");
      required("reason");
      if (data.officialWebsite && !isHttpUrl(data.officialWebsite)) {
        nextErrors.officialWebsite = "Indiquez une adresse complète commençant par https://.";
      }
    }

    if (step === "certifier") {
      required("community");
      required("estimatedAccounts");
      required("criteria");
      required("membersKnowledge");
      required("safeguards");
      required("experience");
    }

    if (step === "declarations") {
      required("accuracyAccepted", "Cette confirmation est obligatoire.");
      required("reviewAccepted", "Cette confirmation est obligatoire.");
      required("decisionAccepted", "Cette confirmation est obligatoire.");
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function goNext() {
    if (!validateStep(currentStep)) return;
    const next = steps[stepIndex + 1];
    if (next) {
      setCurrentStep(next);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function goBack() {
    const previous = steps[stepIndex - 1];
    if (previous) {
      setCurrentStep(previous);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validateStep("declarations")) return;

    setStatus("sending");
    try {
      const response = await fetch("/api/certifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, formStartedAt }),
      });
      const result = await response.json() as { ok?: boolean; requestId?: string; error?: string };
      if (!response.ok || !result.ok) throw new Error(result.error ?? "Envoi impossible");

      setRequestId(result.requestId ?? "");
      setStatus("success");
      setData(initialState);
    } catch {
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <main className="success-page">
        <section className="success-card" aria-labelledby="success-title">
          <div className="success-icon" aria-hidden="true">✓</div>
          <p className="eyebrow">Demande transmise</p>
          <h1 id="success-title">Merci, votre demande est bien arrivée.</h1>
          <p>
            L’équipe Kelo Social va examiner les informations et les sources publiques fournies.
            Vous serez contacté si un complément est nécessaire.
          </p>
          {requestId && <p className="request-id">Référence : <strong>{requestId}</strong></p>}
          <button className="button button-primary" type="button" onClick={() => {
            setStatus("idle");
            setCurrentStep("account");
            setRequestId("");
          }}>
            Effectuer une autre demande
          </button>
        </section>
      </main>
    );
  }

  return (
    <div className="site-shell">
      <div className="glow glow-one" aria-hidden="true" />
      <div className="glow glow-two" aria-hidden="true" />

      <header className="site-header">
        <a className="brand" href="https://kelosocial.eu" aria-label="Retour vers Kelo Social">
          <span className="brand-mark" aria-hidden="true">K</span>
          <span>Kelo Social</span>
        </a>
        <span className="header-badge">Certification</span>
      </header>

      <main className="content-grid">
        <aside className="intro-panel">
          <p className="eyebrow">Authenticité & confiance</p>
          <h1>Demandez la certification de votre compte.</h1>
          <p className="intro-copy">
            Aidez la communauté à reconnaître les personnes et organisations authentiques sur Kelo Social.
            Chaque demande est examinée manuellement à partir de sources publiques.
          </p>

          <div className="trust-list" aria-label="Principes de la certification">
            <div className="trust-item"><span>01</span><p><strong>Vérification humaine</strong> par l’équipe Kelo Social.</p></div>
            <div className="trust-item"><span>02</span><p><strong>Sources publiques</strong> pour confirmer l’authenticité.</p></div>
            <div className="trust-item"><span>03</span><p><strong>Aucune pièce d’identité</strong> demandée dans ce formulaire.</p></div>
          </div>

          <div className="privacy-note">
            <span aria-hidden="true">◈</span>
            <p>La vérification d’identité humaine reste séparée et s’effectue uniquement via Kelo ID.</p>
          </div>
        </aside>

        <section className="form-card" aria-labelledby="form-title">
          <div className="form-card-header">
            <div>
              <p className="step-count">Étape {stepIndex + 1} sur {steps.length}</p>
              <h2 id="form-title">{stepLabels[currentStep]}</h2>
            </div>
            <span className="progress-value">{Math.round(((stepIndex + 1) / steps.length) * 100)} %</span>
          </div>

          <div className="progress-track" aria-hidden="true">
            <span style={{ width: `${((stepIndex + 1) / steps.length) * 100}%` }} />
          </div>

          <nav className="step-nav" aria-label="Progression du formulaire">
            {steps.map((step, index) => (
              <span className={index <= stepIndex ? "step-pill active" : "step-pill"} key={step}>
                <i>{index < stepIndex ? "✓" : index + 1}</i>{stepLabels[step]}
              </span>
            ))}
          </nav>

          <form onSubmit={submitForm} noValidate>
            <div className="honeypot" aria-hidden="true">
              <label htmlFor="website">Ne pas remplir ce champ</label>
              <input id="website" name="website" tabIndex={-1} autoComplete="off" value={data.website} onChange={(event) => updateField("website", event.target.value)} />
            </div>

            {currentStep === "account" && (
              <div className="form-section">
                <div className="section-intro">
                  <h3>Parlons du compte concerné</h3>
                  <p>Les champs marqués d’un astérisque sont obligatoires.</p>
                </div>
                <div className="field-grid two-columns">
                  <Field label="Nom de la personne de contact" required error={errors.contactName}>
                    <input value={data.contactName} onChange={(event) => updateField("contactName", event.target.value)} placeholder="Votre nom" autoComplete="name" aria-invalid={Boolean(errors.contactName)} />
                  </Field>
                  <Field label="Adresse e-mail" required error={errors.email}>
                    <input type="email" value={data.email} onChange={(event) => updateField("email", event.target.value)} placeholder="contact@exemple.eu" autoComplete="email" aria-invalid={Boolean(errors.email)} />
                  </Field>
                  <Field label="Identifiant Kelo Social" required error={errors.handle} hint="Ex. organisation.kelosocial.eu">
                    <input value={data.handle} onChange={(event) => updateField("handle", event.target.value)} placeholder="votre-identifiant.kelosocial.eu" aria-invalid={Boolean(errors.handle)} />
                  </Field>
                  <Field label="Lien du profil Kelo Social" required error={errors.profileUrl}>
                    <input type="url" value={data.profileUrl} onChange={(event) => updateField("profileUrl", event.target.value)} placeholder="https://…" aria-invalid={Boolean(errors.profileUrl)} />
                  </Field>
                  <Field label="Pays principal" required error={errors.country}>
                    <input value={data.country} onChange={(event) => updateField("country", event.target.value)} placeholder="Belgique" autoComplete="country-name" aria-invalid={Boolean(errors.country)} />
                  </Field>
                  <Field label="Type de demande" required error={errors.requestType}>
                    <select value={data.requestType} onChange={(event) => updateField("requestType", event.target.value)} aria-invalid={Boolean(errors.requestType)}>
                      <option value="">Sélectionner</option>
                      <option value="certification">Certification du compte</option>
                      <option value="trusted-certifier">Devenir certificateur de confiance</option>
                      <option value="both">Les deux demandes</option>
                    </select>
                  </Field>
                  <Field label="Catégorie du compte" required error={errors.accountCategory}>
                    <select value={data.accountCategory} onChange={(event) => updateField("accountCategory", event.target.value)} aria-invalid={Boolean(errors.accountCategory)}>
                      <option value="">Sélectionner</option>
                      <option value="individual">Personne ou compte individuel</option>
                      <option value="public-figure">Personnalité, artiste ou créateur</option>
                      <option value="business">Entreprise ou marque</option>
                      <option value="nonprofit">Association, fondation ou ONG</option>
                      <option value="institution">Institution ou administration</option>
                      <option value="media">Média ou organisme de presse</option>
                      <option value="education">Université, école ou organisme éducatif</option>
                      <option value="other">Autre</option>
                    </select>
                  </Field>
                  {data.accountCategory === "other" && (
                    <Field label="Précisez la catégorie" required error={errors.otherCategory}>
                      <input value={data.otherCategory} onChange={(event) => updateField("otherCategory", event.target.value)} placeholder="Votre catégorie" aria-invalid={Boolean(errors.otherCategory)} />
                    </Field>
                  )}
                </div>
              </div>
            )}

            {currentStep === "proofs" && (
              <div className="form-section">
                <div className="section-intro">
                  <h3>Confirmez l’authenticité</h3>
                  <p>Partagez uniquement des informations et liens accessibles publiquement.</p>
                </div>
                <div className="field-grid">
                  <Field label="Site internet officiel" error={errors.officialWebsite} hint="Facultatif">
                    <input type="url" value={data.officialWebsite} onChange={(event) => updateField("officialWebsite", event.target.value)} placeholder="https://votre-site.eu" aria-invalid={Boolean(errors.officialWebsite)} />
                  </Field>
                  <Field label="Comptes officiels sur d’autres réseaux" hint="Facultatif — un lien par ligne">
                    <textarea rows={3} value={data.socialLinks} onChange={(event) => updateField("socialLinks", event.target.value)} placeholder="Bluesky, LinkedIn, Mastodon, Facebook…" />
                  </Field>
                  <Field label="Preuves publiques d’authenticité" required error={errors.evidence} hint="Page de contact, mentions légales, annuaire officiel, article de presse…">
                    <textarea rows={5} value={data.evidence} onChange={(event) => updateField("evidence", event.target.value)} placeholder="Ajoutez un lien par ligne et expliquez brièvement ce qu’il confirme." aria-invalid={Boolean(errors.evidence)} />
                  </Field>
                  <Field label="Pourquoi ce compte devrait-il être certifié ?" required error={errors.reason}>
                    <textarea rows={4} value={data.reason} onChange={(event) => updateField("reason", event.target.value)} placeholder="Présentez le compte et l’intérêt de sa certification." aria-invalid={Boolean(errors.reason)} />
                  </Field>
                  <Field label="Informations complémentaires" hint="Facultatif — ne transmettez aucune donnée sensible">
                    <textarea rows={3} value={data.additionalInfo} onChange={(event) => updateField("additionalInfo", event.target.value)} placeholder="Tout élément utile à l’examen de la demande." />
                  </Field>
                </div>
              </div>
            )}

            {currentStep === "certifier" && (
              <div className="form-section">
                <div className="section-intro">
                  <h3>Votre rôle de certificateur de confiance</h3>
                  <p>Expliquez précisément qui vous souhaitez certifier et comment vous vérifierez les comptes.</p>
                </div>
                <div className="field-grid">
                  <Field label="Communauté ou catégorie concernée" required error={errors.community} hint="Ex. entreprises belges, médias francophones…">
                    <textarea rows={3} value={data.community} onChange={(event) => updateField("community", event.target.value)} aria-invalid={Boolean(errors.community)} />
                  </Field>
                  <Field label="Nombre approximatif de comptes concernés" required error={errors.estimatedAccounts}>
                    <input value={data.estimatedAccounts} onChange={(event) => updateField("estimatedAccounts", event.target.value)} placeholder="Ex. 50 à 100 comptes" aria-invalid={Boolean(errors.estimatedAccounts)} />
                  </Field>
                  <Field label="Critères utilisés pour certifier un compte" required error={errors.criteria}>
                    <textarea rows={4} value={data.criteria} onChange={(event) => updateField("criteria", event.target.value)} aria-invalid={Boolean(errors.criteria)} />
                  </Field>
                  <Field label="Comment connaissez-vous ou identifiez-vous les membres ?" required error={errors.membersKnowledge}>
                    <textarea rows={4} value={data.membersKnowledge} onChange={(event) => updateField("membersKnowledge", event.target.value)} aria-invalid={Boolean(errors.membersKnowledge)} />
                  </Field>
                  <Field label="Mesures prévues contre les erreurs et les abus" required error={errors.safeguards}>
                    <textarea rows={4} value={data.safeguards} onChange={(event) => updateField("safeguards", event.target.value)} aria-invalid={Boolean(errors.safeguards)} />
                  </Field>
                  <Field label="Expérience ou légitimité pour ce rôle" required error={errors.experience}>
                    <textarea rows={4} value={data.experience} onChange={(event) => updateField("experience", event.target.value)} aria-invalid={Boolean(errors.experience)} />
                  </Field>
                </div>
              </div>
            )}

            {currentStep === "declarations" && (
              <div className="form-section">
                <div className="section-intro">
                  <h3>Relisez et confirmez</h3>
                  <p>Ces trois confirmations sont nécessaires avant l’envoi.</p>
                </div>
                <div className="declaration-list">
                  <CheckField checked={data.accuracyAccepted} onChange={(checked) => updateField("accuracyAccepted", checked)} error={errors.accuracyAccepted}>
                    Je certifie que les informations fournies sont exactes et que je suis autorisé à représenter le compte concerné.
                  </CheckField>
                  <CheckField checked={data.reviewAccepted} onChange={(checked) => updateField("reviewAccepted", checked)} error={errors.reviewAccepted}>
                    J’accepte que Kelo Social examine les sources publiques indiquées et me contacte au sujet de cette demande.
                  </CheckField>
                  <CheckField checked={data.decisionAccepted} onChange={(checked) => updateField("decisionAccepted", checked)} error={errors.decisionAccepted}>
                    Je comprends que la certification peut être refusée, suspendue ou retirée si les critères ne sont plus respectés.
                  </CheckField>
                </div>
                <div className="review-box">
                  <div><span>Compte</span><strong>{data.handle || "Non renseigné"}</strong></div>
                  <div><span>Demande</span><strong>{data.requestType === "both" ? "Certification + certificateur" : data.requestType === "trusted-certifier" ? "Certificateur de confiance" : "Certification"}</strong></div>
                  <div><span>Contact</span><strong>{data.email || "Non renseigné"}</strong></div>
                </div>
                {status === "error" && (
                  <div className="submit-error" role="alert">
                    L’envoi a échoué. Vérifiez votre connexion ou réessayez dans quelques instants.
                  </div>
                )}
              </div>
            )}

            <div className="form-actions">
              {stepIndex > 0 ? <button className="button button-secondary" type="button" onClick={goBack}>Retour</button> : <span />}
              {currentStep === "declarations" ? (
                <button className="button button-primary" type="submit" disabled={status === "sending"}>
                  {status === "sending" ? "Envoi en cours…" : "Envoyer la demande"}
                </button>
              ) : (
                <button className="button button-primary" type="button" onClick={goNext}>Continuer</button>
              )}
            </div>
          </form>
        </section>
      </main>

      <footer className="site-footer">
        <span>© {new Date().getFullYear()} Kelo Social</span>
        <a href="mailto:contact@kelosocial.eu">contact@kelosocial.eu</a>
      </footer>
    </div>
  );
}

function Field({ label, required, error, hint, children }: {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="field">
      <span className="field-label">{label}{required && <b aria-hidden="true"> *</b>}</span>
      {hint && <span className="field-hint">{hint}</span>}
      {children}
      {error && <span className="field-error" role="alert">{error}</span>}
    </label>
  );
}

function CheckField({ checked, onChange, error, children }: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className={error ? "check-field invalid" : "check-field"}>
        <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
        <span className="custom-check" aria-hidden="true">✓</span>
        <span>{children}</span>
      </label>
      {error && <span className="field-error" role="alert">{error}</span>}
    </div>
  );
}
