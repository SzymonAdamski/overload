# OVERLOAD

Aplikacja do treningu siłowego na Androida i iOS, napisana w Expo i React Native. Układaj plan tygodnia, zapisuj serie i śledź postępy na mapie siły. Rangi ćwiczeń opierają się na szacowanym 1RM. Aplikacja zapisuje dane lokalnie, a po skonfigurowaniu Supabase pozwala synchronizować profil i porównywać wyniki ze znajomymi.

## Zrzuty ekranu z Androida

<p>
  <img src="docs/screenshots/start.png" alt="Ekran powitalny" width="240">
  <img src="docs/screenshots/mapa-sily.png" alt="Ekran główny z mapą siły" width="240">
  <img src="docs/screenshots/trening.png" alt="Zapis serii w trakcie treningu" width="240">
</p>

## Uruchomienie na telefonie

1. Zainstaluj na telefonie **Expo Go** (Google Play / App Store).
2. Zainstaluj zależności poleceniem `npm ci`, a potem uruchom `npm start`.
3. Zeskanuj kod QR z terminala: na Androidzie w Expo Go, na iPhonie aparatem. Telefon i komputer muszą być w tej samej sieci Wi-Fi. Jeśli nie są, użyj `npx expo start --tunnel`.

Sprawdzenie typów: `npm run typecheck`.

## Co jest w środku

| Ścieżka | Co to jest |
| --- | --- |
| `src/data/exercises.ts` | katalog ćwiczeń: udział mięśni, progi rang C/B/A/S/S+ (krotność masy ciała) |
| `src/logic/strength.ts` | 1RM (Epley), korekta o masę, wzrost i płeć, rangi ćwiczeń i partii, ranga ogólna |
| `src/store/store.tsx` | stan zapisywany lokalnie (AsyncStorage): profil, maksy, plany, tydzień, treningi |
| `src/data/friends.ts` | **przykładowi** znajomi do rankingu; w etapie 2 zastąpią ich konta (Supabase) |
| `src/components/` | komponenty z design systemu: Panel, Tape, Btn, Stepper, RankBadge, MuscleMap, LiftScoreCard… |
| `src/screens/` | Onboarding, Start, Partia, Ćwiczenie, Trening (plan tygodnia), Trening na żywo, Podsumowanie, Awans, Ranking, Profil, Edytor planu |

## Jak liczona jest ranga

`wynik = (1RM / masa ciała) × (masa / 75)^(1/3) × (wzrost / 175)^0.5 × współczynnik płci`

Na ekranie widać prostą krotność masy ciała (100 kg / 50 kg = `2.00×`). Ranga liczy się z wyniku skorygowanego, więc lżejsi nie mają przewagi. Ranga partii to średnia ważona rang ćwiczeń, które ją trenują. Ranga ogólna to średnia partii, dla których są dane. Progi są w `exercises.ts` i łatwo je zmieniać.

Rekord z treningu (najlepsze 1RM z serii do 12 powtórzeń) sam aktualizuje maksa. Jeśli ranga rośnie, pokazuje się ekran awansu.

## Etap 2: konta i znajomi (Supabase)

Konfiguracja krok po kroku: [`supabase/SETUP.md`](supabase/SETUP.md). Schemat bazy: [`supabase/schema.sql`](supabase/schema.sql).

| Ścieżka | Co to jest |
| --- | --- |
| `src/cloud/supabase.ts` | klient Supabase; adres i klucz z `.env` (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`) |
| `src/cloud/cloud.tsx` | logowanie Google, synchronizacja profilu i maksów, znajomi (`add_friend` / `remove_friend`) |
| `src/components/account.tsx` | sekcja Konto w profilu: kod `OVL-XXXX`, zaproszenie, dodawanie i usuwanie znajomych |

Bez klucza w `.env` aplikacja działa lokalnie z przykładowymi znajomymi.

## Dalej

- Zmiana pozycji ▲▼ tydzień do tygodnia, powiadomienie „Kuba cię wyprzedził”.
- Ustawienia: długość przerwy, kg/lb.
- Build do sklepów przez EAS (`eas build`); wersja na iOS nie wymaga Maca.

## Wydanie (Google Play)

- Build: EAS (`eas.json`). `preview` → APK do instalacji na telefonie, `production` → AAB do Play.
- Zmienne `EXPO_PUBLIC_SUPABASE_*` są w EAS (środowiska preview/production), bo `.env` nie trafia do buildu w chmurze.
- `npx eas-cli build -p android --profile preview` – testowy APK.
- `npx eas-cli build -p android --profile production` – plik do Play Console.
- Grafiki do sklepu: `store/`, strona z polityką prywatności: `site/`.
- Usuwanie konta wymaga funkcji z `supabase/delete_account.sql`.
