# -*- coding: utf-8 -*-
"""Génère le rapport PFE ATB selon le guide de stage."""
from pathlib import Path
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_LEFT, TA_RIGHT
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    PageBreak,
    Table,
    TableStyle,
    ListFlowable,
    ListItem,
    KeepTogether,
    Image,
)
from reportlab.lib import colors

ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / "rapport-assets"
OUT = ROOT / "Rapport_PFE_ATB_Chedy_Fatnassi_v2.pdf"
TITLE = "Conception et réalisation d’une plateforme web bancaire ATB : site institutionnel, espace client et tableau de bord administrateur"
YEAR = "2025 / 2026"
AUTHOR = "Chedy Fatnassi"
SUPERVISOR = "Encadrant pédagogique"
ORG = "Arab Tunisian Bank (ATB) — projet pédagogique"


def make_styles():
    styles = getSampleStyleSheet()
    styles.add(
        ParagraphStyle(
            name="CoverTitle",
            fontName="Times-Bold",
            fontSize=16,
            leading=22,
            alignment=TA_CENTER,
            spaceAfter=18,
        )
    )
    styles.add(
        ParagraphStyle(
            name="CoverSub",
            fontName="Times-Roman",
            fontSize=12,
            leading=18,
            alignment=TA_CENTER,
            spaceAfter=8,
        )
    )
    styles.add(
        ParagraphStyle(
            name="H1",
            fontName="Times-Bold",
            fontSize=16,
            leading=22,
            spaceBefore=12,
            spaceAfter=12,
            alignment=TA_LEFT,
        )
    )
    styles.add(
        ParagraphStyle(
            name="H2",
            fontName="Times-Bold",
            fontSize=14,
            leading=20,
            spaceBefore=10,
            spaceAfter=8,
        )
    )
    styles.add(
        ParagraphStyle(
            name="H3",
            fontName="Times-Bold",
            fontSize=12,
            leading=18,
            spaceBefore=8,
            spaceAfter=6,
        )
    )
    styles.add(
        ParagraphStyle(
            name="Body",
            fontName="Times-Roman",
            fontSize=12,
            leading=18,  # ~1.5 interligne
            alignment=TA_JUSTIFY,
            spaceAfter=8,
        )
    )
    styles.add(
        ParagraphStyle(
            name="BodyCenter",
            fontName="Times-Roman",
            fontSize=12,
            leading=18,
            alignment=TA_CENTER,
            spaceAfter=8,
        )
    )
    styles.add(
        ParagraphStyle(
            name="Caption",
            fontName="Times-Italic",
            fontSize=10,
            leading=14,
            alignment=TA_CENTER,
            spaceBefore=4,
            spaceAfter=12,
        )
    )
    styles.add(
        ParagraphStyle(
            name="TOC",
            fontName="Times-Roman",
            fontSize=12,
            leading=18,
            spaceAfter=4,
        )
    )
    styles.add(
        ParagraphStyle(
            name="HeaderTiny",
            fontName="Times-Roman",
            fontSize=9,
            leading=11,
        )
    )
    styles.add(
        ParagraphStyle(
            name="FooterTiny",
            fontName="Times-Roman",
            fontSize=9,
            leading=11,
            alignment=TA_CENTER,
        )
    )
    styles.add(
        ParagraphStyle(
            name="BulletBody",
            fontName="Times-Roman",
            fontSize=12,
            leading=18,
            alignment=TA_JUSTIFY,
        )
    )
    return styles


def header_footer(canvas, doc):
    canvas.saveState()
    page = canvas.getPageNumber()
    if page > 1:
        canvas.setFont("Times-Roman", 9)
        canvas.drawString(3.5 * cm, A4[1] - 1.5 * cm, TITLE[:55] + ("…" if len(TITLE) > 55 else ""))
        canvas.drawRightString(A4[0] - 2 * cm, A4[1] - 1.5 * cm, YEAR)
        canvas.drawCentredString(A4[0] / 2, 1.2 * cm, str(page))
    canvas.restoreState()


def bullets(items, styles):
    flow = []
    for it in items:
        flow.append(
            ListItem(Paragraph(it, styles["BulletBody"]), leftIndent=12, bulletColor=colors.black)
        )
    return ListFlowable(flow, bulletType="bullet", start="•", leftIndent=18, spaceAfter=8)


def fig(path_name, caption, styles, width=15.5 * cm):
    path = ASSETS / path_name
    if not path.exists():
        return [Paragraph(f"<i>[Image manquante : {path_name}]</i>", styles["Caption"])]
    img = Image(str(path), width=width, height=width * 0.58)
    img.hAlign = "CENTER"
    # keep aspect roughly for tall screenshots
    try:
        from PIL import Image as PILImage

        with PILImage.open(path) as im:
            w, h = im.size
            aspect = h / float(w)
            img.drawHeight = width * aspect
            img.drawWidth = width
            if img.drawHeight > 18 * cm:
                scale = (18 * cm) / img.drawHeight
                img.drawHeight *= scale
                img.drawWidth *= scale
    except Exception:
        pass
    return [Spacer(1, 0.25 * cm), img, Paragraph(caption, styles["Caption"])]


def simple_table(data, col_widths=None):
    t = Table(data, colWidths=col_widths, hAlign="LEFT")
    t.setStyle(
        TableStyle(
            [
                ("FONTNAME", (0, 0), (-1, 0), "Times-Bold"),
                ("FONTNAME", (0, 1), (-1, -1), "Times-Roman"),
                ("FONTSIZE", (0, 0), (-1, -1), 10),
                ("BACKGROUND", (0, 0), (-1, 0), colors.Color(0, 0.19, 0.30)),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.grey),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    return t


def build():
    styles = make_styles()
    doc = SimpleDocTemplate(
        str(OUT),
        pagesize=A4,
        leftMargin=3.5 * cm,
        rightMargin=2 * cm,
        topMargin=2.5 * cm,
        bottomMargin=2.5 * cm,
        title=TITLE,
        author=AUTHOR,
    )
    story = []

    # ---------- PAGE DE GARDE ----------
    story.append(Spacer(1, 1.2 * cm))
    story.append(Paragraph("MINISTÈRE DE LA FORMATION PROFESSIONNELLE ET DE L’EMPLOI", styles["CoverSub"]))
    story.append(Paragraph("وزارة التكوين المهني والتشغيل", styles["CoverSub"]))
    story.append(Spacer(1, 0.8 * cm))
    story.append(Paragraph("Nature du rapport : <b>Rapport de stage &amp; Mémoire de Fin d’Études</b>", styles["CoverSub"]))
    story.append(Spacer(1, 1.2 * cm))
    story.append(Paragraph(TITLE, styles["CoverTitle"]))
    story.append(Spacer(1, 0.6 * cm))
    story.append(Paragraph(f"<b>Organisme d’accueil :</b> {ORG}", styles["CoverSub"]))
    story.append(Paragraph(f"<b>Année universitaire :</b> {YEAR}", styles["CoverSub"]))
    story.append(Spacer(1, 1.5 * cm))
    story.append(
        Paragraph(
            f"<b>Réalisé par :</b> {AUTHOR}<br/><b>Dirigé par :</b> {SUPERVISOR}",
            styles["CoverSub"],
        )
    )
    story.append(PageBreak())

    # ---------- RESUME ----------
    story.append(Paragraph("Résumé", styles["H1"]))
    story.append(
        Paragraph(
            "Ce projet de fin d’études porte sur la conception et la réalisation d’une plateforme web "
            "dédiée à l’Arab Tunisian Bank (ATB). La solution combine un site institutionnel public "
            "(présentation de la banque, services, agences, statistiques illustratives), un espace client "
            "sécurisé (compte, carte, virements, prêts, notifications, profil) et un tableau de bord "
            "administrateur (gestion des utilisateurs, règles d’association, indicateurs). "
            "L’architecture retenue repose sur React/Vite côté front-end, Node.js/Express côté back-end, "
            "avec PostgreSQL et un mode de secours en mémoire. Des fonctionnalités transverses "
            "(authentification, réinitialisation de mot de passe par e-mail Gmail, assistant prêts) "
            "complètent l’offre pour illustrer un parcours bancaire numérique cohérent.",
            styles["Body"],
        )
    )
    story.append(Paragraph("<b>MOTS CLÉS :</b> ATB / banque en ligne / React / Express / espace client / administration / PFE", styles["Body"]))
    story.append(Spacer(1, 0.6 * cm))
    story.append(Paragraph("Abstract", styles["H1"]))
    story.append(
        Paragraph(
            "This end-of-studies project focuses on designing and implementing a web platform for Arab "
            "Tunisian Bank (ATB). The solution combines a public institutional website, a secure client "
            "banking space, and an administrator dashboard. The stack uses React/Vite, Node.js/Express, "
            "and PostgreSQL with an in-memory fallback. Cross-cutting features include authentication, "
            "Gmail-based password reset, and a loan assistant chatbot.",
            styles["Body"],
        )
    )
    story.append(Paragraph("<b>KEY-WORDS :</b> ATB / online banking / React / Express / client space / administration / graduation project", styles["Body"]))
    story.append(PageBreak())

    # ---------- DEDICACES ----------
    story.append(Paragraph("Dédicaces", styles["H1"]))
    story.append(
        Paragraph(
            "Je dédie ce travail à ma famille, pour son soutien constant, à mes amis pour leurs encouragements, "
            "ainsi qu’à toutes les personnes qui ont contribué, de près ou de loin, à la réussite de ce projet "
            "de fin d’études.",
            styles["Body"],
        )
    )
    story.append(PageBreak())

    # ---------- REMERCIEMENTS ----------
    story.append(Paragraph("Remerciements", styles["H1"]))
    story.append(
        Paragraph(
            "Je tiens à remercier sincèrement mon encadrant pédagogique pour ses conseils et son suivi "
            "tout au long de ce projet. Mes remerciements s’adressent également à l’équipe pédagogique "
            "de mon établissement de formation pour la qualité de l’enseignement reçu, ainsi qu’à toutes "
            "les personnes ayant accepté de tester la plateforme et de partager leurs retours. "
            "Enfin, je remercie ma famille pour sa patience et son soutien moral durant la réalisation "
            "de ce mémoire.",
            styles["Body"],
        )
    )
    story.append(PageBreak())

    # ---------- TOC ----------
    story.append(Paragraph("Table des matières", styles["H1"]))
    toc_items = [
        "Dédicaces ................................................................................................ 3",
        "Remerciements ......................................................................................... 4",
        "Table des matières .................................................................................... 5",
        "Glossaire .................................................................................................. 6",
        "Table des figures ..................................................................................... 7",
        "Introduction générale .............................................................................. 8",
        "Chapitre I. Présentation générale du projet ............................................. 9",
        "    I.1. Introduction .................................................................................... 9",
        "    I.2. Présentation de l’organisme d’accueil ............................................. 9",
        "    I.3. Contexte du projet (étude et critique de l’existant) ....................... 10",
        "    I.4. Solution proposée ......................................................................... 11",
        "    I.5. Méthodologie ................................................................................ 11",
        "    I.6. Planification du projet ................................................................... 12",
        "    I.7. Conclusion .................................................................................... 12",
        "Chapitre II. Analyse des besoins et spécifications ................................. 13",
        "    II.1. Introduction ................................................................................. 13",
        "    II.2. Spécification des besoins fonctionnels ........................................ 13",
        "    II.3. Spécification des besoins non fonctionnels ................................. 15",
        "    II.4. Conclusion ................................................................................... 16",
        "Chapitre III. Réalisation ......................................................................... 17",
        "    III.1. Introduction ................................................................................ 17",
        "    III.2. Environnement de développement et outils ............................... 17",
        "    III.3. Architecture et base de données ................................................. 18",
        "    III.4. Les interfaces ............................................................................. 19",
        "    III.5. Conclusion ................................................................................. 20",
        "Conclusion générale ................................................................................ 21",
        "Bibliographie .......................................................................................... 22",
        "Annexes .................................................................................................. 23",
    ]
    for line in toc_items:
        story.append(Paragraph(line.replace(" ", "&nbsp;").replace("&nbsp;&nbsp;", "  ") if False else line, styles["TOC"]))
    story.append(PageBreak())

    # ---------- GLOSSAIRE ----------
    story.append(Paragraph("Glossaire", styles["H1"]))
    story.append(Paragraph("Liste des abréviations (ordre alphabétique) :", styles["Body"]))
    gloss = [
        ["Abréviation", "Signification"],
        ["API", "Application Programming Interface"],
        ["ATB", "Arab Tunisian Bank"],
        ["CRUD", "Create, Read, Update, Delete"],
        ["CSS", "Cascading Style Sheets"],
        ["HTTP", "HyperText Transfer Protocol"],
        ["JWT*", "Jeton d’authentification (ici token Bearer simplifié)"],
        ["PFE", "Projet / Mémoire de Fin d’Études"],
        ["RIB", "Relevé d’Identité Bancaire"],
        ["SMTP", "Simple Mail Transfer Protocol"],
        ["SPA", "Single Page Application"],
        ["SQL", "Structured Query Language"],
        ["UI", "User Interface"],
        ["UML", "Unified Modeling Language"],
    ]
    story.append(simple_table(gloss, [3.5 * cm, 11 * cm]))
    story.append(Paragraph("* Le projet utilise un token Bearer de type atb-role-id à des fins pédagogiques.", styles["Caption"]))
    story.append(PageBreak())

    # ---------- TABLE FIGURES ----------
    story.append(Paragraph("Table des figures", styles["H1"]))
    story.append(
        Paragraph(
            "Les figures doivent être claires et lisibles. Toutes les figures portent une légende "
            "séquentielle (Figure x). Le corps du texte y fait référence.",
            styles["Body"],
        )
    )
    figs = [
        "Figure 1 — Architecture logique de la plateforme ATB",
        "Figure 2 — Cas d’utilisation global (vue synthétique)",
        "Figure 3 — Modèle de données simplifié",
        "Figure 4 — Authentification et reset mot de passe",
        "Figure 5 — Accueil site public ATB (capture)",
        "Figure 6 — Page de connexion (capture)",
        "Figure 7 — Espace client — accueil (capture)",
        "Figure 8 — Prêts et Assistant Prêts (capture)",
        "Figure 9 — Dashboard administrateur (capture)",
        "Figure 10 — Gestion des utilisateurs admin (capture)",
    ]
    for f in figs:
        story.append(Paragraph(f, styles["TOC"]))
    story.append(
        Paragraph(
            "Une galerie web des captures est aussi disponible : fichier <b>rapport-figures.html</b> "
            "dans le dossier du projet (ouvrir dans le navigateur).",
            styles["Body"],
        )
    )
    story.append(PageBreak())

    # ---------- INTRO ----------
    story.append(Paragraph("Introduction générale", styles["H1"]))
    story.append(
        Paragraph(
            "La digitalisation des services bancaires transforme la relation entre la banque et ses clients. "
            "Les usagers attendent désormais un accès permanent à leurs comptes, des opérations simples "
            "(virements, suivi de carte, demandes de prêt) et une expérience cohérente sur le web. "
            "Dans ce contexte, le présent rapport documente la conception et le développement d’une "
            "plateforme web inspirée de l’Arab Tunisian Bank (ATB), destinée à illustrer un écosystème "
            "bancaire numérique complet : vitrine institutionnelle, espace client et administration.",
            styles["Body"],
        )
    )
    story.append(
        Paragraph(
            "La mission confiée consiste à analyser l’existant, spécifier les besoins, puis réaliser une "
            "application web fonctionnelle avec authentification, gestion de compte, opérations bancaires "
            "courantes, assistant prêts et outils d’administration (gestion des utilisateurs, indicateurs, "
            "règles d’association).",
            styles["Body"],
        )
    )
    story.append(
        Paragraph(
            "Le rapport s’organise comme suit. Le <b>chapitre I</b> présente l’organisme, le contexte et la "
            "solution proposée. Le <b>chapitre II</b> détaille l’analyse des besoins fonctionnels et non "
            "fonctionnels. Le <b>chapitre III</b> décrit la réalisation technique (outils, architecture, "
            "interfaces). Une conclusion générale synthétise les apports et ouvre des perspectives.",
            styles["Body"],
        )
    )
    story.append(PageBreak())

    # ---------- CHAPITRE I ----------
    story.append(Paragraph("Chapitre I. Présentation générale du projet", styles["H1"]))
    story.append(Paragraph("I.1. Introduction", styles["H2"]))
    story.append(
        Paragraph(
            "Ce chapitre situe le projet dans son environnement organisationnel et technique. Il présente "
            "l’organisme de référence, le constat sur l’existant, la problématique, les objectifs, la "
            "solution retenue, la méthodologie et une planification synthétique.",
            styles["Body"],
        )
    )

    story.append(Paragraph("I.2. Présentation de l’organisme d’accueil", styles["H2"]))
    story.append(
        Paragraph(
            "L’Arab Tunisian Bank (ATB) est une banque tunisienne offrant des services aux particuliers "
            "et aux entreprises : comptes, moyens de paiement, crédits et réseau d’agences. Dans le cadre "
            "de ce PFE, ATB constitue le référentiel métier et d’identité visuelle (couleurs, logo, "
            "libellés de produits tels que Crédit Sakan ou Crédit Mounassib). Le projet est réalisé dans "
            "une optique pédagogique : démontrer la capacité à concevoir une solution bancaire web "
            "alignée sur les attentes d’un établissement financier, sans prétendre remplacer les systèmes "
            "de production de la banque.",
            styles["Body"],
        )
    )
    story.append(
        Paragraph(
            "Les orientations retenues pour le projet sont : moderniser l’accès digital aux services, "
            "renforcer l’autonomie du client, et fournir à l’administrateur des outils de pilotage "
            "(utilisateurs, activité, règles d’association). À court terme, l’objectif est une maquette "
            "fonctionnelle complète ; à moyen terme, la solution peut évoluer vers une intégration "
            "PostgreSQL complète, des notifications push et une sécurisation renforcée.",
            styles["Body"],
        )
    )

    story.append(Paragraph("I.3. Contexte du projet (étude et critique de l’existant)", styles["H2"]))
    story.append(Paragraph("I.3.1. Situation actuelle", styles["H3"]))
    story.append(
        Paragraph(
            "De nombreuses banques disposent de sites institutionnels et d’applications mobiles, mais "
            "les démonstrations pédagogiques peinent souvent à couvrir à la fois la communication, le "
            "parcours client et l’administration. L’existant observé pour ce projet partait d’un besoin "
            "de plateforme unifiée : pages publiques, authentification, espaces métier distincts client/"
            "admin, et fonctions bancaires réalistes (RIB, carte, virements, prêts).",
            styles["Body"],
        )
    )
    story.append(Paragraph("I.3.2. Problématique", styles["H3"]))
    story.append(
        Paragraph(
            "Comment concevoir et réaliser une plateforme web bancaire cohérente, sécurisée au niveau "
            "démonstration, et utilisable pour présenter un parcours client complet ainsi qu’un back-office "
            "d’administration, en s’appuyant sur des technologies web modernes accessibles en formation ?",
            styles["Body"],
        )
    )
    story.append(Paragraph("I.3.3. Objectifs", styles["H3"]))
    story.append(
        bullets(
            [
                "Livrer un site public ATB (accueil, services, agences, contact, statistiques).",
                "Implémenter un espace client (compte, carte, virements, prêts, notifications, profil).",
                "Fournir un dashboard admin (CRUD utilisateurs, promotion client→admin, règles, stats).",
                "Assurer l’authentification, la déconnexion à la sortie de l’espace client, et le reset e-mail.",
                "Proposer un assistant prêts avec suggestions et réponses contextualisées.",
            ],
            styles,
        )
    )

    story.append(Paragraph("I.4. Solution proposée", styles["H2"]))
    story.append(
        Paragraph(
            "La solution est une application web full-stack. Le front-end React (Vite) expose les interfaces "
            "publiques et privées via React Router. Le back-end Express expose une API REST (/api/…) "
            "pour l’authentification, les opérations client et l’administration. Les données peuvent "
            "résider dans PostgreSQL ; un mode fallback mémoire garantit le fonctionnement sans installation "
            "SGBD. L’identité ATB (logo, palette marine/cramoisie) structure le design. Un envoi SMTP "
            "Gmail permet la réinitialisation réelle du mot de passe.",
            styles["Body"],
        )
    )
    story.extend(
        fig(
            "diag-architecture.png",
            "Figure 1 — Architecture logique de la plateforme ATB.",
            styles,
        )
    )

    story.append(Paragraph("I.5. Méthodologie", styles["H2"]))
    story.append(
        Paragraph(
            "Le projet a suivi une approche itérative proche de l’Agile : (1) cadrage et maquettes, "
            "(2) mise en place de l’API et de l’auth, (3) site public et graphiques, (4) espace client, "
            "(5) admin et règles, (6) e-mail + assistant, (7) polish UI et tests manuels. Chaque itération "
            "produisait une version démontrable, facilitant la correction rapide (CSS, largeurs, rôles).",
            styles["Body"],
        )
    )

    story.append(Paragraph("I.6. Planification du projet", styles["H2"]))
    plan = [
        ["Phase", "Contenu", "Durée indicative"],
        ["1. Analyse", "Besoins, acteurs, périmètre", "1 semaine"],
        ["2. Conception", "Architecture, modèle de données, UI", "1 semaine"],
        ["3. Développement cœur", "API, auth, pages publiques", "2 semaines"],
        ["4. Espaces métier", "Client + Admin + opérations", "2–3 semaines"],
        ["5. Transverse", "E-mail, chatbot, sécurisation session", "1 semaine"],
        ["6. Recette & rapport", "Tests, corrections, rédaction", "1–2 semaines"],
    ]
    story.append(simple_table(plan, [3.2 * cm, 7.5 * cm, 3.5 * cm]))
    story.append(Spacer(1, 0.4 * cm))

    story.append(Paragraph("I.7. Conclusion", styles["H2"]))
    story.append(
        Paragraph(
            "Le chapitre I a présenté le cadre ATB, la problématique de digitalisation bancaire pédagogique "
            "et la solution full-stack retenue. Le chapitre suivant formalise les besoins fonctionnels et "
            "non fonctionnels ainsi que les spécifications UML essentielles.",
            styles["Body"],
        )
    )
    story.append(PageBreak())

    # ---------- CHAPITRE II ----------
    story.append(Paragraph("Chapitre II. Analyse des besoins et spécifications", styles["H1"]))
    story.append(Paragraph("II.1. Introduction", styles["H2"]))
    story.append(
        Paragraph(
            "Ce chapitre formalise ce que le système doit faire (besoins fonctionnels) et sous quelles "
            "contraintes de qualité (besoins non fonctionnels). Les acteurs, cas d’utilisation et "
            "principaux diagrammes structurent la spécification.",
            styles["Body"],
        )
    )

    story.append(Paragraph("II.2. Spécification des besoins fonctionnels", styles["H2"]))
    story.append(Paragraph("II.2.1. Identification des acteurs", styles["H3"]))
    story.append(
        bullets(
            [
                "<b>Visiteur</b> : consulte le site public, contacte la banque, accède à la connexion.",
                "<b>Client</b> : gère son compte, carte, virements, prêts, notifications et profil.",
                "<b>Administrateur</b> : pilote les utilisateurs, consulte stats et règles d’association.",
                "<b>Système / SMTP</b> : envoie les e-mails de réinitialisation.",
            ],
            styles,
        )
    )

    story.append(Paragraph("II.2.2. Diagramme de cas d’utilisation (vue globale)", styles["H3"]))
    story.append(
        Paragraph(
            "Les cas principaux sont : consulter le site ; s’inscrire / se connecter ; réinitialiser le "
            "mot de passe ; consulter solde et RIB ; gérer la carte (blocage) ; effectuer un virement ; "
            "demander un prêt et dialoguer avec l’assistant ; gérer le profil ; côté admin : CRUD "
            "utilisateurs, promouvoir un client en admin, consulter overview et règles.",
            styles["Body"],
        )
    )
    story.extend(
        fig(
            "diag-usecase.png",
            "Figure 2 — Cas d’utilisation global (Visiteur / Client / Admin).",
            styles,
            width=15.8 * cm,
        )
    )

    story.append(Paragraph("II.2.3. Description de cas d’utilisation représentatifs", styles["H3"]))
    uc = [
        ["Cas", "Acteur", "Scénario résumé"],
        [
            "UC01 Connexion",
            "Client/Admin",
            "Saisir e-mail/mot de passe → API /auth/login → token → redirection /client ou /admin.",
        ],
        [
            "UC02 Virement",
            "Client",
            "Saisir bénéficiaire, montant, motif → débit compte si solde OK → historique + notification.",
        ],
        [
            "UC03 Reset MDP",
            "Client",
            "Saisir e-mail → génération MDP temporaire → envoi SMTP Gmail → connexion avec MDP temporaire.",
        ],
        [
            "UC04 CRUD users",
            "Admin",
            "Créer / modifier / supprimer un utilisateur ; changer le rôle client ↔ admin (contrôles de sécurité).",
        ],
        [
            "UC05 Assistant prêts",
            "Client",
            "Choisir une suggestion ou saisir une question → réponse API LLM ou secours local + follow-ups.",
        ],
    ]
    story.append(simple_table(uc, [3.2 * cm, 2.5 * cm, 8.5 * cm]))
    story.append(Spacer(1, 0.35 * cm))

    story.append(Paragraph("II.2.4. Diagrammes de séquences (synthèse)", styles["H3"]))
    story.append(
        Paragraph(
            "Exemple « Connexion » : Interface Login → AuthContext → API login → bankingStore.login → "
            "retour token+user → stockage localStorage → navigation. Exemple « Virement » : TransfersPage → "
            "POST /api/client/transfer → contrôle solde → mise à jour compte/transactions/notifications → UI.",
            styles["Body"],
        )
    )
    story.extend(
        fig(
            "diag-auth.png",
            "Figure 4 — Authentification et réinitialisation du mot de passe.",
            styles,
        )
    )

    story.append(Paragraph("II.2.5. Diagramme de classes / modèle conceptuel", styles["H3"]))
    story.append(
        Paragraph(
            "Les entités principales sont : <b>User</b> (id, email, password, role, full_name, phone, city), "
            "<b>Account</b> (user_id, account_type, account_number, rib, balance), <b>Card</b>, "
            "<b>Transaction</b>, <b>Loan</b> / <b>LoanRequest</b>, <b>Notification</b>. Un utilisateur client "
            "possède au plus un compte et une carte dans le modèle simplifié de démonstration.",
            styles["Body"],
        )
    )
    story.extend(
        fig(
            "diag-datamodel.png",
            "Figure 3 — Modèle de données simplifié (User, Account, Card, Transaction, Loan, Notification).",
            styles,
        )
    )

    story.append(Paragraph("II.3. Spécification des besoins non fonctionnels", styles["H2"]))
    story.append(
        Paragraph(
            "Les exigences non fonctionnelles définissent la qualité attendue du système :",
            styles["Body"],
        )
    )
    story.append(
        bullets(
            [
                "<b>Utilisabilité</b> : interfaces claires, charte ATB, suggestions chatbot, responsive.",
                "<b>Performance</b> : temps de réponse API acceptable en local ; timeout LLM ~4,5 s avec secours.",
                "<b>Sécurité</b> : routes protégées (Bearer), séparation rôles client/admin, logout à la sortie "
                "de /client, impossibilité de supprimer le dernier admin ou son propre compte.",
                "<b>Fiabilité</b> : fallback mémoire si PostgreSQL indisponible ; messages d’erreur explicites.",
                "<b>Maintenabilité</b> : séparation client/server, store bancaire centralisé, CSS publics versionnés.",
                "<b>Interopérabilité e-mail</b> : SMTP Gmail (mot de passe d’application) pour envoi réel.",
            ],
            styles,
        )
    )

    story.append(Paragraph("II.4. Conclusion", styles["H2"]))
    story.append(
        Paragraph(
            "Le chapitre II a identifié les acteurs, les cas d’utilisation prioritaires et les contraintes "
            "qualité. Ces spécifications guident la réalisation présentée au chapitre III.",
            styles["Body"],
        )
    )
    story.append(PageBreak())

    # ---------- CHAPITRE III ----------
    story.append(Paragraph("Chapitre III. Réalisation", styles["H1"]))
    story.append(Paragraph("III.1. Introduction", styles["H2"]))
    story.append(
        Paragraph(
            "Ce chapitre décrit l’environnement technique, l’architecture logicielle, le modèle de données "
            "et les principales interfaces livrées.",
            styles["Body"],
        )
    )

    story.append(Paragraph("III.2. Environnement de développement et outils", styles["H2"]))
    tools = [
        ["Outil", "Rôle"],
        ["Visual Studio Code / Cursor", "Édition du code et assistance au développement"],
        ["Node.js + npm", "Runtime et gestion des dépendances"],
        ["React 18 + Vite 5", "Front-end SPA"],
        ["Express (ESM)", "API REST"],
        ["PostgreSQL (optionnel)", "Persistance ; fallback mémoire sinon"],
        ["Recharts", "Graphiques (dashboard public / admin)"],
        ["Nodemailer", "Envoi d’e-mails SMTP Gmail"],
        ["Axios + React Router", "Appels API et navigation"],
        ["Git (recommandé)", "Versionnement du code"],
    ]
    story.append(simple_table(tools, [5.5 * cm, 9 * cm]))
    story.append(Spacer(1, 0.35 * cm))
    story.append(
        Paragraph(
            "L’espace de travail est organisé en deux packages : <b>client/</b> (front) et <b>server/</b> "
            "(API, données, e-mail, assistant). Les variables d’environnement (PORT, USE_FALLBACK, SMTP_*) "
            "se configurent dans server/.env.",
            styles["Body"],
        )
    )

    story.append(Paragraph("III.3. Architecture et base de données", styles["H2"]))
    story.append(
        Paragraph(
            "L’architecture est en trois couches : présentation (React), services (Express + bankingStore), "
            "données (PostgreSQL ou tableaux en mémoire issus de data/banking.js). Les routes sont préfixées "
            "par /api/auth, /api/client et /api/admin. Le front proxifie /api vers le port 5000 en développement.",
            styles["Body"],
        )
    )
    story.append(
        Paragraph(
            "Côté persistance, le schéma SQL prévoit notamment les tables utilisateurs et messages de contact ; "
            "le mode fallback charge utilisateurs, comptes, cartes, transactions, prêts et notifications depuis "
            "des fichiers JS. Les opérations admin (création, modification, suppression, changement de rôle) "
            "mettent à jour ces structures en mémoire pour la démonstration.",
            styles["Body"],
        )
    )

    story.append(Paragraph("III.4. Les interfaces", styles["H2"]))
    story.append(
        Paragraph(
            "Les interfaces se répartissent en trois familles (voir figure 5) :",
            styles["Body"],
        )
    )
    story.append(
        bullets(
            [
                "<b>Site public</b> : Accueil, À propos, Services, Dashboard statistique, Agences, Contact, Login, Mot de passe oublié.",
                "<b>Espace client</b> : Accueil (solde, RIB, actions), Compte, Carte (blocage), Virements, Prêts + Assistant, Notifications, Profil.",
                "<b>Espace admin</b> : Vue d’ensemble, Utilisateurs (CRUD + promotion), Règles d’association, Graphiques.",
            ],
            styles,
        )
    )
    story.append(
        Paragraph(
            "La charte graphique s’appuie sur le bleu nuit ATB (#00304D) et le rouge (#A52834). L’espace "
            "client dispose d’une sidebar fixe et d’un système de composants (cartes KPI, listes, pastilles). "
            "La session client est invalidée dès que l’utilisateur quitte les routes /client/*.",
            styles["Body"],
        )
    )
    story.append(Paragraph("Captures d’écran de l’application", styles["H3"]))
    story.extend(fig("fig01-accueil.png", "Figure 5 — Accueil du site public ATB.", styles))
    story.extend(fig("fig04-login.png", "Figure 6 — Page de connexion ATB.", styles))
    story.extend(fig("fig02-client-accueil.png", "Figure 7 — Espace client — page d’accueil.", styles))
    story.extend(fig("fig03-prets-assistant.png", "Figure 8 — Prêts et Assistant Prêts (suggestions).", styles))
    story.extend(fig("fig05-admin.png", "Figure 9 — Tableau de bord administrateur.", styles))
    story.extend(fig("fig06-admin-users.png", "Figure 10 — Gestion des utilisateurs (CRUD / rôles).", styles))
    story.append(
        Paragraph(
            "Comptes de démonstration (exemples) : client tahazitoun182@gmail.com ; admin "
            "admin.atb.tunisie@gmail.com. Les mots de passe sont gérés localement et "
            "peuvent être réinitialisés par e-mail.",
            styles["Body"],
        )
    )

    story.append(Paragraph("III.5. Conclusion", styles["H2"]))
    story.append(
        Paragraph(
            "La réalisation a permis de livrer une plateforme démontrable couvrant le parcours public, "
            "client et administrateur, avec des services transverses (SMTP, assistant). La conclusion "
            "générale récapitule les acquis et les perspectives d’évolution.",
            styles["Body"],
        )
    )
    story.append(PageBreak())

    # ---------- CONCLUSION ----------
    story.append(Paragraph("Conclusion générale", styles["H1"]))
    story.append(
        Paragraph(
            "Ce PFE a permis de concevoir et développer une plateforme web bancaire ATB complète : "
            "vitrine institutionnelle, espace client opérationnel et back-office d’administration. "
            "Les étapes suivies — analyse, spécification, développement itératif, intégration e-mail et "
            "assistant — ont abouti à une application cohérente et présentable.",
            styles["Body"],
        )
    )
    story.append(
        Paragraph(
            "Sur le plan des compétences, le projet a consolidé la maîtrise de React, d’Express, de la "
            "modélisation de données bancaires simplifiées, de l’UX d’un dashboard, ainsi que des aspects "
            "pratiques (SMTP Gmail, gestion des rôles, secours hors LLM). Il a également renforcé la "
            "capacité à rédiger un livrable technique structuré selon un guide institutionnel.",
            styles["Body"],
        )
    )
    story.append(
        Paragraph(
            "Perspectives : persistance PostgreSQL complète pour toutes les entités, authentification JWT "
            "renforcée / hachage des mots de passe (bcrypt), tests automatisés, notifications temps réel, "
            "déploiement cloud, et enrichissement de l’assistant prêts par une base de connaissances ATB "
            "officielle. Ces évolutions transformeraient la démonstration en socle proche d’un produit réel.",
            styles["Body"],
        )
    )
    story.append(PageBreak())

    # ---------- BIBLIO ----------
    story.append(Paragraph("Bibliographie", styles["H1"]))
    story.append(
        Paragraph(
            "React. (2025). <i>Documentation officielle React</i>. https://react.dev",
            styles["Body"],
        )
    )
    story.append(
        Paragraph(
            "Vite. (2025). <i>Guide Vite</i>. https://vitejs.dev",
            styles["Body"],
        )
    )
    story.append(
        Paragraph(
            "Express.js. (2025). <i>Express — Node.js web framework</i>. https://expressjs.com",
            styles["Body"],
        )
    )
    story.append(
        Paragraph(
            "PostgreSQL Global Development Group. (2025). <i>PostgreSQL Documentation</i>. https://www.postgresql.org/docs/",
            styles["Body"],
        )
    )
    story.append(
        Paragraph(
            "Nodemailer. (2025). <i>Nodemailer documentation</i>. https://nodemailer.com",
            styles["Body"],
        )
    )
    story.append(
        Paragraph(
            "Arab Tunisian Bank. (n.d.). <i>Site institutionnel ATB</i>. https://www.atb.tn",
            styles["Body"],
        )
    )
    story.append(
        Paragraph(
            "MDN Web Docs. (2025). <i>HTTP et APIs web</i>. Mozilla. https://developer.mozilla.org",
            styles["Body"],
        )
    )
    story.append(PageBreak())

    # ---------- ANNEXES ----------
    story.append(Paragraph("Annexes", styles["H1"]))
    story.append(Paragraph("Annexe A — Structure du dépôt", styles["H2"]))
    story.append(
        Paragraph(
            "client/ (React, pages, layouts, AuthContext, api) · server/ (index.js, bankingStore.js, "
            "loanAssistant.js, mail.js, data/, schema.sql) · README.md",
            styles["Body"],
        )
    )
    story.append(Paragraph("Annexe B — Exemples d’endpoints API", styles["H2"]))
    api_rows = [
        ["Méthode", "Endpoint", "Rôle"],
        ["POST", "/api/auth/login", "Connexion"],
        ["POST", "/api/auth/forgot-password", "Reset e-mail"],
        ["GET", "/api/client/overview", "Synthèse client"],
        ["POST", "/api/client/transfer", "Virement"],
        ["POST", "/api/client/loan-assistant", "Chatbot prêts"],
        ["GET/POST/PUT/DELETE", "/api/admin/users", "CRUD utilisateurs"],
        ["GET", "/api/admin/overview", "Pilotage admin"],
    ]
    story.append(simple_table(api_rows, [3.5 * cm, 6.5 * cm, 4.5 * cm]))
    story.append(Spacer(1, 0.4 * cm))
    story.append(Paragraph("Annexe C — Documents à joindre pour le dépôt (selon guide)", styles["H2"]))
    story.append(
        bullets(
            [
                "Deux copies conformes de l’attestation de stage",
                "Trois copies du rapport de stage (PFE)",
                "Le journal de stage signé par le tuteur de l’entreprise",
                "Présentation PowerPoint de 10 à 20 minutes",
            ],
            styles,
        )
    )
    story.append(
        Paragraph(
            "Note : les indicateurs financiers affichés dans l’application sont illustratifs et destinés "
            "à un usage pédagogique.",
            styles["Body"],
        )
    )

    doc.build(story, onFirstPage=header_footer, onLaterPages=header_footer)
    print(f"OK -> {OUT}")


if __name__ == "__main__":
    build()
