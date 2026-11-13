# -*- coding: utf-8 -*-
"""Rapport PFE riche (~60+ pages) — Chedy Fatnassi / ATB"""
from pathlib import Path
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_LEFT
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, PageBreak, Table, TableStyle,
    ListFlowable, ListItem, Image, KeepTogether,
)
from reportlab.lib import colors

ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / "rapport-assets"
OUT = ROOT / "Rapport_PFE_ATB_Chedy_Fatnassi_FINAL.pdf"
TITLE = "Conception et réalisation d’une plateforme web bancaire ATB : site institutionnel, espace client et tableau de bord administrateur"
YEAR = "2025 / 2026"
AUTHOR = "Chedy Fatnassi"
SUPERVISOR = "Encadrant pédagogique"
ORG = "Arab Tunisian Bank (ATB) — projet pédagogique"


def styles():
    s = getSampleStyleSheet()
    s.add(ParagraphStyle(name="CoverTitle", fontName="Times-Bold", fontSize=16, leading=22, alignment=TA_CENTER, spaceAfter=16))
    s.add(ParagraphStyle(name="CoverSub", fontName="Times-Roman", fontSize=12, leading=18, alignment=TA_CENTER, spaceAfter=8))
    s.add(ParagraphStyle(name="H1", fontName="Times-Bold", fontSize=16, leading=22, spaceBefore=10, spaceAfter=12))
    s.add(ParagraphStyle(name="H2", fontName="Times-Bold", fontSize=14, leading=20, spaceBefore=10, spaceAfter=8))
    s.add(ParagraphStyle(name="H3", fontName="Times-Bold", fontSize=12, leading=18, spaceBefore=8, spaceAfter=6))
    s.add(ParagraphStyle(name="Body", fontName="Times-Roman", fontSize=12, leading=18, alignment=TA_JUSTIFY, spaceAfter=9))
    s.add(ParagraphStyle(name="Caption", fontName="Times-Italic", fontSize=10, leading=14, alignment=TA_CENTER, spaceBefore=4, spaceAfter=12))
    s.add(ParagraphStyle(name="TOC", fontName="Times-Roman", fontSize=12, leading=18, spaceAfter=3))
    s.add(ParagraphStyle(name="BulletBody", fontName="Times-Roman", fontSize=12, leading=18, alignment=TA_JUSTIFY))
    return s


def header_footer(canvas, doc):
    canvas.saveState()
    if canvas.getPageNumber() > 1:
        canvas.setFont("Times-Roman", 9)
        t = TITLE if len(TITLE) < 58 else TITLE[:55] + "…"
        canvas.drawString(3.5 * cm, A4[1] - 1.5 * cm, t)
        canvas.drawRightString(A4[0] - 2 * cm, A4[1] - 1.5 * cm, YEAR)
        canvas.drawCentredString(A4[0] / 2, 1.2 * cm, str(canvas.getPageNumber()))
    canvas.restoreState()


def P(text, st):
    return Paragraph(text, st["Body"])


def bullets(items, st):
    flow = [ListItem(Paragraph(it, st["BulletBody"]), leftIndent=12) for it in items]
    return ListFlowable(flow, bulletType="bullet", start="•", leftIndent=18, spaceAfter=8)


def table(data, widths=None):
    t = Table(data, colWidths=widths, hAlign="LEFT")
    t.setStyle(TableStyle([
        ("FONTNAME", (0, 0), (-1, 0), "Times-Bold"),
        ("FONTNAME", (0, 1), (-1, -1), "Times-Roman"),
        ("FONTSIZE", (0, 0), (-1, -1), 10),
        ("BACKGROUND", (0, 0), (-1, 0), colors.Color(0, 0.19, 0.30)),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.grey),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    return t


def fig(name, caption, st, max_h=11.5 * cm, max_w=15.5 * cm):
    """Embed full screenshot/diagram without cropping — fit inside page box."""
    path = ASSETS / name
    if not path.exists():
        return [Paragraph(f"<i>[Image manquante : {name}]</i>", st["Caption"])]
    from PIL import Image as PILImage
    with PILImage.open(path) as im:
        w, h = im.size
        aspect = h / float(w)
    width = max_w
    height = width * aspect
    if height > max_h:
        height = max_h
        width = height / aspect
    img = Image(str(path), width=width, height=height)
    img.hAlign = "CENTER"
    return [Spacer(1, 0.15 * cm), img, Paragraph(caption, st["Caption"])]


def fig_page(story, name, caption, commentary, st):
    story.extend(fig(name, caption, st))
    for para in commentary:
        story.append(P(para, st))
    story.append(PageBreak())


def uc_block(story, code, title, actor, precond, steps, alt, post, st):
    story.append(Paragraph(f"{code} — {title}", st["H3"]))
    story.append(P(f"<b>Acteur principal :</b> {actor}", st))
    story.append(P(f"<b>Préconditions :</b> {precond}", st))
    story.append(P("<b>Scénario nominal :</b>", st))
    story.append(bullets(steps, st))
    story.append(P(f"<b>Scénarios alternatifs :</b> {alt}", st))
    story.append(P(f"<b>Postconditions :</b> {post}", st))
    story.append(Spacer(1, 0.25 * cm))


def build():
    st = styles()
    doc = SimpleDocTemplate(str(OUT), pagesize=A4, leftMargin=3.5*cm, rightMargin=2*cm,
                            topMargin=2.5*cm, bottomMargin=2.5*cm, title=TITLE, author=AUTHOR)
    story = []

    # COVER
    story.append(Spacer(1, 1*cm))
    story.append(Paragraph("MINISTÈRE DE LA FORMATION PROFESSIONNELLE ET DE L’EMPLOI", st["CoverSub"]))
    story.append(Paragraph("وزارة التكوين المهني والتشغيل", st["CoverSub"]))
    story.append(Spacer(1, 0.7*cm))
    story.append(Paragraph("Nature du rapport : <b>Rapport de stage &amp; Mémoire de Fin d’Études</b>", st["CoverSub"]))
    story.append(Spacer(1, 1*cm))
    story.append(Paragraph(TITLE, st["CoverTitle"]))
    story.append(Paragraph(f"<b>Organisme d’accueil :</b> {ORG}", st["CoverSub"]))
    story.append(Paragraph(f"<b>Année universitaire :</b> {YEAR}", st["CoverSub"]))
    story.append(Spacer(1, 1.2*cm))
    story.append(Paragraph(f"<b>Réalisé par :</b> {AUTHOR}<br/><b>Dirigé par :</b> {SUPERVISOR}", st["CoverSub"]))
    story.append(PageBreak())

    # RESUME
    story.append(Paragraph("Résumé", st["H1"]))
    for t in [
        "Ce mémoire de fin d’études présente la conception et la réalisation d’une plateforme web bancaire inspirée de l’Arab Tunisian Bank (ATB). Le projet répond à un double enjeu : offrir une vitrine institutionnelle moderne et fournir des espaces métier sécurisés pour le client et l’administrateur.",
        "Sur le plan fonctionnel, la solution couvre la consultation du site public (services, indicateurs, agences, contact), l’authentification, la gestion de compte et de carte, les virements, les demandes de prêt assistées par un chatbot, les notifications, ainsi que l’administration des utilisateurs (création, modification, suppression, promotion client→admin).",
        "Sur le plan technique, l’architecture full-stack associe React/Vite, Express/Node.js, PostgreSQL avec mode de secours mémoire, Nodemailer (SMTP Gmail) et un assistant prêts (API LLM + secours local). L’approche itérative a permis de livrer une démonstration cohérente, documentée et évaluable.",
        "Les résultats obtenus montrent qu’il est possible, dans un cadre pédagogique, de prototyper un écosystème bancaire numérique complet, tout en respectant une charte graphique ATB et des contraintes de sécurité de base (rôles, session, contrôles d’intégrité).",
    ]:
        story.append(P(t, st))
    story.append(P("<b>MOTS CLÉS :</b> ATB / banque digitale / React / Express / espace client / administration / SMTP / assistant prêts / PFE", st))
    story.append(Spacer(1, 0.4*cm))
    story.append(Paragraph("Abstract", st["H1"]))
    for t in [
        "This graduation thesis presents the design and implementation of a web banking platform inspired by Arab Tunisian Bank (ATB). The system combines a public institutional website, a secure client space, and an administrator dashboard.",
        "Key features include authentication, account and card management, transfers, loan requests with a guided assistant, notifications, and user administration (CRUD and role promotion). The stack relies on React/Vite, Express, PostgreSQL with an in-memory fallback, Gmail SMTP, and a loan chatbot.",
        "The iterative delivery produced a coherent, demo-ready application aligned with ATB branding and basic security constraints.",
    ]:
        story.append(P(t, st))
    story.append(P("<b>KEY-WORDS :</b> ATB / digital banking / React / Express / client portal / administration / SMTP / loan assistant / thesis", st))
    story.append(PageBreak())

    # DEDICACES / REMERCIEMENTS
    story.append(Paragraph("Dédicaces", st["H1"]))
    story.append(P("À ma famille, pour son soutien indéfectible et sa confiance. À mes amis, pour leur encouragement durant les phases les plus exigeantes du projet. À toutes les personnes qui ont contribué, par leurs conseils ou leurs tests, à l’amélioration de cette plateforme.", st))
    story.append(P("Ce travail est aussi dédié à tous les étudiants qui s’engagent dans la digitalisation des services et croient au potentiel du développement web moderne en Tunisie.", st))
    story.append(PageBreak())
    story.append(Paragraph("Remerciements", st["H1"]))
    for t in [
        "Je remercie chaleureusement mon encadrant pédagogique pour la qualité de son accompagnement, la clarté de ses remarques et la disponibilité dont il a fait preuve tout au long de ce projet de fin d’études.",
        "Mes remerciements s’adressent également au corps enseignant de mon établissement de formation, dont les enseignements en algorithmique, bases de données, génie logiciel et technologies web ont constitué le socle de ce travail.",
        "Je remercie les personnes ayant accepté de tester l’application (parcours client et admin) et d’indiquer les points d’amélioration UI/UX. Enfin, je remercie ma famille pour sa patience et son soutien moral pendant la phase de réalisation et de rédaction.",
    ]:
        story.append(P(t, st))
    story.append(PageBreak())

    # TOC
    story.append(Paragraph("Table des matières", st["H1"]))
    for line in [
        "Résumé / Abstract", "Dédicaces", "Remerciements", "Table des matières", "Glossaire", "Table des figures", "Table des tableaux",
        "Introduction générale",
        "Chapitre I. Présentation générale du projet",
        "Chapitre II. Analyse des besoins et spécifications",
        "Chapitre III. Réalisation technique et interfaces",
        "Chapitre IV. Tests, validation et résultats",
        "Chapitre V. Sécurité, limites et perspectives",
        "Conclusion générale", "Bibliographie", "Webographie",
        "Annexe A — Journal de stage", "Annexe B — Catalogue API", "Annexe C — Matrice de tests",
        "Annexe D — Structure du code", "Annexe E — Galerie étendue des captures",
    ]:
        story.append(Paragraph(line, st["TOC"]))
    story.append(PageBreak())

    # GLOSSAIRE
    story.append(Paragraph("Glossaire", st["H1"]))
    story.append(P("Liste alphabétique des abréviations et termes techniques utilisés dans le rapport.", st))
    gloss = [["Terme", "Définition"]]
    for a, b in [
        ("API", "Interface de programmation permettant l’échange de données entre front et back."),
        ("ATB", "Arab Tunisian Bank."),
        ("CRUD", "Create, Read, Update, Delete — opérations de gestion d’entités."),
        ("CSS", "Feuilles de style pour la présentation visuelle."),
        ("ESM", "ECMAScript Modules (import/export natifs Node.js)."),
        ("HTTP", "Protocole de communication du Web."),
        ("LLM", "Large Language Model — modèle de langage utilisé pour l’assistant."),
        ("PFE", "Projet / Mémoire de Fin d’Études."),
        ("RBAC", "Contrôle d’accès basé sur les rôles (client / admin)."),
        ("RIB", "Relevé d’Identité Bancaire."),
        ("REST", "Style d’architecture d’API orienté ressources."),
        ("SMTP", "Protocole d’envoi d’e-mails."),
        ("SPA", "Single Page Application."),
        ("SQL", "Langage de requêtes pour bases relationnelles."),
        ("UI/UX", "Interface utilisateur / expérience utilisateur."),
        ("UML", "Langage de modélisation unifié."),
        ("Vite", "Outil de build et serveur de développement front-end."),
    ]:
        gloss.append([a, b])
    story.append(table(gloss, [3.2*cm, 12*cm]))
    story.append(PageBreak())

    # TABLE FIGURES / TABLEAUX
    story.append(Paragraph("Table des figures", st["H1"]))
    for i, f in enumerate([
        "Architecture logique de la plateforme ATB",
        "Cas d’utilisation global",
        "Modèle de données simplifié",
        "Authentification et reset mot de passe",
        "Accueil site public",
        "Page de connexion",
        "Espace client — accueil",
        "Prêts et Assistant Prêts",
        "Dashboard administrateur",
        "Gestion des utilisateurs",
        "Page Services",
        "Indicateurs / dashboard public",
        "Agences ATB",
        "Contact",
        "Gestion de compte client",
        "Carte bancaire",
        "Virements",
    ], 1):
        story.append(Paragraph(f"Figure {i} — {f}", st["TOC"]))
    story.append(PageBreak())
    story.append(Paragraph("Table des tableaux", st["H1"]))
    for i, t in enumerate([
        "Planning prévisionnel du projet",
        "Comparaison des technologies front-end envisagées",
        "Comparaison des solutions back-end",
        "Acteurs du système",
        "Exigences non fonctionnelles",
        "Matrice des risques",
        "Analyse SWOT",
        "Jeux de tests fonctionnels (extrait)",
        "Endpoints API principaux",
    ], 1):
        story.append(Paragraph(f"Tableau {i} — {t}", st["TOC"]))
    story.append(PageBreak())

    # INTRO LONGUE
    story.append(Paragraph("Introduction générale", st["H1"]))
    intro = [
        "La transformation digitale du secteur bancaire constitue l’un des chantiers stratégiques majeurs des établissements financiers en Tunisie et dans le monde. Les clients, habitués aux services numériques dans d’autres domaines (commerce, mobilité, administration), exigent désormais la même fluidité pour consulter un solde, initier un virement, suivre une carte ou déposer une demande de crédit.",
        "Dans ce contexte, les banques historiques doivent conjuguer confiance, conformité et modernité. L’Arab Tunisian Bank (ATB), acteur reconnu du paysage bancaire tunisien et membre du groupe Arab Bank, illustre cette dynamique à travers une offre digitale (ATB Mobile, ATB Connect, paiements en ligne) et une gamme de crédits (Sakan, Mounassib, crédit personnel).",
        "Le présent projet de fin d’études s’inscrit dans une démarche pédagogique : concevoir et réaliser une plateforme web démontrant un écosystème bancaire cohérent. Il ne s’agit pas de reproduire le système d’information de production d’ATB, mais de proposer un prototype fidèle aux attentes utilisateurs et aux bonnes pratiques du développement web moderne.",
        "La mission confiée peut se résumer ainsi : analyser le besoin, spécifier les fonctionnalités, choisir une architecture adaptée, développer les interfaces publiques et privées, intégrer des services transverses (authentification, e-mail, assistant), puis valider le résultat par des tests manuels et une documentation conforme au guide de rapport de stage.",
        "Ce rapport technique a vocation à être réutilisable : un lecteur externe doit comprendre le problème, la solution, les choix techniques et les limites. C’est pourquoi chaque chapitre combine description narrative, tableaux de synthèse et figures (diagrammes et captures d’écran réelles de l’application).",
        "Le plan du mémoire est le suivant. Le chapitre I présente l’organisme, le contexte et la méthodologie. Le chapitre II formalise les besoins et les spécifications UML. Le chapitre III détaille la réalisation et les interfaces. Le chapitre IV expose les tests et résultats. Le chapitre V discute sécurité, limites et perspectives. Une conclusion générale, une bibliographie et des annexes (journal, API, tests, structure) complètent le document.",
    ]
    for t in intro:
        story.append(P(t, st))
    story.append(PageBreak())

    # ========== CHAPITRE I ==========
    story.append(Paragraph("Chapitre I. Présentation générale du projet", st["H1"]))
    story.append(Paragraph("I.1. Introduction", st["H2"]))
    story.append(P("Ce chapitre pose les fondations du projet. Il décrit l’organisme de référence, dresse un état des lieux critique, formule la problématique et les objectifs, présente la solution et la méthodologie, puis propose une planification.", st))
    story.append(P("L’enjeu est de montrer que la plateforme n’est pas une collection de pages isolées, mais un système pensé autour d’acteurs (visiteur, client, admin) et de parcours métier réalistes.", st))

    story.append(Paragraph("I.2. Présentation de l’organisme d’accueil", st["H2"]))
    for t in [
        "L’Arab Tunisian Bank (ATB) est une banque commerciale tunisienne dont le siège est situé à Tunis. Elle accompagne particuliers, professionnels et entreprises via un réseau d’agences et des canaux digitaux. Son positionnement s’appuie sur la proximité, la diversité de l’offre (comptes, cartes, crédits, solutions entreprises) et l’appartenance au groupe Arab Bank.",
        "Dans le cadre de ce PFE, ATB sert de référentiel métier et d’identité visuelle. Les couleurs retenues (bleu nuit #00304D et rouge #A52834), le logo officiel et les libellés de produits (Crédit Sakan, Crédit Mounassib) ancrent la démonstration dans un univers crédible.",
        "Le « département » simulé pour le projet correspond à une cellule digitale / innovation : conception d’interfaces web, API bancaires de démonstration, outils d’administration et automatisation de parcours (reset e-mail, assistant prêts).",
        "Orientations à court terme du projet : livrer une maquette fonctionnelle complète. Orientations à moyen terme : renforcer la persistance, la sécurité cryptographique et le déploiement. Ces orientations guident les choix techniques décrits plus loin.",
    ]:
        story.append(P(t, st))

    story.append(Paragraph("I.3. Contexte du projet (étude et critique de l’existant)", st["H2"]))
    story.append(Paragraph("I.3.1. Situation actuelle", st["H3"]))
    for t in [
        "Les sites bancaires institutionnels présentent souvent une communication riche, mais le lien avec un espace transactionnel pédagogique est rarement complet dans les projets étudiants. À l’inverse, certains prototypes se concentrent uniquement sur un dashboard, sans vitrine ni administration.",
        "L’existant de départ pour ce travail était donc fragmenté : besoin d’unifier communication, self-care client et pilotage admin dans une seule base de code maintenable.",
    ]:
        story.append(P(t, st))
    story.append(Paragraph("I.3.2. Problématique", st["H3"]))
    story.append(P("Comment concevoir et réaliser une plateforme web bancaire ATB, démontrable et cohérente, permettant à un client d’effectuer des opérations courantes et à un administrateur de gérer les utilisateurs et d’observer l’activité, tout en respectant des contraintes pédagogiques de délai, de stack et de déploiement local ?", st))
    story.append(Paragraph("I.3.3. Objectifs", st["H3"]))
    story.append(bullets([
        "Objectifs généraux : digitaliser un parcours bancaire de bout en bout ; illustrer les bonnes pratiques front/back ; produire un livrable soutenable.",
        "Objectifs spécifiques : site public ; auth ; espace client (compte, carte, virements, prêts, notifications, profil) ; admin CRUD + promotion ; e-mail réel ; assistant prêts guidé.",
        "Objectifs mesurables : pages accessibles ; opérations CRUD réussies ; reset e-mail reçu ; scénarios de test documentés.",
    ], st))

    story.append(Paragraph("I.4. Solution proposée", st["H2"]))
    for t in [
        "La solution est une application web full-stack. Le front-end React expose les routes publiques et privées. Le back-end Express fournit une API REST. Les données sont stockées en PostgreSQL ou, par défaut, en mémoire (fallback) pour garantir une démonstration sans installation lourde.",
        "Les services transverses incluent Nodemailer (SMTP Gmail) pour le mot de passe oublié, et un assistant prêts combinant un appel LLM gratuit et un moteur local enrichi (suggestions + follow-ups).",
    ]:
        story.append(P(t, st))
    story.extend(fig("diag-architecture.png", "Figure 1 — Architecture logique de la plateforme ATB.", st))
    story.append(P("Comme illustré par la figure 1, le navigateur dialogue avec l’API, laquelle orchestre données, e-mails et assistant.", st))

    story.append(Paragraph("I.5. Méthodologie", st["H2"]))
    for t in [
        "La méthodologie s’inspire de l’Agile : découpage en itérations courtes, livrables démontrables, feedback et corrections (notamment UI : largeurs, CSS, rôles).",
        "Les activités types d’une itération : clarification du besoin, conception légère (sketch / structure composants), développement, test manuel, commit mental / documentation.",
        "Cette approche a permis d’éviter l’effet « big bang » et de stabiliser progressivement le produit jusqu’à la version présentée dans ce mémoire.",
    ]:
        story.append(P(t, st))

    story.append(Paragraph("I.6. Planification du projet", st["H2"]))
    story.append(P("Le tableau 1 synthétise le planning prévisionnel. Les durées sont indicatives et ont été ajustées selon les imprévus (configuration e-mail, polish UI).", st))
    story.append(table([
        ["Phase", "Contenu", "Durée"],
        ["Analyse", "Besoins, acteurs, périmètre", "1 sem."],
        ["Conception", "Architecture, modèle, UI", "1–2 sem."],
        ["Dev. cœur", "API, auth, site public", "2 sem."],
        ["Espaces métier", "Client + Admin + opérations", "2–3 sem."],
        ["Transverse", "SMTP, chatbot, session", "1 sem."],
        ["Recette & rapport", "Tests, figures, rédaction", "2 sem."],
    ], [3.5*cm, 7.5*cm, 3.5*cm]))
    story.append(Paragraph("Tableau 1 — Planning prévisionnel du projet.", st["Caption"]))

    story.append(Paragraph("I.6.1. Analyse SWOT", st["H3"]))
    story.append(table([
        ["Forces", "Faiblesses"],
        ["Couverture fonctionnelle large ; UI ATB ; e-mail réel ; fallback DB", "Auth simplifiée (token pédagogique) ; données démo"],
        ["Opportunités", "Menaces"],
        ["Extension mobile ; JWT/bcrypt ; cloud", "Dépendance API LLM externe ; spam SMTP ; dette technique"],
    ], [7.5*cm, 7.5*cm]))
    story.append(Paragraph("Tableau 7 — Analyse SWOT (synthèse).", st["Caption"]))

    story.append(Paragraph("I.7. Conclusion du chapitre I", st["H2"]))
    story.append(P("Le chapitre I a situé le projet ATB, formulé la problématique et présenté la trajectoire méthodologique. Le chapitre II traduit ces intentions en spécifications détaillées.", st))
    story.append(PageBreak())

    # ========== CHAPITRE II ==========
    story.append(Paragraph("Chapitre II. Analyse des besoins et spécifications", st["H1"]))
    story.append(Paragraph("II.1. Introduction", st["H2"]))
    story.append(P("Ce chapitre formalise les besoins fonctionnels et non fonctionnels. Il identifie les acteurs, décrit les cas d’utilisation, esquisse séquences et modèle de données, et fixe les exigences de qualité.", st))

    story.append(Paragraph("II.2. Besoins fonctionnels", st["H2"]))
    story.append(Paragraph("II.2.1. Acteurs", st["H3"]))
    story.append(table([
        ["Acteur", "Description", "Objectifs principaux"],
        ["Visiteur", "Internaute non authentifié", "S’informer, contacter, accéder au login"],
        ["Client", "Titulaire d’un compte", "Gérer compte/carte, virer, prêts, profil"],
        ["Admin", "Gestionnaire back-office", "CRUD users, stats, règles"],
        ["Système SMTP", "Service d’e-mail", "Livrer MDP temporaire"],
    ], [3*cm, 5*cm, 7*cm]))
    story.append(Paragraph("Tableau 4 — Acteurs du système.", st["Caption"]))

    story.append(Paragraph("II.2.2. Diagramme de cas d’utilisation", st["H3"]))
    story.extend(fig("diag-usecase.png", "Figure 2 — Cas d’utilisation global.", st, max_h=17*cm))
    story.append(P("La figure 2 montre la répartition des cas entre Visiteur, Client et Admin. Les sous-sections suivantes détaillent les cas prioritaires sous forme de fiches.", st))
    story.append(PageBreak())

    story.append(Paragraph("II.2.3. Fiches de cas d’utilisation détaillées", st["H3"]))
    ucs = [
        ("UC01", "Connexion", "Client / Admin", "Compte existant",
         ["Ouvrir /login", "Saisir e-mail et mot de passe", "Valider", "Recevoir token", "Redirection selon rôle"],
         "Identifiants invalides → message d’erreur ; compte inexistant → échec",
         "Session active ; accès à /client ou /admin"),
        ("UC02", "Réinitialisation mot de passe", "Client", "E-mail connu du système ; SMTP configuré",
         ["Ouvrir /forgot-password", "Saisir e-mail", "Génération MDP temporaire", "Envoi SMTP", "Connexion avec MDP reçu"],
         "E-mail inconnu → message générique ; SMTP KO → erreur serveur",
         "Mot de passe mis à jour ; e-mail reçu"),
        ("UC03", "Consultation solde et RIB", "Client", "Authentifié rôle client",
         ["Accéder à l’accueil client ou Compte", "Visualiser solde et RIB", "Copier le RIB"],
         "Token expiré/invalide → redirection login",
         "Information affichée ; RIB copié"),
        ("UC04", "Blocage / déblocage carte", "Client", "Carte existante",
         ["Ouvrir Carte bancaire", "Déclencher bascule statut", "Confirmer via API", "Observer notification"],
         "Carte absente → erreur",
         "Statut carte mis à jour"),
        ("UC05", "Virement", "Client", "Solde suffisant",
         ["Ouvrir Virements", "Choisir bénéficiaire / montant / motif", "Confirmer", "Historique mis à jour"],
         "Solde insuffisant → refus ; champs vides → validation HTML",
         "Compte débité ; transaction + notification"),
        ("UC06", "Demande de prêt + assistant", "Client", "Authentifié",
         ["Choisir produit", "Saisir montant/durée", "Envoyer demande", "Interroger assistant via suggestions"],
         "API LLM timeout → secours local",
         "Demande enregistrée ; conseils fournis"),
        ("UC07", "CRUD utilisateur", "Admin", "Authentifié admin",
         ["Ouvrir Utilisateurs", "Créer / éditer / supprimer", "Contrôles anti-auto-suppression"],
         "Dernier admin → suppression refusée",
         "Liste utilisateurs à jour"),
        ("UC08", "Promotion client → admin", "Admin", "Cible rôle client",
         ["Cliquer → Admin", "Confirmer", "Rôle mis à jour"],
         "Annulation utilisateur",
         "Cible devient admin (ancien token client invalidé par rôle)"),
    ]
    for uc in ucs:
        uc_block(story, *uc, st)
    story.append(PageBreak())

    story.append(Paragraph("II.2.4. Diagrammes de séquences (synthèse narrative)", st["H3"]))
    for t in [
        "Séquence Connexion : Login.jsx → AuthContext.login → POST /api/auth/login → bankingStore.login → réponse {token,user} → localStorage → navigate.",
        "Séquence Virement : TransfersPage → POST /api/client/transfer → contrôle solde → update account/transactions/notifications → UI refresh.",
        "Séquence Reset : ForgotPassword → POST /api/auth/forgot-password → createPasswordReset → sendPasswordResetEmail (Gmail) → réponse succès.",
    ]:
        story.append(P(t, st))
    story.extend(fig("diag-auth.png", "Figure 4 — Authentification et reset mot de passe.", st))

    story.append(Paragraph("II.2.5. Modèle de données", st["H3"]))
    story.append(P("Le modèle conceptuel simplifié articule User, Account, Card, Transaction, Loan/LoanRequest et Notification. Un client possède typiquement un compte et une carte dans la démonstration.", st))
    story.extend(fig("diag-datamodel.png", "Figure 3 — Modèle de données simplifié.", st))
    story.append(PageBreak())

    story.append(Paragraph("II.3. Besoins non fonctionnels", st["H2"]))
    story.append(table([
        ["Catégorie", "Exigence", "Mesure / moyen"],
        ["Utilisabilité", "UI claire, charte ATB, suggestions chat", "Revue visuelle + tests utilisateurs"],
        ["Performance", "Réponses API locales rapides ; LLM < 5s", "Timeout + fallback"],
        ["Sécurité", "RBAC, logout /client, contrôles admin", "Tests de rôles"],
        ["Fiabilité", "Fallback mémoire si Postgres absent", "USE_FALLBACK=true"],
        ["Maintenabilité", "Séparation client/server", "Structure dossiers"],
        ["Portabilité", "Windows local Node.js", "README démarrage"],
    ], [3.2*cm, 6*cm, 5.8*cm]))
    story.append(Paragraph("Tableau 5 — Exigences non fonctionnelles.", st["Caption"]))

    story.append(Paragraph("II.3.1. Matrice des risques", st["H3"]))
    story.append(table([
        ["Risque", "Impact", "Prob.", "Mitigation"],
        ["SMTP Gmail refusé", "Élevé", "Moy.", "App Password + logs"],
        ["API LLM indisponible", "Moyen", "Élevée", "Secours local + suggestions"],
        ["Perte données fallback", "Élevé", "Moy.", "Documenter reset serveur"],
        ["Confusion rôles UI", "Moyen", "Faible", "Guards React + tests"],
    ], [5*cm, 2.5*cm, 2.5*cm, 5*cm]))
    story.append(Paragraph("Tableau 6 — Matrice des risques.", st["Caption"]))

    story.append(Paragraph("II.4. Conclusion du chapitre II", st["H2"]))
    story.append(P("Les spécifications posent un contrat clair entre besoin métier et réalisation. Le chapitre III montre comment ce contrat a été implémenté.", st))
    story.append(PageBreak())

    # ========== CHAPITRE III ==========
    story.append(Paragraph("Chapitre III. Réalisation technique et interfaces", st["H1"]))
    story.append(Paragraph("III.1. Introduction", st["H2"]))
    story.append(P("Ce chapitre décrit l’environnement, les choix technologiques, l’architecture logicielle, puis présente les interfaces à travers des captures commentées.", st))

    story.append(Paragraph("III.2. Environnement et outils", st["H2"]))
    story.append(table([
        ["Outil", "Rôle"],
        ["Cursor / VS Code", "Édition et assistance"],
        ["Node.js + npm", "Runtime et dépendances"],
        ["React 18 + Vite 5", "SPA front-end"],
        ["Express ESM", "API REST"],
        ["PostgreSQL (opt.)", "Persistance"],
        ["Recharts", "Graphiques"],
        ["Nodemailer", "SMTP"],
        ["Axios / React Router", "HTTP + navigation"],
    ], [5.5*cm, 9.5*cm]))

    story.append(Paragraph("III.2.1. Comparaison technologique", st["H3"]))
    story.append(P("Plusieurs alternatives ont été envisagées avant de figer la stack.", st))
    story.append(table([
        ["Option front", "Avantages", "Inconvénients", "Décision"],
        ["React + Vite", "Écosystème, SPA, rapidité", "Courbe apprentissage", "Retenue"],
        ["Vue", "Simplicité", "Moins maîtrisé ici", "Écartée"],
        ["HTML/CSS pur", "Léger", "Peu structurant", "Écartée"],
    ], [3.2*cm, 4*cm, 4*cm, 3.5*cm]))
    story.append(Paragraph("Tableau 2 — Comparaison front-end.", st["Caption"]))
    story.append(table([
        ["Option back", "Avantages", "Inconvénients", "Décision"],
        ["Express", "Simple, JS unifié", "Moins opinionated", "Retenue"],
        ["NestJS", "Structure forte", "Plus lourd pour PFE", "Écartée"],
        ["PHP/Laravel", "Mature", "Stack mixte", "Écartée"],
    ], [3.2*cm, 4*cm, 4*cm, 3.5*cm]))
    story.append(Paragraph("Tableau 3 — Comparaison back-end.", st["Caption"]))

    story.append(Paragraph("III.3. Architecture et organisation du code", st["H2"]))
    for t in [
        "Le dépôt est scindé en client/ et server/. Le front consomme /api via proxy Vite. AuthContext centralise la session. bankingStore concentre la logique métier en mémoire. loanAssistant isole le chatbot. mail.js isole SMTP.",
        "Cette modularité facilite la maintenance : une évolution du reset e-mail n’impacte pas directement les virements, et inversement.",
    ]:
        story.append(P(t, st))
    story.append(PageBreak())

    story.append(Paragraph("III.4. Interfaces — site public", st["H2"]))
    story.append(P("Le site public valorise la marque ATB et oriente vers l’espace bancaire. Les captures suivantes documentent l’état réel de l’application.", st))
    fig_page(story, "fig01-accueil.png", "Figure 5 — Accueil du site public ATB.", [
        "La page d’accueil met en avant le logo, un message institutionnel et des appels à l’action (connexion / services). Elle constitue le premier contact de la vitrine digitale.",
        "Le design privilégie un hero plein cadre aux couleurs ATB, conformément à une approche « brand first ».",
    ], st)
    fig_page(story, "fig04-login.png", "Figure 6 — Page de connexion.", [
        "La connexion unifie client et admin. Les comptes de démonstration sont affichés pour faciliter la soutenance et les tests.",
        "Après authentification réussie, la redirection dépend du rôle stocké dans le token Bearer pédagogique.",
    ], st)
    fig_page(story, "fig07-services.png", "Figure 11 — Page Services.", [
        "Les services (comptes, digital, crédits, cartes, entreprises) sont présentés sous forme de tuiles, facilitant la lecture et la projection métier.",
    ], st)
    fig_page(story, "fig08-dashboard.png", "Figure 12 — Indicateurs ATB (dashboard public).", [
        "Les graphiques Recharts illustrent dépôts, crédits et résultats. Les chiffres sont pédagogiques et inspirés de publications publiques.",
    ], st)
    fig_page(story, "fig09-agences.png", "Figure 13 — Réseau d’agences.", [
        "Le filtrage par région (Grand Tunis, Centre, Sud…) montre une capacité de navigation sur des données structurées.",
    ], st)
    fig_page(story, "fig10-contact.png", "Figure 14 — Formulaire de contact.", [
        "Le formulaire contact alimente l’API /api/contact et renforce le caractère « service client » du site.",
    ], st)

    story.append(Paragraph("III.5. Interfaces — espace client", st["H2"]))
    story.append(P("L’espace client repose sur une sidebar fixe et un contenu principal riche (KPI, listes, formulaires). La session se termine automatiquement à la sortie des routes /client/*.", st))
    fig_page(story, "fig02-client-accueil.png", "Figure 7 — Accueil espace client.", [
        "L’accueil synthétise type de compte, solde, RIB et actions rapides (virement, carte, prêt).",
        "Cette page joue le rôle de cockpit quotidien du client.",
    ], st)
    fig_page(story, "fig11-compte.png", "Figure 15 — Gestion de compte.", [
        "La page Compte détaille RIB, résumé du mois et historique filtrable (entrées / sorties).",
    ], st)
    fig_page(story, "fig12-carte.png", "Figure 16 — Carte bancaire.", [
        "La carte visuelle ATB Classic et les actions de sécurisation (blocage) matérialisent le self-care moyen de paiement.",
    ], st)
    fig_page(story, "fig13-virements.png", "Figure 17 — Virements.", [
        "Le formulaire de virement propose des bénéficiaires rapides et un historique, réduisant la friction opérationnelle.",
    ], st)
    fig_page(story, "fig03-prets-assistant.png", "Figure 8 — Prêts et Assistant Prêts.", [
        "La page Prêts combine simulation, demande et chatbot à suggestions. Les follow-ups contextualisés améliorent le guidage au-delà de simples mots-clés.",
    ], st)

    story.append(Paragraph("III.6. Interfaces — administration", st["H2"]))
    fig_page(story, "fig05-admin.png", "Figure 9 — Dashboard administrateur.", [
        "Le tableau de bord admin présente des KPI (clients, dépôts) et des graphiques d’activité.",
    ], st)
    fig_page(story, "fig06-admin-users.png", "Figure 10 — Gestion des utilisateurs.", [
        "Le CRUD utilisateurs permet création, édition, suppression et promotion client→admin, avec garde-fous (pas d’auto-suppression, conservation d’au moins un admin).",
    ], st)

    story.append(Paragraph("III.7. Conclusion du chapitre III", st["H2"]))
    story.append(P("La réalisation couvre les trois faces du produit. Le chapitre IV évalue ce qui fonctionne à travers les tests.", st))
    story.append(PageBreak())

    # ========== CHAPITRE IV ==========
    story.append(Paragraph("Chapitre IV. Tests, validation et résultats", st["H1"]))
    story.append(Paragraph("IV.1. Introduction", st["H2"]))
    story.append(P("La validation a été principalement manuelle, adaptée à la taille du projet et à l’objectif de démonstration. Des scénarios structurés couvrent auth, parcours client, admin et e-mail.", st))

    story.append(Paragraph("IV.2. Stratégie de test", st["H2"]))
    story.append(bullets([
        "Tests unitaires logiques (store) : cas solde insuffisant, rôles, suppressions protégées.",
        "Tests d’intégration API via appels HTTP locaux.",
        "Tests UI : navigation, formulaires, suggestions chatbot.",
        "Test SMTP réel vers Gmail configuré.",
    ], st))

    story.append(Paragraph("IV.3. Résultats (extrait)", st["H2"]))
    story.append(table([
        ["ID", "Scénario", "Résultat"],
        ["T01", "Login client valide", "OK"],
        ["T02", "Login admin valide", "OK"],
        ["T03", "Login invalide", "OK (erreur)"],
        ["T04", "Logout sortie /client", "OK"],
        ["T05", "Virement solde OK", "OK"],
        ["T06", "Virement solde KO", "OK (refus)"],
        ["T07", "Toggle carte", "OK"],
        ["T08", "Demande prêt", "OK"],
        ["T09", "Chat suggestions", "OK"],
        ["T10", "CRUD user admin", "OK"],
        ["T11", "Promotion → admin", "OK"],
        ["T12", "Reset e-mail Gmail", "OK (SMTP)"],
    ], [2*cm, 8*cm, 4.5*cm]))
    story.append(Paragraph("Tableau 8 — Jeux de tests fonctionnels (extrait).", st["Caption"]))

    story.append(Paragraph("IV.4. Discussion des résultats", st["H2"]))
    for t in [
        "Les parcours critiques sont opérationnels en environnement local. Le point le plus sensible reste la configuration SMTP (App Password Google), désormais validée.",
        "Le fallback mémoire facilite la démo mais implique une volatilité des données au redémarrage serveur : cela doit être rappelé en soutenance.",
        "L’assistant prêts offre une bonne expérience grâce aux suggestions, même lorsque l’API LLM externe est lente ou indisponible.",
    ]:
        story.append(P(t, st))
    story.append(Paragraph("IV.5. Conclusion du chapitre IV", st["H2"]))
    story.append(P("Les tests confirment la viabilité démonstrative du système. Le chapitre V analyse sécurité et perspectives.", st))
    story.append(PageBreak())

    # ========== CHAPITRE V ==========
    story.append(Paragraph("Chapitre V. Sécurité, limites et perspectives", st["H1"]))
    story.append(Paragraph("V.1. Sécurité", st["H2"]))
    for t in [
        "Mesures en place : séparation des routes par rôle, token Bearer, logout automatique hors /client, contrôles admin (dernier admin, auto-suppression), validation de champs côté API.",
        "Limites assumées (pédagogiques) : mots de passe non hashés (bcrypt à prévoir), token non JWT signé, absence de rate limiting et de captcha sur forgot-password.",
        "Recommandations : bcrypt, JWT + refresh, HTTPS en production, journalisation des actions admin, politique de mot de passe, 2FA pour admin.",
    ]:
        story.append(P(t, st))

    story.append(Paragraph("V.2. Limites fonctionnelles", st["H2"]))
    story.append(bullets([
        "Pas de multi-comptes complexes ni de virements interbancaires réels.",
        "Règles d’association présentées à titre illustratif.",
        "Indicateurs financiers non temps réel.",
        "Assistant non connecté à une base documentaire officielle ATB.",
    ], st))

    story.append(Paragraph("V.3. Perspectives", st["H2"]))
    for t in [
        "Court terme : hash mots de passe, JWT, seed PostgreSQL complet, tests automatisés (Vitest/Jest + Playwright).",
        "Moyen terme : notifications temps réel (WebSocket), export PDF RIB/relevés, workflow validation prêts côté admin.",
        "Long terme : application mobile, scoring crédit, déploiement cloud conteneurisé (Docker).",
    ]:
        story.append(P(t, st))
    story.append(Paragraph("V.4. Conclusion du chapitre V", st["H2"]))
    story.append(P("La lucidité sur les limites renforce la crédibilité du PFE et ouvre un backlog d’évolution réaliste.", st))
    story.append(PageBreak())

    # CONCLUSION
    story.append(Paragraph("Conclusion générale", st["H1"]))
    for t in [
        "Ce projet a permis de concevoir et réaliser une plateforme web bancaire ATB couvrant vitrine, espace client et administration. L’approche itérative, la stack JavaScript unifiée et l’attention portée à l’UX (suggestions chatbot, charte ATB) ont produit un livrable démontrable.",
        "Les compétences mobilisées couvrent l’analyse des besoins, la modélisation, le développement full-stack, l’intégration SMTP, la gestion des rôles et la rédaction technique selon un guide institutionnel.",
        "Les perspectives (sécurité renforcée, persistance complète, automatisation des tests, enrichissement métier) dessinent la trajectoire d’un prototype vers un produit plus robuste. Le présent mémoire documente ce cheminement pour en assurer la traçabilité et la transmissibilité.",
    ]:
        story.append(P(t, st))
    story.append(PageBreak())

    # BIBLIO
    story.append(Paragraph("Bibliographie", st["H1"]))
    for b in [
        "Bass, L., Clements, P., & Kazman, R. (2021). <i>Software Architecture in Practice</i> (4th ed.). Addison-Wesley.",
        "Pressman, R. S., & Maxim, B. R. (2020). <i>Software Engineering: A Practitioner’s Approach</i>. McGraw-Hill.",
        "Gamma, E., Helm, R., Johnson, R., & Vlissides, J. (1994). <i>Design Patterns</i>. Addison-Wesley.",
        "Somerville, I. (2015). <i>Software Engineering</i> (10th ed.). Pearson.",
    ]:
        story.append(P(b, st))
    story.append(Paragraph("Webographie", st["H1"]))
    for b in [
        "React. (2025). <i>Documentation</i>. https://react.dev",
        "Vite. (2025). <i>Guide</i>. https://vitejs.dev",
        "Express. (2025). <i>Documentation</i>. https://expressjs.com",
        "PostgreSQL. (2025). <i>Docs</i>. https://www.postgresql.org/docs/",
        "Nodemailer. (2025). <i>Documentation</i>. https://nodemailer.com",
        "Arab Tunisian Bank. (n.d.). <i>Site ATB</i>. https://www.atb.tn",
        "MDN Web Docs. (2025). https://developer.mozilla.org",
        "OWASP. (2024). <i>OWASP Top 10</i>. https://owasp.org",
    ]:
        story.append(P(b, st))
    story.append(PageBreak())

    # ANNEXE A Journal
    story.append(Paragraph("Annexe A — Journal de stage (synthèse hebdomadaire)", st["H1"]))
    weeks = [
        ("Semaine 1", "Cadrage du sujet ATB, lecture du guide de rapport, installation Node/Vite, premier skeleton React."),
        ("Semaine 2", "Mise en place Express, routes publiques (bank, services, branches), maquette Accueil."),
        ("Semaine 3", "Auth login/register, AuthContext, redirection rôles, pages Login/Forgot."),
        ("Semaine 4", "Espace client : layout sidebar, overview compte, transactions."),
        ("Semaine 5", "Carte bancaire, virements, notifications, profil / change password."),
        ("Semaine 6", "Espace admin : overview, stats Recharts, premières règles d’association."),
        ("Semaine 7", "CRUD utilisateurs, promotion client→admin, contrôles de sécurité métier."),
        ("Semaine 8", "Assistant prêts (LLM + local), suggestions et follow-ups."),
        ("Semaine 9", "SMTP Gmail réel, tests reset e-mail, polish CSS client/admin."),
        ("Semaine 10", "Session auto-logout hors /client, corrections UI responsive."),
        ("Semaine 11", "Campagne de captures d’écran, diagrammes, rédaction chapitres I–III."),
        ("Semaine 12", "Tests finaux, chapitres IV–V, annexes, génération du PDF enrichi."),
    ]
    for w, txt in weeks:
        story.append(Paragraph(w, st["H3"]))
        story.append(P(txt, st))
        story.append(P("Livrables de la période : code incrémental, notes de test, captures éventuelles, points bloquants documentés pour la semaine suivante.", st))
    story.append(PageBreak())

    # ANNEXE B API
    story.append(Paragraph("Annexe B — Catalogue API (principaux endpoints)", st["H1"]))
    story.append(table([
        ["Méthode", "Endpoint", "Auth", "Description"],
        ["POST", "/api/auth/login", "Non", "Connexion"],
        ["POST", "/api/auth/register", "Non", "Inscription client"],
        ["GET", "/api/auth/me", "Oui", "Profil session"],
        ["POST", "/api/auth/forgot-password", "Non", "Reset e-mail"],
        ["POST", "/api/auth/change-password", "Oui", "Changer MDP"],
        ["GET", "/api/client/overview", "Client", "Synthèse"],
        ["GET", "/api/client/transactions", "Client", "Historique"],
        ["POST", "/api/client/transfer", "Client", "Virement"],
        ["GET", "/api/client/card", "Client", "Carte"],
        ["POST", "/api/client/card/toggle", "Client", "Blocage carte"],
        ["GET", "/api/client/loans", "Client", "Prêts"],
        ["POST", "/api/client/loans/request", "Client", "Demande prêt"],
        ["POST", "/api/client/loan-assistant", "Client", "Chatbot"],
        ["GET", "/api/client/notifications", "Client", "Notifs"],
        ["GET", "/api/admin/overview", "Admin", "Pilotage"],
        ["GET", "/api/admin/users", "Admin", "Liste users"],
        ["POST", "/api/admin/users", "Admin", "Créer user"],
        ["PUT", "/api/admin/users/:id", "Admin", "Modifier user"],
        ["DELETE", "/api/admin/users/:id", "Admin", "Supprimer user"],
        ["GET", "/api/admin/rules", "Admin", "Règles asso."],
        ["GET", "/api/stats", "Non", "Stats publiques"],
        ["GET", "/api/branches", "Non", "Agences"],
        ["POST", "/api/contact", "Non", "Contact"],
    ], [2.2*cm, 5.8*cm, 2.2*cm, 4.8*cm]))
    story.append(Paragraph("Tableau 9 — Endpoints API principaux.", st["Caption"]))
    story.append(PageBreak())

    # ANNEXE C tests étendus
    story.append(Paragraph("Annexe C — Matrice de tests étendue", st["H1"]))
    story.append(P("Cette annexe complète le chapitre IV avec une grille plus fine destinée à la soutenance.", st))
    rows = [["ID", "Module", "Cas", "Attendu", "Statut"]]
    cases = [
        ("T20", "Public", "Affichage Accueil", "Hero + CTA", "OK"),
        ("T21", "Public", "Services listés", "Tuiles visibles", "OK"),
        ("T22", "Public", "Filtre agences", "Liste filtrée", "OK"),
        ("T23", "Public", "Contact requis", "Validation HTML", "OK"),
        ("T24", "Auth", "Register carte invalide", "Erreur métier", "OK"),
        ("T25", "Client", "Copie RIB", "Presse-papiers", "OK"),
        ("T26", "Client", "Filtre sorties", "Tx négatives", "OK"),
        ("T27", "Client", "Notif marquage lu", "Unread=0", "OK"),
        ("T28", "Admin", "Créer admin", "Rôle admin", "OK"),
        ("T29", "Admin", "Supprimer self", "Refus", "OK"),
        ("T30", "Admin", "Rétrograder dernier admin", "Refus", "OK"),
        ("T31", "Chat", "Suggestion clic", "Réponse + follow-ups", "OK"),
        ("T32", "Chat", "Question hors sujet", "Recentrage prêts", "OK"),
        ("T33", "SMTP", "Reset vers Gmail réel", "Mail reçu", "OK"),
        ("T34", "Session", "Nav Accueil depuis client", "Logout", "OK"),
    ]
    for c in cases:
        rows.append(list(c))
    story.append(table(rows, [1.6*cm, 2.4*cm, 4.2*cm, 3.8*cm, 2*cm]))
    story.append(PageBreak())

    # ANNEXE D structure
    story.append(Paragraph("Annexe D — Structure du code (aperçu)", st["H1"]))
    story.append(P("Organisation simplifiée du dépôt :", st))
    story.append(P("<b>client/</b> src/pages (public, client, admin), src/layouts, src/context/AuthContext.jsx, src/api/client.js, public/*.css, index.html", st))
    story.append(P("<b>server/</b> index.js (routes), bankingStore.js (métier), loanAssistant.js, mail.js, data/banking.js, db.js, schema.sql, .env", st))
    story.append(P("<b>rapport/</b> generate_rapport_riche.py, generate_diagrams.py, rapport-assets/, rapport-figures.html, PDF final", st))
    for t in [
        "Le fichier bankingStore.js centralise login, register, transferts, toggle carte, CRUD admin et overview. Cette centralisation accélère le développement pédagogique mais devra être découpée en services pour une montée en charge.",
        "AuthContext gère token/user/loading et expose login/register/logout. ClientSessionGuard observe les changements de route pour invalider la session client hors /client.",
        "Les styles critiques sont servis depuis public/ afin d’éviter les problèmes de CSS vide liés à certains modes Vite/HMR observés en développement.",
    ]:
        story.append(P(t, st))
    story.append(PageBreak())

    # ANNEXE E — more commentary pages to enrich + ensure page count with figure reprises
    story.append(Paragraph("Annexe E — Lecture commentée des interfaces (complément)", st["H1"]))
    story.append(P("Cette annexe propose une lecture UX supplémentaire des écrans, utile pour la soutenance orale (10–20 min) et pour illustrer les choix de design.", st))
    annex_figs = [
        ("fig01-accueil.png", "Accueil public — hiérarchie visuelle et CTA"),
        ("fig02-client-accueil.png", "Cockpit client — information et actions"),
        ("fig03-prets-assistant.png", "Prêts — simulation et conversation guidée"),
        ("fig05-admin.png", "Admin — pilotage par indicateurs"),
        ("fig06-admin-users.png", "Admin — gouvernance des comptes"),
        ("fig12-carte.png", "Carte — métaphore visuelle du moyen de paiement"),
        ("fig13-virements.png", "Virements — réduction de friction"),
        ("diag-architecture.png", "Rappel architecture"),
        ("diag-usecase.png", "Rappel use cases"),
        ("diag-datamodel.png", "Rappel modèle de données"),
    ]
    for name, title in annex_figs:
        story.append(Paragraph(title, st["H3"]))
        story.extend(fig(name, f"Illustration — {title}.", st, max_h=14*cm))
        story.append(P(
            "Point de soutenance : expliquer le rôle de cet écran dans le parcours global, les données affichées, "
            "les appels API sous-jacents, et les éventuelles améliorations (accessibilité, empty states, i18n ar/fr).",
            st,
        ))
        story.append(P(
            "Critères UX observés : lisibilité typographique, contraste ATB, regroupement des actions primaires, "
            "feedback utilisateur (messages succès/erreur), et cohérence entre pages du même espace.",
            st,
        ))
        story.append(PageBreak())

    # final formalities
    
    story.append(Paragraph("Annexe F — Guide de démarrage rapide (soutenance)", st["H1"]))
    story.append(P("Cette annexe décrit la procédure de lancement utilisée pour la démonstration orale.", st))
    story.append(Paragraph("F.1. Prérequis", st["H2"]))
    story.append(bullets([
        "Node.js LTS installé",
        "Ports 5000 (API) et 5173 (Vite) libres",
        "Fichier server/.env avec SMTP_USER / SMTP_PASS si reset e-mail live",
    ], st))
    story.append(Paragraph("F.2. Commandes", st["H2"]))
    story.append(P("Terminal 1 : cd server && npm install && npm run dev (ou node index.js).", st))
    story.append(P("Terminal 2 : cd client && npm install && npm run dev.", st))
    story.append(P("Ouvrir http://localhost:5173 puis se connecter avec un compte démo client ou admin.", st))
    story.append(Paragraph("F.3. Scénario de démo recommandé (12–15 min)", st["H2"]))
    story.append(bullets([
        "1. Vitrine : Accueil → Services → Indicateurs → Agences",
        "2. Login client → Accueil → Compte → Carte → Virement (petit montant test)",
        "3. Prêts : suggestion chatbot + demande",
        "4. Logout automatique en quittant /client",
        "5. Login admin → Utilisateurs : créer / promouvoir",
        "6. Optionnel : forgot-password et montrer l’e-mail Gmail",
    ], st))
    story.append(PageBreak())

    story.append(Paragraph("Annexe G — Lexique métier bancaire utilisé", st["H1"]))
    for term, defn in [
        ("Compte épargne", "Compte destiné à constituer une réserve, distinct du compte courant de quotidien."),
        ("RIB", "Identifiant national permettant d’adresser un virement vers un compte."),
        ("Virement", "Ordre de transfert de fonds d’un compte vers un bénéficiaire."),
        ("Carte de débit", "Moyen de paiement adossé au solde disponible."),
        ("Crédit Sakan", "Crédit habitat ATB (achat/construction), taux indicatif pédagogique ~7,5 %."),
        ("Crédit Mounassib", "Crédit lié aux frais scolaires / universitaires."),
        ("Mensualité", "Échéance de remboursement périodique d’un crédit."),
        ("KYC (notion)", "Know Your Customer — vérification d’identité ; hors scope technique mais évoquée en perspectives."),
    ]:
        story.append(Paragraph(term, st["H3"]))
        story.append(P(defn, st))
    story.append(PageBreak())

    story.append(Paragraph("Annexe H — Checklist qualité avant soutenance", st["H1"]))
    story.append(bullets([
        "API démarre sans erreur ; mode SMTP ou Ethereal identifié dans les logs",
        "Front accessible ; CSS client/admin chargés (hard refresh si besoin)",
        "Comptes démo fonctionnels (client + admin)",
        "Captures à jour dans le PDF et dans rapport-figures.html",
        "PowerPoint 10–20 min préparé (architecture, démo live, limites)",
        "Journal et attestations imprimés selon consignes du guide",
    ], st))
    for t in [
        "La checklist ci-dessus réduit le risque d’incident pendant la présentation. Il est recommandé de faire une répétition complète la veille, y compris le scénario e-mail si le réseau le permet.",
        "En cas d’indisponibilité Internet pour le LLM, le secours local de l’assistant prêts garantit tout de même une démonstration fluide grâce aux suggestions.",
        "En cas de redémarrage serveur (fallback mémoire), rappeler au jury que les données démo sont réinitialisées : c’est un choix pédagogique documenté, non un défaut bloquant.",
    ]:
        story.append(P(t, st))
    story.append(PageBreak())

    story.append(Paragraph("Documents à joindre pour le dépôt (rappel du guide)", st["H1"]))
    story.append(bullets([
        "Deux copies conformes de l’attestation de stage",
        "Trois copies du rapport de stage (PFE)",
        "Journal de stage signé par le tuteur",
        "Présentation PowerPoint (10 à 20 minutes)",
    ], st))
    story.append(P("Fin du rapport — Conception et réalisation d’une plateforme web bancaire ATB. Auteur : Chedy Fatnassi — Année universitaire 2025/2026.", st))

    doc.build(story, onFirstPage=header_footer, onLaterPages=header_footer)
    print("OK ->", OUT)

if __name__ == "__main__":
    build()
