# Leonida Gids

Onofficiële checklist-gids voor GTA VI, als Progressive Web App (PWA).

## Online zetten met GitHub Pages

1. Maak een gratis account op github.com.
2. Klik op **New repository**. Geef hem een naam (bijvoorbeeld `leonida-gids`), kies **Public** en klik op **Create repository**.
3. Klik op **uploading an existing file**. Pak de zip uit op je computer en sleep alle bestanden en de map `icons` in het venster. Klik op **Commit changes**.
4. Ga naar **Settings → Pages**. Kies bij *Source* **Deploy from a branch**, kies `main` en `/ (root)`, en klik op **Save**.
5. Na een minuut of twee staat de app op `https://JOUWNAAM.github.io/leonida-gids/`.

## Installeren op Android

Open de link in Chrome, tik op het menu (⋮) en kies **App installeren** of **Toevoegen aan startscherm**. Na één keer openen werkt de gids ook offline.

## Inhoud toevoegen

Alle inhoud staat in `content.json`. Open dat bestand op GitHub, klik op het potloodje, pas aan en klik op **Commit changes**. De app toont de nieuwe inhoud de volgende keer dat je hem opent met internet (GitHub kan er tot ongeveer tien minuten over doen).

Een item ziet er zo uit:

```json
{
  "id": "kaart-vicki",
  "title": "Kaart: Vicki",
  "text": "Op de vloer naast het toilet in de badkamer van de receptie.",
  "missable": true
}
```

- `id`: uniek binnen het hoofdstuk, alleen kleine letters, cijfers en streepjes. **Verander een bestaande id nooit**, anders verdwijnt het vinkje.
- `title` en `text`: wat je ziet.
- `missable`: `true` zet er een roze markering bij ("Kun je definitief missen"). Weglaten mag.
- `image` (optioneel): pad naar een afbeelding, bijvoorbeeld `"images/vicki.jpg"`. Upload die eerst in een map `images`. Hou afbeeldingen klein (onder 300 kB).

Een nieuw hoofdstuk voeg je toe als extra blok in `"chapters"`, met een eigen `id` (bijvoorbeeld `"h3"`), `title`, `subtitle` en `sections`. Een sectie met `"info": true` toont notities zonder vinkjes.

**Let op komma's:** tussen twee items staat een komma, na het laatste item niet. Toont de app een foutmelding, dan klopt de JSON niet. Plak het bestand in jsonlint.com om de fout te vinden.

## Vinkjes

Vinkjes worden alleen op je eigen toestel bewaard, in de browser. Wis je de browsergegevens of installeer je de app opnieuw, dan ben je ze kwijt.
