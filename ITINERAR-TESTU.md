# Itinerář zkoušek přenosů (sezení v neděli 6. 12. 2026)

Verze aplikace: **0.6.7**. Mezi A52s (V) a iPhonem 8 Plus (T) si vypravěč může většinu zkoušek projít sám, hráči H1 až H3 se přidají až na sezení. Vytiskni a odškrtávej. U každé zkoušky zapiš výsledek **OK** nebo **KO** a u KO krátkou poznámku (co se stalo, jaká zařízení, jaký systém).

## Zařízení a značení

Zapiš, co máte k dispozici a jak je budeš v tabulkách značit.

| Značka | Zařízení | Systém / prohlížeč |
|---|---|---|
| **V** | vypravěč (já), hlavní mobil Samsung A52s 5G | Android 14, Firefox |
| **T** | druhý testovací mobil vypravěče, iPhone 8 Plus (rozbitý foťák, QR snímá jen s námahou) | iOS 16.7.16, Safari |
| **H1** | hráč 1 | ____________ |
| **H2** | hráč 2 | ____________ |
| **H3** | hráč 3 | ____________ |

Než začneš: u všech otevři aplikaci a nainstaluj ji na plochu (PWA), pokud to chcete. Zapni hlasitost a povol kameru a mikrofon (Safari se ptá až při prvním použití).

## Co kterým kanálem jde (podle kódu verze 0.6.6)

| Obsah | Odeslání | Příjem |
|---|---|---|
| Postava (změny) | kód, QR, soubor, Sdílet…, zvuk | vložit kód, soubor, QR kamera, zvuk |
| Odpověď vypravěče | kód, QR, Sdílet… | jako postava |
| Družina | kód, QR, soubor, Sdílet…, zvuk | jako postava |
| Dobrodružství, výprava, cizí postava, zpráva | soubor, kód, Sdílet… | soubor, vložit kód, QR kamera |
| Bytosti | soubor, kód | soubor, vložit kód |
| Háv | soubor, Sdílet… | soubor |
| Ilustrace, záloha | jen soubor | jen soubor |
| WebRTC | jen stránka Test WebRTC (spojení, ping, zprávy), obsah se zatím nepřenáší | – |

**Zatím nejde:** přenos obsahu přes WebRTC. Nově po 0.6.6 (nevydáno): dobrodružství, výpravy a zprávy přes QR a zvuk, hlas o zkušenostech (zásilka hráč → Průvodce).

## A. Postava: hráč → vypravěč

Hráč: Postavy → postava → Sdílet…. Vypravěč: Postavy → Import.

| # | Kanál | Kombinace | OK | KO | Poznámka |
|---|---|---|---|---|---|
| A1 | QR | H1 → V | ☐ | ☐ | |
| A2 | QR | H2 → V | ☐ | ☐ | |
| A3 | Zvuk (Vysílat zvukem / Zvuk) | H1 → V | ☐ | ☐ | |
| A4 | Zvuk | H2 → V | ☐ | ☐ | |
| A5 | Soubor (Sdílet… / AirDrop / Messenger) | H1 → V | ☐ | ☐ | |
| A6 | Zkopírovaný text (zpráva) | H2 → V | ☐ | ☐ | |

## B. Odpověď vypravěče → hráč

Vypravěč po přijetí změn potvrdí rozhodnutí a pošle odpověď. Hráč ji vloží v Importu.

| # | Kanál | Kombinace | OK | KO | Poznámka |
|---|---|---|---|---|---|
| B1 | QR | V → H1 | ☐ | ☐ | |
| B2 | QR | V → H2 | ☐ | ☐ | |
| B3 | Zkopírovaný text | V → H1 | ☐ | ☐ | |

## C. Družina: vypravěč → hráči (série QR)

Vypravěč: Družiny → družina → Sdílet…. Hráči: Postavy → Import → kamera.

| # | Kanál | Kombinace | Počet QR | OK | KO | Poznámka |
|---|---|---|---|---|---|---|
| C1 | QR (celá družina) | V → H1 + H2 naráz (oba snímají z jednoho displeje) | | ☐ | ☐ | |
| C2 | QR (jen nové zápisy) | V → H1 | | ☐ | ☐ | |
| C3 | Soubor | V → H3 | – | ☐ | ☐ | |
| C4 | Zvuk | V → H1 | – | ☐ | ☐ | |

Ověř: tabulka „Obsah“ v Sdílet… ukazuje správný počet členů a zápisů; hráči po přijetí mají družinu s rolí hráč.

## D. Družina: hráč → hráč (nové v 0.6.6)

Hráč, který družinu dostal: Sdílet… → **Předat družinu dál**.

| # | Kanál | Kombinace | OK | KO | Poznámka |
|---|---|---|---|---|---|
| D1 | QR | H1 → H2 | ☐ | ☐ | |
| D2 | Soubor / text | H2 → H3 | ☐ | ☐ | |

Ověř: příjemce vidí „Kopii družiny předává hráč…“; návrhy zápisů se nepřenesou; po opakovaném přijetí je „Beze změny“.

## E. Návrhy zápisů: hráč → vypravěč

| # | Kanál | Kombinace | OK | KO | Poznámka |
|---|---|---|---|---|---|
| E1 | QR nebo text | H1 → V (návrh zápisu) | ☐ | ☐ | |
| E2 | Schválení a zamítnutí u vypravěče, pak družina zpět | V → H1 | ☐ | ☐ | |

## F. Dobrodružství, výprava, zpráva (QR a zvuk nově po 0.6.6)

Vypravěč: Výpravy → Sdílet dobrodružství. Hráč: Dílna → Přijmout obsah.

| # | Kanál | Kombinace | OK | KO | Poznámka |
|---|---|---|---|---|---|
| F1 | Soubor | V → H1 | ☐ | ☐ | |
| F2 | Text | V → H2 | ☐ | ☐ | |
| F3 | Zpráva (kód nebo soubor) | V → H1 | ☐ | ☐ | |
| F4 | QR (Sdílet → Ukázat QR, příjem: Přijmout obsah → Naskenovat QR) | V → H1 | ☐ | ☐ | |
| F5 | Zvuk (Vysílat zvukem, příjem: Přijmout zvukem) | V → H2 | ☐ | ☐ | |

## G. WebRTC: nové úsporné spojení (Dílna → Test WebRTC)

A = vypravěč (tlačítka „Vytvořit QR“ / „Vytvořit AG“), B = hráč („Připojit QR“ / „Připojit AG“).
Zapiš, jak velký byl QR (kolik dílů) a jestli šel naskenovat na první pokus.

| # | Postup | Kombinace (A → B) | Dílů QR | OK | KO | Poznámka |
|---|---|---|---|---|---|---|
| G1 | QR | V → H1 | | ☐ | ☐ | |
| G2 | QR | V → H2 (jiný systém) | | ☐ | ☐ | |
| G3 | Zvuk (AG) | V → H1 | – | ☐ | ☐ | |
| G4 | Zvuk (AG) | V → H2 | – | ☐ | ☐ | |
| G5 | Přidat třetí zařízení (A: „Přidat další“) | V → H1, H2, H3 | | ☐ | ☐ | |
| G6 | „Zpráva všem“ od A, odpověď od B přeposlána ostatním | | – | ☐ | ☐ | |
| G7 | Zhasnout displej na 30 s a poslat ping (spojení přežije?) | iPhone | – | ☐ | ☐ | |
| G8 | Hotspot bez internetu | V jako hotspot | | ☐ | ☐ | |

Zapiš do tabulky „Zkoušky“ na stránce, ať výsledky zůstanou v aplikaci.

## H. Záloha (soubory)

| # | Zkouška | OK | KO | Poznámka |
|---|---|---|---|---|
| H1 | Stáhnout zálohu a obnovit na čisté instalaci (Knihovna → Záloha) | ☐ | ☐ | |
| H2 | Háv / ilustrace postavy přes soubor | ☐ | ☐ | |

## Pozorování a nápady

Co se děje při usnutí telefonu, co by se dalo zjednodušit, co chybělo:

&nbsp;

&nbsp;

&nbsp;

&nbsp;

## Souhrn

| Kanál | Funguje na všech | Funguje částečně (kde) | Nefunguje (kde) |
|---|---|---|---|
| QR (1 dílek) | ☐ | | |
| QR (série) | ☐ | | |
| Zvuk | ☐ | | |
| Soubor / Sdílet… | ☐ | | |
| Text | ☐ | | |
| WebRTC přes QR | ☐ | | |
| WebRTC přes zvuk | ☐ | | |

## Předběžné výsledky zvuku (4. 12. 2026, V ↔ T, bez dalších hráčů)

Zkouška zvuku v Dílně (3 zkušební rámce na režim). Telefony vedle sebe, vysílá jeden a druhý poslouchá.

| Cesta | AFSK 300 | AFSK 600 | BPSK 800 | AFSK 1200 | QPSK 1200 | 8-PSK 1200 | 16-QAM 1200 | OFDM QPSK | OFDM 16-QAM |
|---|---|---|---|---|---|---|---|---|---|
| V → T (A52s vysílá, iPhone poslouchá) | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| T → V (iPhone vysílá, A52s poslouchá) | 2/3 | 0/3 | 3/3 | 0/3 | 3/3 | 3/3 | 0/3 | 3/3 | 3/3 |

Naměřené úrovně tónů (dB, nejvyšší úroveň):

| Hz | 500 | 1000 | 1500 | 2000 | 3000 | 4000 | 6000 | 8000 | špička |
|---|---|---|---|---|---|---|---|---|---|
| T (poslech A52s) | −30 | −15 | −18 | −16 | −10 | −8 | −16 | −21 | −1 |
| V (poslech iPhonu) | −30 | −30 | −29 | −21 | −12 | −8 | −5 | −5 | −5 |

Poznámky: reproduktor iPhonu 8 Plus je pod asi 2 kHz o 20 až 25 dB slabší než nad 3 kHz (A52s ho slyšel jen na −30 až −21 dB). Režimy AFSK pracují s tóny 1200 až 2400 Hz a právě ty na A52s selhaly, režimy s nosnou kolem 3 kHz a OFDM prošly. 16-QAM 1200 selhal pravděpodobně pro nízký odstup signálu od šumu. Oba směry jsou tedy změřeny; zatím chybí jiné vzdálenosti, hlasitosti a polohy telefonů.
