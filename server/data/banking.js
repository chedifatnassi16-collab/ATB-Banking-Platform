export const users = [
  {
    id: 1,
    email: 'amine.client.atb@gmail.com',
    password: 'Client@2026',
    role: 'client',
    full_name: 'Amine Ben Salah',
    phone: '+216 98 123 456',
    city: 'Tunis',
  },
  {
    id: 2,
    email: 'sara.client.atb@gmail.com',
    password: 'Client@2026',
    role: 'client',
    full_name: 'Sara Trabelsi',
    phone: '+216 22 456 789',
    city: 'Sfax',
  },
  {
    id: 3,
    email: 'admin.atb.tunisie@gmail.com',
    password: 'Admin@2026',
    role: 'admin',
    full_name: 'Chedy Mansouri',
    phone: '+216 71 351 311',
    city: 'Tunis',
  },
  {
    id: 4,
    email: 'tahazitoun182@gmail.com',
    password: 'Tahaz@2026',
    role: 'client',
    full_name: 'Tahaz Itoun',
    phone: '+216 90 000 000',
    city: 'Tunis',
  },
];

export const accounts = [
  {
    id: 1,
    user_id: 1,
    account_type: 'Compte Épargne',
    account_number: 'TN67745935922',
    rib: 'TN59955399597655674',
    balance: 3418.23,
    currency: 'TND',
  },
  {
    id: 2,
    user_id: 2,
    account_type: 'Compte Courant',
    account_number: 'TN58991234567',
    rib: 'TN59123456789012345',
    balance: 8120.5,
    currency: 'TND',
  },
  {
    id: 3,
    user_id: 4,
    account_type: 'Compte Courant',
    account_number: 'TN59018200004',
    rib: 'TN59955399597600004',
    balance: 2500,
    currency: 'TND',
  },
];

export const cards = [
  {
    id: 1,
    user_id: 1,
    label: 'Carte ATB Classic',
    number_masked: '**** **** **** 4521',
    expiry: '09/28',
    status: 'active',
    type: 'Débit',
  },
  {
    id: 2,
    user_id: 2,
    label: 'Carte ATB Gold',
    number_masked: '**** **** **** 8832',
    expiry: '03/27',
    status: 'active',
    type: 'Débit',
  },
  {
    id: 3,
    user_id: 4,
    label: 'Carte ATB Classic',
    number_masked: '**** **** **** 0182',
    expiry: '11/28',
    status: 'active',
    type: 'Débit',
  },
];

export let transactions = [
  {
    id: 1,
    user_id: 1,
    type: 'virement_envoye',
    label: 'Virement envoyé',
    description: 'loyer',
    amount: -450,
    created_at: '2026-10-05T10:23:22',
  },
  {
    id: 2,
    user_id: 1,
    type: 'recharge',
    label: 'Recharge mobile',
    description: 'Ooredoo 10 DT',
    amount: -10,
    created_at: '2026-10-03T18:12:01',
  },
  {
    id: 3,
    user_id: 1,
    type: 'facture',
    label: 'Paiement facture',
    description: 'STEG octobre',
    amount: -85.4,
    created_at: '2026-10-02T09:41:10',
  },
  {
    id: 4,
    user_id: 1,
    type: 'virement_recu',
    label: 'Virement reçu',
    description: 'Salaire',
    amount: 1850,
    created_at: '2026-09-30T08:00:00',
  },
  {
    id: 5,
    user_id: 1,
    type: 'epargne',
    label: 'Versement épargne',
    description: 'Épargne mensuelle',
    amount: -200,
    created_at: '2026-09-28T14:22:33',
  },
  {
    id: 6,
    user_id: 2,
    type: 'virement_envoye',
    label: 'Virement envoyé',
    description: 'Fournisseur',
    amount: -1200,
    created_at: '2026-10-04T11:05:00',
  },
  {
    id: 7,
    user_id: 2,
    type: 'facture',
    label: 'Paiement facture',
    description: 'SONEDE',
    amount: -42.1,
    created_at: '2026-10-01T16:30:00',
  },
];

export let loans = [
  {
    id: 1,
    user_id: 1,
    product: 'Crédit Sakan',
    amount: 80000,
    remaining: 62500,
    rate: 7.5,
    status: 'en_cours',
    next_payment: '2026-11-15',
  },
];

export let loanRequests = [];

export const notifications = [
  {
    id: 1,
    user_id: 1,
    title: 'Virement effectué',
    message: 'Votre virement « loyer » de 450 TND a été traité.',
    read: false,
    created_at: '2026-10-05T10:23:30',
  },
  {
    id: 2,
    user_id: 1,
    title: 'Nouvelle offre ATB',
    message: 'Profitez de Crédit Mounassib pour la rentrée universitaire.',
    read: false,
    created_at: '2026-10-01T09:00:00',
  },
  {
    id: 3,
    user_id: 1,
    title: 'Sécurité',
    message: 'Connexion réussie depuis un nouvel appareil.',
    read: true,
    created_at: '2026-09-29T20:14:00',
  },
];

// Association rules — banking basket analysis (F=facture, R=recharge, V=virement, E=épargne, C=carte)
export const associationRules = [
  { id: 1, rule: 'R → F', support: 60, confidence: 85.7, lift: 1.07 },
  { id: 2, rule: 'F → R', support: 60, confidence: 75, lift: 1.07 },
  { id: 3, rule: '{V, R} → F', support: 40, confidence: 80, lift: 1.0 },
  { id: 4, rule: 'V → F', support: 50, confidence: 71.4, lift: 0.89 },
  { id: 5, rule: 'C → F', support: 20, confidence: 100, lift: 1.25 },
  { id: 6, rule: 'E → V', support: 20, confidence: 66.7, lift: 0.95 },
];

export const ruleLegend = {
  F: 'Paiement de factures',
  R: 'Recharges',
  V: 'Virements',
  E: 'Épargne',
  C: 'Opérations carte',
};

export const ruleInterpretation = [
  'Les clients qui font des recharges (R) paient souvent aussi des factures (F) — confiance 85,7 %. Proposition cross-sell : proposer le paiement de factures aux clients qui rechargent fréquemment.',
  'Les règles avec Lift > 1 (ex. R → F, C → F) sont utiles marketing. Lift < 1 (ex. V → F) indique une corrélation négative.',
  'Filtrage recommandé : Support ≥ 30 % et Confiance ≥ 70 % pour garder les règles significatives.',
  'Itemset {V, R, F} observé chez les clients 1, 4, 8 et 10 (σ = 4).',
];

export const activityByType = [
  { type: 'Factures (F)', count: 42 },
  { type: 'Recharges (R)', count: 38 },
  { type: 'Virements (V)', count: 35 },
  { type: 'Épargne (E)', count: 18 },
  { type: 'Carte (C)', count: 12 },
];

export const monthlyOps = [
  { month: 'Mai', virements: 120, factures: 95, recharges: 80 },
  { month: 'Juin', virements: 132, factures: 101, recharges: 88 },
  { month: 'Juil', virements: 140, factures: 110, recharges: 92 },
  { month: 'Août', virements: 128, factures: 98, recharges: 85 },
  { month: 'Sept', virements: 155, factures: 120, recharges: 105 },
  { month: 'Oct', virements: 148, factures: 130, recharges: 112 },
];
