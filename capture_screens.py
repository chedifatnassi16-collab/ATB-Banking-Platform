# -*- coding: utf-8 -*-
"""Capture full desktop screenshots for the PFE report."""
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT = Path(__file__).resolve().parent / "rapport-assets"
OUT.mkdir(exist_ok=True)
BASE = "http://localhost:5173"

PUBLIC = [
    ("/", "fig01-accueil.png"),
    ("/login", "fig04-login.png"),
    ("/services", "fig07-services.png"),
    ("/dashboard", "fig08-dashboard.png"),
    ("/branches", "fig09-agences.png"),
    ("/contact", "fig10-contact.png"),
]

CLIENT = [
    ("/client", "fig02-client-accueil.png"),
    ("/client/compte", "fig11-compte.png"),
    ("/client/carte", "fig12-carte.png"),
    ("/client/virements", "fig13-virements.png"),
    ("/client/prets", "fig03-prets-assistant.png"),
]

ADMIN = [
    ("/admin", "fig05-admin.png"),
    ("/admin/clients", "fig06-admin-users.png"),
]


def shot(page, path):
    page.wait_for_timeout(800)
    page.screenshot(path=str(OUT / path), full_page=False)
    print("saved", path)


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(
            viewport={"width": 1440, "height": 900},
            device_scale_factor=1,
        )
        page = context.new_page()

        for path, name in PUBLIC:
            page.goto(BASE + path, wait_until="networkidle")
            shot(page, name)

        # client login
        page.goto(BASE + "/login", wait_until="networkidle")
        page.fill('input[type="email"]', "amine.client.atb@gmail.com")
        page.fill('input[type="password"]', "Client@2026")
        page.click('button[type="submit"]')
        page.wait_for_url("**/client**", timeout=15000)
        for path, name in CLIENT:
            page.goto(BASE + path, wait_until="networkidle")
            shot(page, name)

        # logout via clearing storage then admin login
        page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
        page.goto(BASE + "/login", wait_until="networkidle")
        page.fill('input[type="email"]', "admin.atb.tunisie@gmail.com")
        page.fill('input[type="password"]', "Admin@2026")
        page.click('button[type="submit"]')
        page.wait_for_url("**/admin**", timeout=15000)
        for path, name in ADMIN:
            page.goto(BASE + path, wait_until="networkidle")
            shot(page, name)

        browser.close()
    print("DONE")


if __name__ == "__main__":
    main()
