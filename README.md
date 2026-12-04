# Mudança 🏠📦

Webapp mòbil (PWA) per organitzar la mudança de desembre de 2026: tràmits, compres, dates i despeses,
compartida entre dues persones en temps real.

| Pestanya | Què fa |
| --- | --- |
| **Calendari** | Mes amb punts de colors i llista d'esdeveniments pendents (tasques amb data, entregues, muntatges i esdeveniments). Sincronització amb Google Calendar i exportació .ics. |
| **Gestions** | Kanban (Pendent / En curs / Fet) amb les tasques de cada gestió (llum, aigua, internet, mudança, padró…). Arrossega per canviar l'estat; toca per editar, posar-hi data o costos. Es poden afegir i eliminar tasques i gestions. |
| **Compres** | Electrodomèstics, mobles i altres. Cada element pot tenir data d'entrega i de muntatge (surten al calendari) i costos. |
| **Finances** | Total gastat, qui ha pagat (Persona 1, Persona 2, compte conjunt) i desglossament per gestions, compres, esdeveniments i altres despeses. |

A qualsevol tasca, compra o esdeveniment s'hi pot afegir un o més costos indicant qui els ha pagat.
Els noms de les dues persones es canvien a ⚙️ Configuració.

## Arquitectura

- **React + TypeScript + Vite**, instal·lable com a PWA (`vite-plugin-pwa`), funciona també sense connexió
  (Firestore desa una còpia local i sincronitza quan torna la xarxa).
- **Firebase** (pla gratuït Spark): inici de sessió amb Google, base de dades **Firestore** compartida en temps
  real i **Hosting** per tenir-la al mòbil.
- **Seguretat:** `firestore.rules` només deixa llegir i escriure als correus de la llista `emails` del document
  `config/access` de Firestore. Aquesta llista no és al codi i només es pot editar des de la consola de Firebase.
- **Google Calendar:** OAuth des del navegador (Google Identity Services) amb el permís mínim
  `calendar.app.created`. Mira [GOOGLE_CALENDAR.md](GOOGLE_CALENDAR.md).

Dades a Firestore: `meta/settings`, `gestions`, `tasks`, `purchases`, `events`, `expenses`
(cada despesa apunta a l'element que l'ha generat) i `syncState/{uid}` (calendari de Google de cada persona).
La primera vegada que algú entra, l'app crea les dades inicials de la mudança (`src/lib/seed.ts`).

## Provar-la en local (mode demo, sense configurar res)

Requisits: Node 20+, Java (per a l'emulador) i `firebase-tools` (`npm i -g firebase-tools`).

```bash
npm install
npm run dev
```

Obre http://localhost:5180 i prem **Entra com a Persona 1** (o 2). Les dades viuen a l'emulador de Firebase i
s'esborren quan l'atures. Des del mòbil a la mateixa wifi: `http://IP-DE-L-ORDINADOR:5180`.

Tests de la sincronització amb Google Calendar: `npm test`.

## Com es publica

L'app és a **https://guayakill.web.app** (lloc `guayakill` del projecte de Firebase `mudanca-guayakill`).
L'adreça antiga, `mudanca-guayakill.web.app`, rep la mateixa versió i redirigeix a la nova.

- **No es pot fer push directe a `main`**: cada canvi va en una branca (`feature/...`) i una PR.
- A cada PR, el workflow **Check** (`.github/workflows/check.yml`) passa el lint, els tests i el build.
  Si falla, la PR no es pot fusionar.
- Quan es fusiona una PR, el workflow **Deploy** (`.github/workflows/deploy.yml`) publica la web.
  Necessita el secret `FIREBASE_SERVICE_ACCOUNT_MUDANCA_GUAYAKILL` (creat amb `firebase init hosting:github`).
- Les **regles de Firestore** no es publiquen soles (canvien poc i un error et pot deixar sense accés):
  després de fusionar un canvi a `firestore.rules`, executa `npm run deploy:rules`.
- La configuració de `.env` és pública (va dins de la web); no hi posis mai res secret.

```bash
git switch -c feature/el-meu-canvi
# ...canvis...
git commit -am "Descripció del canvi"
git push -u origin feature/el-meu-canvi
gh pr create --fill
```

## Qui hi té accés

A [Firestore → Dades](https://console.firebase.google.com/project/mudanca-guayakill/firestore/databases/-default-/data/~2Fconfig~2Faccess),
document `config/access`, camp `emails` (tipus *array*): un correu de Google per element, en minúscules.
Els canvis hi són efectius a l'instant, sense tornar a publicar res.

## Muntar-la en un altre projecte de Firebase

1. Crea el projecte, activa **Authentication → Google** i crea **Firestore** (`eur3`, mode producció).
2. Registra una app web i posa'n la configuració a `.env`; a `VITE_FIREBASE_AUTH_DOMAIN` posa
   `EL-TEU-PROJECTE.web.app`. Canvia l'ID a `.firebaserc` i a `.github/workflows/deploy.yml`.
3. Crea el document `config/access` amb el camp `emails` (vegeu més amunt).
4. `firebase login`, `npm run deploy:rules` i `npm run deploy`.
5. A Google Cloud → *Credencials* → «Web client (auto created by Google Service)», afegeix
   `https://EL-TEU-PROJECTE.web.app/__/auth/handler` a **URI de redirecció autoritzats**.
6. Google Calendar: [GOOGLE_CALENDAR.md](GOOGLE_CALENDAR.md).

Per provar en local contra el projecte real (en lloc de l'emulador): `npm run dev:prod`.
