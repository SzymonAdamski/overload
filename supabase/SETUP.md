# Etap 2 – podłączenie Supabase i logowania Google

Projekt: `rrieebtpnkdgzeddemoo` → `https://rrieebtpnkdgzeddemoo.supabase.co`

## 1. Baza (2 min)

Supabase → **SQL Editor** → New query → wklej całą zawartość [`schema.sql`](schema.sql) → **Run**.
Skrypt tworzy tabele `profiles` i `friendships`, zabezpieczenia RLS (każdy widzi tylko siebie i swoich znajomych), kody znajomych `OVL-XXXX` i funkcje `add_friend` / `remove_friend`. Można go uruchomić ponownie.

## 2. Klucz do aplikacji (1 min)

Supabase → **Project Settings → API Keys** → skopiuj klucz **anon** (albo **publishable**) i wklej do `overload-app/.env`:

```
EXPO_PUBLIC_SUPABASE_ANON_KEY=tu_klucz
```

Nie używaj klucza `service_role` / `secret`, bo daje pełny dostęp do bazy z pominięciem zabezpieczeń.

## 3. Google (ok. 10 min)

**a) Google Cloud** – <https://console.cloud.google.com>
1. Utwórz projekt (np. „Overload”).
2. **APIs & Services → OAuth consent screen**: typ *External*, nazwa aplikacji, twój e-mail. W trybie *Testing* dodaj w *Test users* adresy osób, które mają się logować (siebie i znajomych).
3. **Credentials → Create credentials → OAuth client ID** → typ **Web application**.
4. W *Authorized redirect URIs* dodaj:
   `https://rrieebtpnkdgzeddemoo.supabase.co/auth/v1/callback`
5. Skopiuj **Client ID** i **Client secret**.

**b) Supabase**
1. **Authentication → Sign In / Providers → Google** → włącz, wklej Client ID i Client secret → Save.
2. **Authentication → URL Configuration → Redirect URLs** → dodaj:
   - `exp://**` (testy w Expo Go)
   - `overload://**` (zbudowana aplikacja)
   - `http://localhost:8081/**` (wersja w przeglądarce, opcjonalnie)

## 4. Test

```
cd overload-app
npx expo start --clear
```

Profil → **Zaloguj przez Google** → otworzy się przeglądarka → po zalogowaniu wracasz do aplikacji. W profilu pojawi się twój kod `OVL-XXXX`.

Znajomy instaluje aplikację, loguje się i wpisuje twój kod (albo otwiera link z „Zaproś znajomego”). Od tej chwili widzicie się nawzajem w rankingu.

## Jak działa synchronizacja

- Maksy, masa ciała, wzrost, płeć i imię wysyłają się na konto po każdej zmianie.
- Przy pierwszym logowaniu na nowym telefonie maksy z konta i z telefonu łączą się: z każdego ćwiczenia zostaje lepszy wynik.
- Plany i historia treningów zostają na telefonie (do ewentualnego etapu 3).
- Bez logowania ranking pokazuje przykładowych znajomych, a z logowaniem prawdziwych.
