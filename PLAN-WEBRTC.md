# Přenosy v reálném čase (WebRTC): sezení bez internetu

Návrh plánu, stav: **schválený v hrubých rysech** (26. 11. 2026, rozhodnutí na konci). Stav k 4. 12. 2026: etapa 1 (zásilky) je hotová a vydaná (0.6.1);
etapa 0 (průzkum) je hotová až na zápis výsledků zkoušek na telefonech (sezení 6. 12. 2026, itinerář `ITINERAR-TESTU.md`); stránka Test WebRTC umí
spojení A ↔ B (QR nebo zvuk), hvězdu s víc zařízeními (0.6.5) a úsporné SDP (0.6.6, `src/core/webrtc/sdpPack.ts`). Etapy 2 až 8 nezačaly.
Navazuje na dnešní přenosy (kód, soubor, QR, zvuk;
`FORMAT.md` → Přenos postavy a družiny) a na pořadí v `TODO.md` (Wi-Fi / WebRTC → QR na celou obrazovku a tisk → NFC).

## Cíl

U stolu bez internetu propojit zařízení hráčů a vypravěče a posílat si mezi nimi data jedním klepnutím: bez souborů, e-mailů a
opisování kódů. Aplikace zůstává statická PWA bez vlastního serveru; **data nikdy neprocházejí třetí stranou**.

## Požadavky (od uživatele) a návrhy (doplněné)

| # | Požadavek | Kde se řeší |
|---|---|---|
| 1 | Sestavení sezení offline (hotspot, iniciace QR / NFC) | etapy 0, 2, 3, 8 |
| 2 | Hotspot může zřídit kdokoli, nemusí být vypravěč | síť ≠ role (viz Architektura) |
| 3 | Hráč → vypravěč: jedna postava, zpráva, skrytý návrh zkušeností | etapa 4 |
| 4 | Vypravěč → hráč: jedna zpráva či postava | etapa 4 |
| 5 | Vypravěč → všem: zpráva, výprava, záznam sezení | etapa 6 |
| 6 | Rozeslání změn najednou, každému jen to, co je jeho | etapa 5 |
| 7 | Sdílení nezávislé na roli (Háv, Bytost, Cizí postava, Výprava) i mezi vlastními zařízeními | etapy 1, 7 |
| N1 | Zásilky se nikdy nepřijmou bez souhlasu uživatele, vždy se očistí | všechny etapy |
| N2 | Fronta k odeslání a opakování po výpadku (telefon usne, spojení spadne) | etapa 5 |
| N3 | Ilustrace smí tímto kanálem (rozhodnutí z 21. 11. 2026), po částech a s kontrolou | etapa 6 |
| N4 | Ověření, s kým jsem spojen (otisk v QR, případně krátký ověřovací kód) | etapa 2 |
| N5 | Spojení přes internet jako volitelné (veřejný STUN je jen na výslovný souhlas) | etapa 2 |

## Architektura

**Tři vrstvy, každá testovatelná zvlášť.**

1. **Přenosová vrstva (`Transport`).** Rozhraní `send(bytes)`, `onMessage`, `state`. Implementace: WebRTC `RTCDataChannel`
   a paměťová (pro testy). Zná jen bajty, rozděluje na kousky (cca 16 KB), hlídá `bufferedAmount`, zná potvrzení a pořadí.
2. **Protokol sezení.** Obálka `{ v, id, type, from, to?, ts, payload }`. Role a práva nejsou v síti, ale v aplikaci
   (Průvodce / hráč v družině). Typy: `hello` (ohlášení zařízení: jméno, `deviceId`, která ID postav a členů si nárokuje),
   `ack`, `ping`, `zasilka` (nese libovolnou zásilku z vrstvy 3), `stav` (kurzor synchronizace).
3. **Zásilky (`Shareable`).** Jednotný registr druhů obsahu: `kind`, `build`, `sanitize`, `apply` (do schránky k potvrzení),
   popisek pro uživatele. Stávající obálky `revize`, `odpoved`, `druzina`, `predpisy` se **nemění** a jen se do registru
   zapojí; přibudou `bytost`, `cizi-postava`, `hav` (`.drdskin`), `vyprava`, `zapis-sezeni`, `zprava`, `navrh-zkusenosti`.
   Totéž tak jde poslat i souborem či kódem, takže vrstva 3 je užitečná i bez WebRTC.

**Síť a role jsou oddělené.** Hotspot (nebo Wi-Fi) je jen cesta. Na ní běží **uzel sezení** (hub): zařízení, které zobrazuje
pozvánku a přijímá připojení. Bývá to vypravěč, ale nemusí; role Průvodce / hráč platí jen na úrovni družiny. Topologie je
hvězda (každý hráč jedno spojení k uzlu). Po prvním propojení může uzel předávat signalizaci dalším zařízením po
existujících kanálech, takže další hráč nepotřebuje skenovat nic jiného než pozvánku. Spojení hráč–hráč (např. sdílení Hávu) se
domluví přes uzel a vznikne přímo, nebo proběhne přes uzel jako relé (rozhodnout po etapě 0).

**Signalizace bez serveru.** WebRTC vyžaduje výměnu nabídky a odpovědi (SDP). Dělá se mimo síť:
- nabídka jako QR na obrazovce uzlu, odpověď jako QR na obrazovce hráče (naskenuje uzel); tedy dvě skenování na hráče;
- stejný obsah jde přenést kódem `DRD2:`, textem přes libovolný messenger, souborem nebo zvukem (hotové přenosy, přidá se jen
  nový typ obálky);
- **zhuštění**: data channel nepotřebuje celé SDP. Posílá se jen otisk DTLS (32 B), `ufrag`, `pwd` a kandidáti (IP, port) v
  binární obálce kolem 150 až 250 B, ze které se SDP na druhé straně složí podle šablony. Vejde se do jednoho QR dílu a čte se
  rychle. Záloha: celé SDP stlačené (pár set bajtů až 1 KB, vícedílné QR jako dnes).
- otisk DTLS je v QR, takže skenování zblízka zároveň **ověří protistranu**; u textu mimo QR se zobrazí krátký ověřovací kód
  (4 slova či číslice) k porovnání nahlas.

**Žádný STUN/TURN ve výchozím nastavení.** Na hotspotu či Wi-Fi stačí lokální kandidáti. Volba „Povolit veřejný STUN
(spojení přes internet)“ je vypnutá a vysvětlí, že STUN server uvidí IP adresu.

## Rizika a otevřené technické otázky (řeší etapa 0)

1. **mDNS kandidáti.** Chrome i Safari ve výchozím stavu skrývají lokální IP za jméno `xxxx.local`. Na hotspotu to nemusí
   fungovat (izolace klientů, chybí mDNS). Zkoušet: Android ↔ Android, Android ↔ iPhone, počítač ↔ telefon, hotspot z Androidu
   i iPhonu (včetně „maximální kompatibility“), domácí Wi-Fi, host Wi-Fi s izolací. Náhradní řešení: pole „Moje adresa“
   (uživatel opíše IP z nastavení Wi-Fi) a ruční doplnění kandidáta při skládání SDP.
2. **iOS Safari a uspání.** Datový kanál se po zhasnutí displeje přeruší. Návrh: spojení bere jako přechodné, fronta zásilek
   (etapa 5) a automatické obnovení (ICE restart, jinak nová pozvánka). Držení displeje už máme u časomíry.
3. **Web NFC.** Funguje jen v Chrome na Androidu, jen čte a zapisuje **štítky**, mobil-mobil přes něj neposílá a iOS nic.
   Realisticky: štítek (nálepka) s trvalým odkazem na pozvánku do sezení či do aplikace. Dynamická signalizace (kandidáti se
   mění) přes NFC nejde. Proto je NFC až poslední etapa a jen jako zkratka; základem zůstává QR.
4. **Velikost.** Ilustrace a výpravy jsou stovky kB. Kousky s kontrolním součtem, ukazatel postupu, možnost přerušit.
5. **Zátěž a zneužití.** Příchozí obsah je nedůvěryhodný: limity velikosti a počtu, omezení rychlosti, vždy `sanitize*`,
   nic se nepoužije bez potvrzení v schránce (stejný model jako dnešní příjem souboru, `sharedInbox`).
6. **Identita zařízení.** `deviceId` + klíč (WebCrypto, ECDSA P-256) vytvořený při prvním použití, uložený jen v zařízení.
   Párování „Moje zařízení“ si pamatuje veřejný klíč. Do zálohy nepatří (nové zařízení = nová identita).

## Etapy

Každá etapa má vlastní větev a PR do `develop`, vydává se jen na pokyn. Značka stavu: 🚧 rozpracované, ✅ hotové.

| Etapa | Obsah | Ověření |
|---|---|---|
| 🚧 0 | **Průzkum** (zahodit po rozhodnutí): sekce Dílna → Test WebRTC (za zkouškou zvuku; pokyny, zápis zkoušek OK/KO a poznámky přímo v ní), která propojí dvě zařízení přes WebRTC bez serveru a nabídku s odpovědí si předá stávajícím QR (jeden kód, bez střídání dílů) nebo vloženým textem. Zkouší se: hotspot z Androidu a druhý telefon, počítač a telefon na domácí Wi-Fi, iPhone (pokud půjčí), zhasnutý displej, adresy `.local`. Velikost QR se neměří (už vyřešeno u přenosu postavy: díly po 500 znacích, zhuštění). Zkouška střídání dílů QR jen jako vedlejší test pro plné SDP. Na telefon se dostane nasazením (bez místního buildu a HTTPS). Zvuk (audiogram) jako náhradní nosič signalizace | tabulka výsledků v `PLAN-WEBRTC.md`, rozhodnutí uživatele |
| ✅ 1 | **Zásilky** (hotovo, vydáno v 0.6.1). Obálka `obsah` pro `vyprava`, `dobrodruzstvi`, `cizi-postava` a `zprava` (`core/exchange/content.ts`), rozpoznání příchozího textu či souboru včetně bestiáře, Hávu a balíčků postav (`detect.ts`), stránka Dílna → Přijmout obsah a odesílání (výpravy, cizí postavy, zpráva, bytosti; Háv přes Sdílet…). Záznam sezení nemá vlastní druh: je to stávající obálka `druzina` od zvoleného zápisu. Trvalá schránka zpráv se nedělá, zprávy se jen zobrazí (živé doručení řeší etapa 4) | jednotkové testy, E2E |
| 2 | **Spojení 1:1.** Kodek signalizace (zhuštěný i plný), `Transport` (kousky, potvrzení, zpětný tlak), stránka Více → Propojit (zobrazit/skenovat QR, kód, text), ověřovací kód, volba STUN, `hello` | test dvou kontextů Playwright přes smyčku, test protokolu s paměťovým přenosem |
| 3 | **Sezení (hvězda).** Uzel sezení, seznam účastníků a stav spojení, předávání signalizace přes existující kanál, návod na hotspot (Android, iPhone), `hello` s nárokem na postavy a členy (řeší i odložené „ID postav z jiných zařízení“) | E2E tři kontexty, ruční zkouška na telefonech |
| 4 | **Jednotlivé zásilky hráč ↔ vypravěč.** Tlačítko „Poslat vypravěči“ (postava, revize, zpráva, skrytý návrh zkušeností pro spoluhráče) a „Poslat hráči“ (zpráva, postava, odpověď na návrh); příjem do schránky | E2E |
| 5 | **Rozeslání změn.** Tlačítko „Odeslat všem“ u Průvodce: pro každého účastníka se **zvlášť** sestaví jen jeho obsah (jeho postavy, jeho odměny a zkušenosti, tajné odměny jen adresátovi). Kurzor synchronizace u každého zařízení (od kterého zápisu žurnálu už má), fronta k odeslání a opakování po obnovení spojení, souhrn „komu co dorazilo“ | jednotkové testy sestavení pro adresáta (kontrola, že nic cizího neuniká), E2E |
| 6 | **Rozhlas.** Zpráva, výprava, záznam sezení všem; ilustrace po kouscích (rozhodnutí z 21. 11. 2026 to povoluje jen u souboru, exportu a WebRTC) s kontrolním součtem a obnovením přenosu | E2E |
| 7 | **Moje zařízení.** Trvalé párování (veřejné klíče), výběr, co se synchronizuje (revizní deník postav se slučuje stávající analýzou `navazuje` / `jiny-stav`), režim „vedu hru z tabletu a telefonu“: stejná družina a sezení na více zařízeních (poslední zápis vyhrává podle `updated`, časomíra se řídí razítky) | E2E, ruční zkouška |
| 8 | **Dotažení.** QR na celou obrazovku a tisk (pozvánka do sezení na papír), NFC štítek (Android), nápověda „?“, `FORMAT.md` (nová část Přenos v reálném čase, číslo `v`), `CHANGELOG.md`, vydání | ověření na telefonech |

Závislosti: 1 je nezávislá a užitečná sama (dá se vydat dřív). 2 závisí na 0, 3 na 2, 4 až 6 na 1 a 3, 7 na 2 a 1.

### Upřesnění ze 4. 12. 2026

- **Zásilky jdou jakýmkoli kanálem.** Skryté hlasování o zkušenostech (etapa 4) a „odeslat všem“ (etapa 5) se navrhují jako zásilky stejného druhu
  jako dnes (kód, QR, zvuk, soubor), WebRTC je jen další nosič. Díky tomu fungují i s rozbitou kamerou nebo bez WebRTC (hráči po jednom tam a zpět).
- **Identita.** `deviceId` (riziko 6) navíc doplnit o dostatečně dlouhá náhodná `id` objektů (postava, družina, Háv, vyprávění…), aby se
  záznamy z různých zařízení nesrazily; kopii téhož záznamu na dvou zařízeních poznat podle `id` + `updated` a nabídnout sloučení
  (nahradit / ponechat / uložit jako kopii). Při obnově zálohy na jiném zařízení nabídnout „převzít jako moje“.
- **Hotspot a uspání telefonu** zatím neověřeno (zkoušky G7, G8 v `ITINERAR-TESTU.md`); fronta zásilek a obnova spojení (etapa 5) se doplní podle výsledků.
- **Jiná cesta zásilek.** Dobrodružství a výpravy se dnes přenášejí jen souborem a textem; QR ani zvuk je neumějí (zvážit po zkouškách).

## Dopady na formát a pravidla

- Nová obálka protokolu má vlastní číslo `v` (`SESSION_PROTO_VERSION`); starší aplikace spojení srozumitelně odmítne.
- Úložiště: `deviceId` a klíče do lokálního klíče (ne do zálohy); kurzory a fronta k odeslání do nového úložiště
  (DB verze se zvýší, migrace a test podle `FORMAT.md`).
- Soukromí: časomíra a poznámky Průvodce se nikdy nerozesílají; žádný zápis do GoatCounteru z obsahu přenosů.
- Doplnit paměť i `FORMAT.md` při první změně formátu.

## Výměna obsahu mimo sezení

Kromě sezení (hvězda kolem uzlu) existuje druhý, jednodušší případ: **dvě zařízení si přímo vymění obsah**, bez družiny, rolí a
uzlu (kemp, setkání, kamarád). Je to spojení 1:1 z etapy 2 a zásilky z etapy 1, jen bez vrstvy sezení. Posílat jde:
vlastní obsahové balíčky (pravidla, bestiář, které druhý nemá), Bytosti, Cizí postavy, Postavy, Hávy, připravené Výpravy.
Uživatel vybere položky, druhá strana je vidí ve schránce a potvrdí. Proto jsou etapy 1 a 2 použitelné samy a vydávají se před
sezením (etapy 3 až 6).

Pozor na licence: sdílet se smí vlastní obsah a veřejné balíčky ze SRD. Interní balíček Her mocných (lokální, jen pro vlastní
účely) se tímto kanálem **neposílá**; sdílení balíčku je rozdávání, takže export bude u takových balíčků vypnutý.

## Rozhodnutí (26. 11. 2026)

1. Etapa 0 (průzkum, zahozený kód) rozhoduje o zhuštěné signalizaci a o náhradě za mDNS. Souhlas. Testování: více prohlížečů
   a profilů na počítači (smyčka, ověří protokol, ne síť), plus jeden či dva telefony (hotspot).
2. Hráč–hráč je přímé sdílení obsahu mimo sezení (sekce výše), ne relé přes uzel.
3. Vydání jen na pokyn, nejspíš před sezením nebo před zkouškou na vlastních zařízeních.
4. Etapa 7 (Moje zařízení, vedení hry z více zařízení) až po vyzkoušení sezení v praxi. Souhlas.
5. **STUN** (Session Traversal Utilities for NAT) je veřejný server, který zařízení za domácím routerem řekne jeho veřejnou
   adresu, aby se dvě zařízení mohla spojit přes internet. Na jedné Wi-Fi či hotspotu ho nepotřebujeme. Server uvidí IP adresu.
   Zatím: ve výchozím stavu vypnuto, zvážit jen jako volbu „spojení přes internet“ (rozhodne se po etapě 2).
   Související **TURN** (Traversal Using Relays around NAT) by data přenášel přes server; nedělat.

## NFC (doplněno)

- Telefon nemůže webovou aplikací předstírat NFC štítek (emulace karty je jen pro nativní aplikace), takže „klepnutí telefonů“
  nejde. Kód se dá z NFC jen **číst** (štítek) a zapisovat do **fyzických štítků** (jen Chrome na Androidu).
- iPhone (XS a novější) přečte štítek s odkazem i bez aplikace a otevře odkaz; zapisovat umí jen nativní aplikace (např. NFC Tools).
  V PWA na iPhonu se tedy štítek jen „klepne“ a otevře odkaz do aplikace.
- Použití pro nás: uzel (Android) zapíše na štítek pozvánku (zhuštěná nabídka kolem 200 B) a hráči ji klepnutím načtou místo
  skenování prvního QR. Odpověď hráče se pořád vrací QR, kódem nebo zvukem, takže je to zrychlení, ne náhrada.
- Vhodné štítky: **NTAG215** (504 B) nebo **NTAG216** (888 B). Pozor na „1K/4K“: to bývá MIFARE Classic, které prohlížeč ani
  iPhone jako NDEF nečtou; kupovat výslovně NTAG a typ NDEF. Kapacita 2k/4k není potřeba.

## Nápad na později: NFC žetony (jiná větev aplikace)

Ano, jde to. Levný štítek NTAG213 (144 B) nese odkaz nebo ID (např. odkaz na Bytost, postavu, předmět či kouzlo). Klepnutí otevře
záznam v aplikaci; iPhone to umí bez aplikace, uvnitř aplikace čte štítky jen Chrome na Androidu. Do aplikace by přibylo „Načíst
žeton“ a zápis žetonů (Android). Zapsat do `TODO.md`, nedělat před sezením.

## Zkoušky zvuku (první naměřené, 4. 12. 2026)

Vypravěč má dva testovací telefony: hlavní Samsung A52s 5G (Android 14, Firefox) a druhý iPhone 8 Plus (iOS 16.7.16, Safari, rozbitý foťák).
- A52s → iPhone 8 Plus: všech 9 režimů 3/3, špička −1 dB (reproduktor A52s je silný, iPhone slyší dobře).
- iPhone 8 Plus → A52s: AFSK 300 2/3, AFSK 600 0/3, AFSK 1200 0/3, 16-QAM 1200 0/3; BPSK 800, QPSK 1200, 8-PSK 1200, OFDM QPSK a OFDM 16-QAM 3/3.
- Příčina: reproduktor iPhonu 8 Plus je v pásmu 500 až 2000 Hz o 20 až 25 dB slabší než nad 3 kHz; AFSK používá tóny 1200 až 2400 Hz.
- Důsledek: spolehlivě nesou PSK a OFDM; AFSK a 16-QAM 1200 mezi těmito telefony ne. Zvážit, zda aplikace u zkoušky nabídne jen režimy, které prošly. Oba směry jsou změřeny, zbývají jiné vzdálenosti a hlasitosti. Podrobnosti v `ITINERAR-TESTU.md`.
