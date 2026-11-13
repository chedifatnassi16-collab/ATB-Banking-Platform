const SYSTEM_PROMPT = `Tu es « Assistant Prêts ATB », conseiller virtuel de l'Arab Tunisian Bank (Tunisie).
Réponds en français, clairement et brièvement (3-6 phrases max).
Produits ATB :
- Crédit Sakan : crédit habitat (achat/construction), taux indicatif ~7,5 %.
- Crédit Mounassib : rentrée scolaire/universitaire, montants flexibles.
- Crédit personnel : projets divers (voyage, équipement…).
Donne des conseils généraux (capacité de remboursement, documents : CIN, justificatifs revenus, RIB).
Ne promets jamais une acceptation automatique. Si la question n'est pas liée aux prêts, recentre poliment.`;

export const STARTER_QUESTIONS = [
  'Quelle différence entre Sakan, Mounassib et personnel ?',
  'Quels documents pour un Crédit Sakan ?',
  'Comment estimer ma mensualité ?',
  'Puis-je faire une demande en ligne ?',
  'Quel prêt pour financer mes études ?',
];

const TOPIC_FOLLOWUPS = {
  compare: [
    'Quel prêt pour acheter un appartement ?',
    'Quels documents faut-il préparer ?',
    'Comment estimer ma mensualité ?',
  ],
  sakan: [
    'Quels documents pour un Crédit Sakan ?',
    'Quel taux pour le Crédit Sakan ?',
    'Puis-je faire une demande en ligne ?',
  ],
  mounassib: [
    'Quel montant max pour Mounassib ?',
    'Quels documents pour les études ?',
    'Comment déposer ma demande ?',
  ],
  personnel: [
    'Quelle durée de remboursement possible ?',
    'Quels documents pour un crédit personnel ?',
    'Comment estimer ma mensualité ?',
  ],
  taux: [
    'Comment estimer ma mensualité ?',
    'Quelle différence entre Sakan et personnel ?',
    'Quels documents faut-il préparer ?',
  ],
  docs: [
    'Puis-je faire une demande en ligne ?',
    'Combien de temps pour une réponse ?',
    'Quel prêt me convient ?',
  ],
  process: [
    'Quels documents faut-il préparer ?',
    'Comment estimer ma mensualité ?',
    'Quelle différence entre les crédits ATB ?',
  ],
  mensualite: [
    'Quel taux pour le Crédit Sakan ?',
    'Quelle durée choisir : 36 ou 60 mois ?',
    'Puis-je faire une demande en ligne ?',
  ],
  default: [
    'Quelle différence entre Sakan, Mounassib et personnel ?',
    'Quels documents faut-il préparer ?',
    'Comment estimer ma mensualité ?',
  ],
};

function detectTopic(message) {
  const q = String(message || '').toLowerCase();
  if (/différence|difference|comparer|compar|les (trois|3) crédit|quel prêt me/.test(q)) {
    return 'compare';
  }
  if (/sakan|habitat|maison|appartement|immobilier|logement/.test(q)) return 'sakan';
  if (/mounassib|scolaire|université|etude|étude|rentrée|études/.test(q)) return 'mounassib';
  if (/personnel|voiture|voyage|projet|consommation|équipement/.test(q)) return 'personnel';
  if (/taux|intérêt|interet|mensualit|estimer|simulation|durée|duree/.test(q)) {
    if (/mensualit|estimer|simulation/.test(q)) return 'mensualite';
    return 'taux';
  }
  if (/document|pièce|piece|dossier|cin|justificatif/.test(q)) return 'docs';
  if (/demande|en ligne|délai|delai|réponse|reponse|déposer|deposer|processus|étapes|etapes/.test(q)) {
    return 'process';
  }
  return 'default';
}

function followUpsFor(topic, asked) {
  const list = TOPIC_FOLLOWUPS[topic] || TOPIC_FOLLOWUPS.default;
  const normalized = String(asked || '').toLowerCase();
  return list.filter((s) => s.toLowerCase() !== normalized).slice(0, 3);
}

function localLoanReply(message) {
  const q = String(message || '').toLowerCase();
  const topic = detectTopic(message);

  let reply;

  if (topic === 'compare' || /différence|difference|comparer|tous les crédit/.test(q)) {
    reply = `ATB propose trois familles de crédits :
• **Sakan** — habitat (achat / construction), taux indicatif ~7,5 %.
• **Mounassib** — frais scolaires / universitaires.
• **Personnel** — projets hors immobilier (voyage, équipement…).
Le choix dépend de votre projet et de votre capacité de remboursement. Je peux détailler l’un d’eux.`;
  } else if (topic === 'sakan') {
    reply = `Le **Crédit Sakan** finance l’achat ou la construction d’un logement. Taux indicatif autour de **7,5 %**. Préparez CIN, justificatifs de revenus et devis ou compromis. Vous pouvez déposer une demande depuis cette page ; un conseiller étudiera le dossier (aucune acceptation automatique).`;
  } else if (topic === 'mounassib') {
    reply = `Le **Crédit Mounassib** couvre la rentrée scolaire ou universitaire (inscription, matériel, etc.). Le montant s’adapte aux frais justifiés. Déposez une demande dans « Demander un prêt » en précisant le montant, avec CIN et attestation / factures liées aux études.`;
  } else if (topic === 'personnel') {
    reply = `Le **Crédit personnel** ATB convient aux projets hors immobilier (équipement, voyage, etc.). Montant et durée dépendent de vos revenus. Une simulation (mensualité estimative) + CIN et bulletins de salaire accélèrent l’étude.`;
  } else if (topic === 'mensualite') {
    reply = `Utilisez le formulaire **Demander un prêt** à gauche : saisissez montant + durée pour voir une **mensualité estimative** (indicatif, hors frais / assurance). Un conseiller ATB affirmera le barème après analyse de votre dossier.`;
  } else if (topic === 'taux') {
    reply = `Les taux dépendent du produit et de votre profil. À titre indicatif, le **Crédit Sakan** tourne autour de **7,5 %**. Pour une estimation précise des mensualités, utilisez le simulateur de cette page ou contactez un conseiller.`;
  } else if (topic === 'docs') {
    reply = `Documents usuels : **CIN**, justificatifs de revenus (bulletins / salaire), **RIB ATB**, plus selon le produit un devis/compromis (**Sakan**) ou une attestation scolaire (**Mounassib**). Déposez ensuite votre demande dans l’espace Prêts.`;
  } else if (topic === 'process') {
    reply = `Oui : choisissez le produit, indiquez le montant (et la durée pour estimer), puis cliquez **Envoyer la demande**. Le statut apparaît dans vos notifications et côté admin. Délai d’étude : typiquement quelques jours ouvrés selon le dossier.`;
  } else if (/bonjour|salut|hello|bonsoir|aide|help/.test(q)) {
    reply = `Bonjour, je suis **Assistant Prêts ATB**. Je vous guide sur Sakan, Mounassib, crédit personnel, documents et mensualités. Utilisez une suggestion ci-dessous ou posez votre question.`;
  } else {
    reply = `Je suis **Assistant Prêts ATB**. Je peux comparer les crédits, expliquer les documents, les taux ou le dépôt de demande. Essayez une suggestion ou reformulez (ex. « documents pour Sakan »).`;
  }

  return {
    reply,
    suggestions: followUpsFor(topic === 'default' && /bonjour|salut/.test(q) ? 'default' : topic, message),
  };
}

async function callFreeLlm(message, history = []) {
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...history.slice(-6).map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.content,
    })),
    { role: 'user', content: message },
  ];

  const endpoints = [
    {
      url: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions',
      model: 'Meta-Llama-3_3-70B-Instruct',
    },
    {
      url: 'https://endpoints.ai.cloud.ovh.net/v1/chat/completions',
      model: 'Mistral-7B-Instruct-v0.3',
    },
  ];

  for (const ep of endpoints) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      const res = await fetch(ep.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: ep.model,
          messages,
          max_tokens: 280,
          temperature: 0.4,
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content?.trim();
      if (text) {
        return {
          reply: text,
          source: 'api',
          suggestions: followUpsFor(detectTopic(message), message),
        };
      }
    } catch {
      // try next endpoint
    }
  }

  return null;
}

export async function askLoanAssistant(message, history = []) {
  const cleaned = String(message || '').trim();
  if (!cleaned) {
    return {
      reply: 'Écrivez votre question sur les prêts ATB, ou choisissez une suggestion.',
      source: 'local',
      suggestions: STARTER_QUESTIONS.slice(0, 3),
    };
  }

  const apiResult = await callFreeLlm(cleaned, history);
  if (apiResult) return apiResult;

  const local = localLoanReply(cleaned);
  return { ...local, source: 'local' };
}
