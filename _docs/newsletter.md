# Odber noviniek: listmonk

Priečinok `_docs/` GitHub Pages nezverejňuje (Jekyll vynecháva priečinky s `_` na začiatku).

## Ako to funguje

- Formulár „Odoberaj novinky e-mailom“ na webe pošle e-mail do **listmonku**:
  open-source aplikácie na newslettre (licencia AGPL, zadarmo, https://listmonk.app).
- listmonk adresu uloží, pošle potvrdzovací e-mail (double opt-in) a do každého newslettra
  sám pridá odkaz na odhlásenie. Zoznam odberateľov aj rozosielanie máte vo vlastnej správe.
- E-maily odchádzajú cez poštový server domény n3odkaz.sk (Hostcreators, schránka
  info@n3odkaz.sk), takže netreba platiť žiadnu rozosielaciu službu.
- Kým listmonk nebeží, formulár posiela každé prihlásenie ako e-mail na info@n3odkaz.sk
  cez FormSubmit (stav dnes).

## Čo treba na spustenie

listmonk je program, ktorý musí bežať na serveri (GitHub Pages ho spustiť nevie):

1. **Server.** Ak je v balíku Hostcreators VPS, použite ten. Ak nie, zadarmo:
   Oracle Cloud „Always Free“ (malý linuxový server, zadarmo natrvalo; pri registrácii
   chcú overiť platobnú kartu, nič sa nestrhne). Stačí Ubuntu 24.04 a 1 GB RAM.
2. **Subdoména.** U Hostcreators v DNS pridať záznam `A`:
   `novinky.n3odkaz.sk` → verejná IP adresa servera.
3. **Inštalácia** (na serveri, podľa https://listmonk.app/docs/installation/):

   ```bash
   sudo apt update && sudo apt install -y docker.io docker-compose-v2 caddy
   mkdir ~/listmonk && cd ~/listmonk
   curl -LO https://github.com/knadh/listmonk/raw/master/docker-compose.yml
   sudo docker compose up -d
   ```

4. **HTTPS** cez Caddy (certifikát vybaví sám). Do `/etc/caddy/Caddyfile`:

   ```
   novinky.n3odkaz.sk {
       reverse_proxy localhost:9000
   }
   ```

   potom `sudo systemctl reload caddy` a otvoriť https://novinky.n3odkaz.sk:
   vytvoriť admin účet.
5. **Nastavenia v listmonku:**
   - Settings → General: Root URL `https://novinky.n3odkaz.sk`, zapnúť
     **„Enable public subscription API“**.
   - Settings → SMTP: server `mail.n3odkaz.sk`, používateľ a heslo schránky
     info@n3odkaz.sk (údaje sú v Hostcreators), odosielateľ `N3O <info@n3odkaz.sk>`.
   - Lists → New: názov „Novinky N3O“, typ **Public**, opt-in **Double**.
     Skopírovať **UUID** zoznamu.
6. **Prepojiť web:** v `index.html` pri formulári `form--subscribe` vyplniť:

   ```html
   data-listmonk-url="https://novinky.n3odkaz.sk"
   data-listmonk-list="<UUID zoznamu>"
   ```

   a zmazať riadok `TODO: listmonk URL...`. Odvtedy formulár ukladá adresy do listmonku.
7. **Ochrana osobných údajov:** v `ochrana-udajov.html` upraviť časť „Kto údaje spracúva“
   (adresy sú na vlastnom serveri, nie u FormSubmit) a doplniť dobu uchovania.

## Poznámky

- Verejné API listmonku nemá captchu. Proti spamu: na webe je skrytá pasca (honeypot)
  a double opt-in (bez kliknutia v e-maile sa adresa nestane odberateľom). Pri náraste
  spamu pridať v Caddy obmedzenie počtu požiadaviek.
- Záloha: `sudo docker compose exec db pg_dump -U listmonk listmonk > zaloha.sql`
  (raz za mesiac stačí).
- Alternatíva bez vlastného servera, ak balík Hostcreators obsahuje webhosting s PHP a MySQL:
  **phpList** (tiež open source a zadarmo), inštalácia priamo na hosting.
