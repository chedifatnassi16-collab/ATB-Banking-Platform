# -*- coding: utf-8 -*-
"""Génère des diagrammes PNG pour le rapport PFE."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent / "rapport-assets"
OUT.mkdir(exist_ok=True)

NAVY = (0, 48, 77)
RED = (165, 40, 52)
BG = (247, 249, 251)
WHITE = (255, 255, 255)
GRAY = (75, 85, 99)
LINE = (203, 213, 225)


def font(size, bold=False):
    candidates = [
        "C:/Windows/Fonts/timesbd.ttf" if bold else "C:/Windows/Fonts/times.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
    ]
    for p in candidates:
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def rounded_box(draw, xy, fill, outline=LINE, radius=14, width=2):
    draw.rounded_rectangle(xy, radius=radius, fill=fill, outline=outline, width=width)


def center_text(draw, box, text, f, fill=NAVY):
    x0, y0, x1, y1 = box
    bbox = draw.textbbox((0, 0), text, font=f)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    draw.text((x0 + (x1 - x0 - tw) / 2, y0 + (y1 - y0 - th) / 2), text, font=f, fill=fill)


def arrow(draw, start, end, color=NAVY):
    draw.line([start, end], fill=color, width=3)
    x1, y1 = end
    x0, y0 = start
    import math

    ang = math.atan2(y1 - y0, x1 - x0)
    for da in (2.5, -2.5):
        ax = x1 - 12 * math.cos(ang + da)
        ay = y1 - 12 * math.sin(ang + da)
        draw.line([(x1, y1), (ax, ay)], fill=color, width=3)


def diagram_architecture():
    img = Image.new("RGB", (1200, 720), BG)
    d = ImageDraw.Draw(img)
    title = font(28, True)
    body = font(18)
    small = font(15)
    d.text((40, 25), "Figure 1 — Architecture logique de la plateforme ATB", font=title, fill=NAVY)

    boxes = [
        ((60, 120, 320, 260), "Navigateur\nReact / Vite\nSPA"),
        ((440, 120, 760, 260), "API Express\n/auth /client /admin"),
        ((880, 80, 1140, 200), "PostgreSQL\nou fallback mémoire"),
        ((880, 240, 1140, 360), "SMTP Gmail\nReset mot de passe"),
        ((440, 380, 760, 520), "Assistant Prêts\nLLM + secours local"),
        ((60, 380, 320, 520), "Interfaces\nPublic / Client / Admin"),
    ]
    for box, text in boxes:
        rounded_box(d, box, WHITE, NAVY if "API" in text or "Navigateur" in text else RED)
        lines = text.split("\n")
        y = box[1] + 28
        for i, line in enumerate(lines):
            f = body if i == 0 else small
            bbox = d.textbbox((0, 0), line, font=f)
            tw = bbox[2] - bbox[0]
            d.text((box[0] + (box[2] - box[0] - tw) / 2, y), line, font=f, fill=NAVY)
            y += 28

    arrow(d, (320, 190), (440, 190))
    arrow(d, (760, 160), (880, 140))
    arrow(d, (760, 220), (880, 300))
    arrow(d, (600, 260), (600, 380))
    arrow(d, (190, 260), (190, 380))
    d.text((360, 160), "HTTPS / JSON", font=small, fill=GRAY)
    d.text((780, 120), "CRUD data", font=small, fill=GRAY)
    d.text((780, 280), "e-mail", font=small, fill=GRAY)

    img.save(OUT / "diag-architecture.png")
    print("wrote diag-architecture.png")


def diagram_usecase():
    img = Image.new("RGB", (1200, 800), BG)
    d = ImageDraw.Draw(img)
    title = font(26, True)
    body = font(16)
    d.text((40, 25), "Figure 2 — Cas d’utilisation global (synthèse)", font=title, fill=NAVY)

    # system boundary
    rounded_box(d, (280, 90, 980, 740), WHITE, NAVY, radius=20)
    d.text((420, 110), "Système plateforme ATB", font=font(20, True), fill=NAVY)

    actors = [
        (70, 180, "Visiteur"),
        (70, 400, "Client"),
        (70, 620, "Admin"),
    ]
    for x, y, name in actors:
        d.ellipse((x, y, x + 50, y + 50), outline=NAVY, width=3)
        d.line((x + 25, y + 50, x + 25, y + 110), fill=NAVY, width=3)
        d.line((x, y + 75, x + 50, y + 75), fill=NAVY, width=3)
        d.line((x + 25, y + 110, x, y + 150), fill=NAVY, width=3)
        d.line((x + 25, y + 110, x + 50, y + 150), fill=NAVY, width=3)
        d.text((x - 5, y + 160), name, font=body, fill=NAVY)

    cases = [
        (360, 170, "Consulter site public"),
        (620, 170, "Se connecter / s’inscrire"),
        (360, 280, "Reset mot de passe"),
        (620, 280, "Voir solde / RIB / carte"),
        (360, 390, "Effectuer un virement"),
        (620, 390, "Demander un prêt + chat"),
        (360, 500, "Gérer profil"),
        (620, 500, "CRUD utilisateurs"),
        (490, 610, "Consulter stats / règles"),
    ]
    for x0, y0, label in cases:
        box = (x0, y0, x0 + 220, y0 + 55)
        rounded_box(d, box, (255, 245, 246), RED, radius=28)
        center_text(d, box, label, font(14), RED)

    # links
    d.line((120, 230, 360, 195), fill=GRAY, width=2)
    d.line((120, 230, 620, 195), fill=GRAY, width=2)
    d.line((120, 450, 360, 305), fill=GRAY, width=2)
    d.line((120, 450, 620, 305), fill=GRAY, width=2)
    d.line((120, 450, 360, 415), fill=GRAY, width=2)
    d.line((120, 450, 620, 415), fill=GRAY, width=2)
    d.line((120, 450, 360, 525), fill=GRAY, width=2)
    d.line((120, 670, 620, 525), fill=GRAY, width=2)
    d.line((120, 670, 560, 635), fill=GRAY, width=2)

    img.save(OUT / "diag-usecase.png")
    print("wrote diag-usecase.png")


def diagram_datamodel():
    img = Image.new("RGB", (1200, 780), BG)
    d = ImageDraw.Draw(img)
    title = font(26, True)
    head = font(17, True)
    body = font(14)
    d.text((40, 25), "Figure 3 — Modèle de données simplifié", font=title, fill=NAVY)

    entities = [
        (60, 100, "User", ["id", "email", "password", "role", "full_name", "phone", "city"]),
        (380, 100, "Account", ["id", "user_id", "account_type", "account_number", "rib", "balance"]),
        (700, 100, "Card", ["id", "user_id", "label", "number_masked", "expiry", "status"]),
        (60, 420, "Transaction", ["id", "user_id", "type", "label", "amount", "created_at"]),
        (380, 420, "Loan / Request", ["id", "user_id", "product", "amount", "status/rate"]),
        (700, 420, "Notification", ["id", "user_id", "title", "message", "read"]),
    ]
    for x, y, name, fields in entities:
        h = 55 + 26 * len(fields)
        rounded_box(d, (x, y, x + 280, y + h), WHITE, NAVY, radius=10)
        d.rectangle((x, y, x + 280, y + 40), fill=NAVY)
        d.text((x + 14, y + 10), name, font=head, fill=WHITE)
        yy = y + 50
        for f in fields:
            d.text((x + 16, yy), f, font=body, fill=GRAY)
            yy += 26

    # relations
    arrow(d, (340, 180), (380, 180))
    arrow(d, (340, 220), (700, 180))
    arrow(d, (200, 340), (200, 420))
    arrow(d, (340, 300), (450, 420))
    arrow(d, (340, 280), (700, 420))
    d.text((345, 155), "1—1", font=body, fill=RED)
    d.text((520, 155), "1—1", font=body, fill=RED)

    img.save(OUT / "diag-datamodel.png")
    print("wrote diag-datamodel.png")


def diagram_auth_flow():
    img = Image.new("RGB", (1200, 520), BG)
    d = ImageDraw.Draw(img)
    title = font(26, True)
    body = font(16)
    d.text((40, 25), "Figure 4 — Authentification & reset mot de passe", font=title, fill=NAVY)

    steps = [
        (50, 160, "Login /\nForgot"),
        (280, 160, "API\nExpress"),
        (510, 160, "banking\nStore"),
        (740, 100, "SMTP\nGmail"),
        (740, 260, "Token +\nUser"),
        (970, 160, "Espace\nclient/admin"),
    ]
    for box in steps:
        x, y, t = box
        rounded_box(d, (x, y, x + 170, y + 120), WHITE, NAVY)
        lines = t.split("\n")
        yy = y + 35
        for line in lines:
            bb = d.textbbox((0, 0), line, font=body)
            tw = bb[2] - bb[0]
            d.text((x + (170 - tw) / 2, yy), line, font=body, fill=NAVY)
            yy += 28
    arrow(d, (220, 220), (280, 220))
    arrow(d, (450, 220), (510, 220))
    arrow(d, (680, 190), (740, 160))
    arrow(d, (680, 240), (740, 300))
    arrow(d, (910, 220), (970, 220))
    d.text((300, 380), "Succès login → localStorage(atb_token) → /client ou /admin", font=body, fill=GRAY)
    d.text((300, 415), "Forgot → MDP temporaire → e-mail réel → reconnexion", font=body, fill=GRAY)

    img.save(OUT / "diag-auth.png")
    print("wrote diag-auth.png")


if __name__ == "__main__":
    diagram_architecture()
    diagram_usecase()
    diagram_datamodel()
    diagram_auth_flow()
