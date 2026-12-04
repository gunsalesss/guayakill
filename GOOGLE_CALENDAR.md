# Connexió amb Google Calendar

L'app crea un calendari **«Mudança»** al teu compte de Google i hi posa els esdeveniments de la mudança:
les tasques amb data, les entregues i els muntatges de les compres i els esdeveniments del calendari.
Quan prems **Sincronitzar ara** (icona ⟳ a la pestanya Calendari), crea els nous, actualitza els que han canviat
i esborra els que ja no hi són. No toca cap altre calendari: el permís que demana
(`calendar.app.created`) només deixa veure i modificar els calendaris que crea la mateixa app.

Cada persona sincronitza el seu propi compte de Google. També podeu sincronitzar-ho només una persona i
compartir el calendari «Mudança» amb l'altra des de Google Calendar.

## Què has de configurar (una sola vegada, uns 10 minuts)

Necessites el projecte de Firebase del [README](README.md). Firebase crea automàticament un projecte de
Google Cloud amb el mateix nom; ho fem tot allà.

1. **Activa l'API de Google Calendar.**
   [console.cloud.google.com/apis/library/calendar-json.googleapis.com](https://console.cloud.google.com/apis/library/calendar-json.googleapis.com)
   → tria el projecte → **Habilita**.

2. **Pantalla de consentiment OAuth** (*APIs i serveis → Pantalla de consentiment d'OAuth*, o *Google Auth Platform*).
   - Tipus d'usuari: **Extern**. Nom de l'app: «Mudança». Posa-hi el teu correu de contacte.
   - A **Accés a les dades / Scopes**, afegeix `https://www.googleapis.com/auth/calendar.app.created`.
   - A **Públic / Usuaris de prova**, afegeix **els dos correus de Google** que faran servir l'app.
     Mentre l'app estigui en mode «Prova», Google mostrarà un avís de «app no verificada»: és normal,
     prem *Continua*. No cal publicar-la ni verificar-la per a ús personal.

3. **Client OAuth** (*APIs i serveis → Credencials*).
   - Pots fer servir el que ja ha creat Firebase («Web client (auto created by Google Service)») o crear-ne un de nou:
     *Crea credencials → ID de client OAuth → Aplicació web*.
   - A **Orígens de JavaScript autoritzats** afegeix:
     - `http://localhost:5180` (per provar-ho a l'ordinador)
     - `https://guayakill.web.app` (l'app publicada; si fas servir un altre projecte, la seva adreça `.web.app`)
   - A **URI de redirecció autoritzats** afegeix `https://guayakill.web.app/__/auth/handler`
     (cal per a l'inici de sessió amb Google, perquè l'app fa servir `web.app` com a domini d'autenticació).
   - Copia l'**ID de client** (acaba en `.apps.googleusercontent.com`).

4. **Posa l'ID a `.env`** (no és secret: va dins de la web):

   ```
   VITE_GOOGLE_CLIENT_ID=1234567890-xxxxxxxx.apps.googleusercontent.com
   ```

   i fes-ne una PR: quan es fusioni, la web es publicarà sola.

## Si no ho vols configurar

Al mateix panell hi ha **Descarregar .ics**: genera un fitxer amb tots els esdeveniments que pots importar a
Google Calendar (*Configuració → Importa i exporta*). L'inconvenient és que no s'actualitza sol.

## Problemes habituals

| Missatge | Solució |
| --- | --- |
| `redirect_uri_mismatch` / `origin_mismatch` | Falta l'adreça des d'on obres l'app a «Orígens de JavaScript autoritzats» (pas 3). |
| `access_denied` o «Aquesta app està bloquejada» | El correu no és a «Usuaris de prova» (pas 2). |
| «Google Calendar API has not been used in project…» | Falta activar l'API (pas 1). |
| Has esborrat el calendari «Mudança» de Google | Torna a sincronitzar: l'app el torna a crear. |
