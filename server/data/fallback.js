export const financialStats = [
  { year: 2020, deposits_mdt: 5800, loans_mdt: 4200, revenue_mdt: 690, net_result_mdt: 45, total_assets_mdt: 7200, employees: 1450, branches: 95 },
  { year: 2021, deposits_mdt: 6100, loans_mdt: 4450, revenue_mdt: 720, net_result_mdt: 52, total_assets_mdt: 7600, employees: 1480, branches: 98 },
  { year: 2022, deposits_mdt: 6450, loans_mdt: 4700, revenue_mdt: 755, net_result_mdt: 38, total_assets_mdt: 8000, employees: 1520, branches: 102 },
  { year: 2023, deposits_mdt: 6800, loans_mdt: 4950, revenue_mdt: 780, net_result_mdt: 22, total_assets_mdt: 8300, employees: 1560, branches: 105 },
  { year: 2024, deposits_mdt: 7072, loans_mdt: 5100, revenue_mdt: 803, net_result_mdt: 10.2, total_assets_mdt: 8600, employees: 1600, branches: 108 },
  { year: 2025, deposits_mdt: 6772, loans_mdt: 4900, revenue_mdt: 778, net_result_mdt: -30.9, total_assets_mdt: 8400, employees: 1628, branches: 108 },
];

export const depositBreakdown = [
  { year: 2025, category: 'Épargne', amount_mdt: 1902 },
  { year: 2025, category: 'À vue', amount_mdt: 1989 },
  { year: 2025, category: 'À terme', amount_mdt: 2578 },
  { year: 2024, category: 'Épargne', amount_mdt: 1775 },
  { year: 2024, category: 'À vue', amount_mdt: 2204 },
  { year: 2024, category: 'À terme', amount_mdt: 2837 },
];

export const services = [
  {
    id: 1,
    title: 'Comptes courants & épargne',
    description: 'Ouvrez un compte ATB pour gérer votre quotidien et faire fructifier votre épargne avec des solutions adaptées aux particuliers et professionnels.',
    category: 'Particuliers',
    icon: 'wallet',
  },
  {
    id: 2,
    title: 'ATB Mobile & ATB Connect',
    description: 'Banquez où que vous soyez : consultation, virements, paiements et suivi de crédits via nos canaux digitaux sécurisés.',
    category: 'Digital',
    icon: 'phone',
  },
  {
    id: 3,
    title: 'Crédit Sakan',
    description: 'Financez votre projet immobilier avec un crédit habitat pensé pour accompagner l’achat ou la construction de votre logement.',
    category: 'Crédit',
    icon: 'home',
  },
  {
    id: 4,
    title: 'Crédit Mounassib',
    description: 'Un crédit flexible pour la rentrée scolaire et universitaire, pour soutenir les projets éducatifs de votre famille.',
    category: 'Crédit',
    icon: 'education',
  },
  {
    id: 5,
    title: 'Cartes & ATB Pay',
    description: 'Cartes de paiement, carte virtuelle E-Pay et solutions de paiement électronique pour un quotidien plus fluide.',
    category: 'Paiements',
    icon: 'card',
  },
  {
    id: 6,
    title: 'Banque entreprises & PME',
    description: 'Financement, trésorerie, commerce international et accompagnement dédié pour les PME et grandes entreprises tunisiennes.',
    category: 'Entreprises',
    icon: 'building',
  },
  {
    id: 7,
    title: 'E-Tajer',
    description: 'Solution e-commerce bancaire pour encaisser en ligne et développer votre activité digitale en toute confiance.',
    category: 'Digital',
    icon: 'shop',
  },
  {
    id: 8,
    title: 'ATB Messenger',
    description: 'Assistance et services bancaires via messagerie, pour un contact rapide avec votre banque.',
    category: 'Digital',
    icon: 'chat',
  },
];

export const branches = [
  { id: 1, name: 'Siège social ATB', city: 'Tunis', address: '9 rue Hédi Nouira, Tunis', phone: '+216 71 351 311', region: 'Grand Tunis' },
  { id: 2, name: 'Agence Avenue Habib Bourguiba', city: 'Tunis', address: 'Avenue Habib Bourguiba, Tunis', phone: '+216 71 000 101', region: 'Grand Tunis' },
  { id: 3, name: 'Agence La Marsa', city: 'La Marsa', address: 'Avenue Habib Bourguiba, La Marsa', phone: '+216 71 000 102', region: 'Grand Tunis' },
  { id: 4, name: 'Agence Ariana', city: 'Ariana', address: 'Avenue de la République, Ariana', phone: '+216 71 000 103', region: 'Grand Tunis' },
  { id: 5, name: 'Agence Sousse Centre', city: 'Sousse', address: 'Avenue Mohamed V, Sousse', phone: '+216 73 000 201', region: 'Centre' },
  { id: 6, name: 'Agence Sfax Ville', city: 'Sfax', address: 'Avenue Habib Bourguiba, Sfax', phone: '+216 74 000 301', region: 'Sud' },
  { id: 7, name: 'Agence Nabeul', city: 'Nabeul', address: 'Avenue Habib Thameur, Nabeul', phone: '+216 72 000 401', region: 'Cap Bon' },
  { id: 8, name: 'Agence Bizerte', city: 'Bizerte', address: 'Avenue Habib Bourguiba, Bizerte', phone: '+216 72 000 501', region: 'Nord' },
  { id: 9, name: 'Agence Monastir', city: 'Monastir', address: 'Avenue de l’Indépendance, Monastir', phone: '+216 73 000 601', region: 'Centre' },
  { id: 10, name: 'Agence Gabès', city: 'Gabès', address: 'Avenue Farhat Hached, Gabès', phone: '+216 75 000 701', region: 'Sud' },
];

export const bankInfo = {
  name: 'Arab Tunisian Bank',
  shortName: 'ATB',
  founded: '30 juin 1982',
  capital_mdt: 150,
  ownership: 'Arab Bank Plc — 64,24%',
  headquarters: 'Tunis, Tunisie',
  ticker: 'BVMT: ATB',
  mission: 'Contribuer au développement économique et financier de la Tunisie en offrant un service diversifié et de qualité.',
  network: 'Plus de 100 agences et plus de 1 600 collaborateurs.',
};
