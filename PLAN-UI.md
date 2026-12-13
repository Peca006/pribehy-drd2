# Audit a plán úprav UI

Stav: **návrh, odsouhlasený po částech** (všechny otevřené otázky uzavřeny 8. 12. 2026; závazné etapy U0 a U1) (verze 0.6.7, 8. 12. 2026). Po odsouhlasení se z dokumentu stane závazný plán a hotové etapy se
budou odškrtávat (stejně jako u ostatních `PLAN-*.md`).

## 1. Jak byl audit dělán a co nepokrývá

- Aplikace spuštěná z `develop`, projitá v prohlížeči na **375×812 (telefon na výšku)**, **812×375 (na šířku)** a **1280×800
  (počítač)**, s ukázkovými daty a se vzhledem **Podzemí** (Háv, který se na telefonu používá jako výchozí).
- Obrazovky, které jsem viděl naživo: Postavy (seznam, detail), Družiny (seznam, detail), Výpravy (přehled), Tvorba postavy
  (krok Povolání), Příručka (seznam kapitol, čtení kapitoly), Bestiář (seznam), Grimoár (prázdný), Sluj, Dílna.
- Doplněno čtením zdrojů a počítáním (styly, třídy, názvy tlačítek, velikosti ovládacích prvků).
- **Neviděl jsem naživo:** Vedení výpravy (`RunView`), Hru (časomíra), Konflikt, Nové sezení, editor postavy, dialogy výroby /
  léčení / kouzel, Šatník a Švadlenu, Přijmout obsah, Sdílet. Závěry o nich vycházejí jen z kódu a je potřeba je při práci na
  příslušné etapě ověřit.
- Nehodnotím obsah ani pravidla, jen UI. Číselné údaje jsou měřené, ne odhadnuté.

## 2. Celkový dojem

Aplikace je **funkčně bohatá a technicky velmi důsledná** (téma přes tokeny, Háv, dostupnost, offline). Vizuálně je
konzistentní tam, kde ji drží společné základy (`.panel`, tlačítka, dialogy, rámy z Hávu). Slabiny jsou jinde: **informační
architektura a hustota obsahu na malé obrazovce**. Aplikace roste po funkcích (každý modul si poskládal vlastní stránku), ale
nemá vrstvu sdílených vzorů stránky (hlavička, sekce, prázdný stav, řádek akcí, pole formuláře). Proto se stejné věci řeší
pokaždé trochu jinak.

Stručně: **jádro je dobré, slabiny se opakují a jdou opravit systémově, ne obrazovku po obrazovce.**

## 3. Silné stránky (co zachovat a rozšiřovat)

1. **Tokeny a Háv.** V komponentách jsou jen 6 pevných barev (QR, zoom, šachovnice průhlednosti), vše ostatní jde přes
   `--drd-*`. Světlý i tmavý motiv i Háv fungují bez zásahu do komponent. To je nadstandardní.
2. **Dolní lišta a polohy lišty.** Čtyři cíle na dosah palce, přišpendlené okraje, posuvný střed se stínem na hraně, na šířku
   se lišta sama změní na svislý pruh vlevo. Lišta si pamatuje poslední polohu v sekci (Postava → naposledy otevřená postava).
3. **Čtení Příručky** je dobře čitelné: rozumný řádek, jasné nadpisy, „Zpět“ a „Kapitoly“ nahoře.
4. **Tvorba postavy jako průvodce** s kroky nahoře, počítadlem „Zbývá: 3“ a rozpracovaným konceptem.
5. **Zdroje (Tělo, Duše, Vliv)** jsou nejlépe navržená část: − / hodnota / + / **blok políček**, výrazné stavy. Políčka (řádky po třech, sloupce podle počtu) ukazují najednou plná (dostupné Zdroje), prázdná (vyčerpané) a zjizvená (neobnovitelné) a jejich součet je maximum vlastnosti. Jizva se zasazuje klepnutím prstem na celý blok, nezáleží na konkrétním políčku (proto je cíl jedna plocha 29×44, ne každé políčko zvlášť). Při změnách se tato logika zachovává; ověřeno jen prstem na telefonu, myší na počítači ne.
6. **Potvrzení destruktivních akcí** je všude (Smazat postavu? s popisem následku) a text říká, co se stane.
7. **Nápověda „?“** u sekcí (37 souborů) rozbalí kontextovou nápovědu přímo v místě. Dobrý vzor pro učení bez opuštění stránky.
8. **Dostupnost:** tlačítka mají `aria-label` s kontextem („Čerpat Tělo“), `aria-current` na liště, role `status`.
9. **Čeština a tón** jsou příjemné a tematické (Sluj, Dílna, Švadlena, Grimoár), nadpisy jsou věcné.

## 4. Slabiny podle závažnosti

Značky: 🔴 chyba nebo bariéra · 🟠 výrazný problém hierarchie či konzistence · 🟡 kosmetika a zlepšení.

### 4.1 Chyby a bariéry (🔴)

| # | Nález | Důkaz |
|---|-------|-------|
| B1 | **Vyhledávací pole (`type="search"`) nemají žádný styl.** Globální CSS (`app.css`) stylizuje jen `type=text`, `number`, `textarea`, `select`. Pole v Příručce, Bestiáři a Sluji jsou 21 px vysoká, s hranou prohlížeče, vedle 44px polí jinde. Tlumený zástupný text má kontrast ≈ 2,3 : 1. | měřeno: výška 21 px, pozadí `#3b3b3b`, placeholder `#757575` |
| B2 | **Potvrzovací dialog přežije přechod na jinou stránku.** Otevřel jsem „Obnovit ukázková data?“ v Dílně, přešel adresou na Postavy a dialog zůstal nad cizí stránkou. Je to globální stav (`confirm.svelte.ts`) bez vazby na trasu. Riziko: potvrzení akce v jiném kontextu, než ve kterém vzniklo. | pozorováno |
| B3 | **Banner „Balíčky jsou ve starší podobě“ zabírá čtvrtinu obrazovky telefonu** (≈ 210 px z 812, nad lištou, přilepený). Při krátkém okně nebo na šířku zakryje většinu obsahu. Má dvě tlačítka pod sebou a víceřádkový text. | pozorováno |
| B4 | **Hraniční ovládací prvky (zúženo 9. 12. 2026).** Původně jsem označil za chybu „?“ (32×26), políčka Zdrojů (29×44) a − / + (38×40). Podle WCAG 2.2 AA (2.5.8) stačí 24×24 px, takže všechny splňují; 44 px je doporučení platforem (AAA). Uživatel je zkoušel na telefonu bez potíží a „?“ je málo používaná funkce. **Zůstává jen** výška řádků `<summary>` (Iniciativa, Postup vyhodnocení, rozbalovací sekce) ≈ 24 px, tedy přesně na hranici. Velikost prvků jde místo toho řešit volbou uživatele (6.1, Hustota). | měřeno |

### 4.2 Hierarchie a struktura obrazovek (🟠)

| # | Nález | Důkaz |
|---|-------|-------|
| H1 | **Detail postavy je jedna ~3 600 px dlouhá stránka (4,4 obrazovky)** s 77 ovládacími prvky. Pořadí: záhlaví → akce → ilustrace → Zdroje → Hod (≈ 700 px, celá obrazovka) → Povolání → Schopnosti → Výbava → Historie. Při hře potřebuje hráč Zdroje a Hod, při tvorbě a odpočinku výbavu a schopnosti, a přitom mezi nimi musí scrollovat. Nic se při scrollu nepřipíná, takže Zdroje po sjetí k výbavě zmizí. | měřeno: výška 3 018–3 600 px |
| H2 | **Ilustrace postavy jsou nahoře, před hrou**, přestože jsou nepovinné a málo používané. Tlačítko „+ Přidat ilustrace“ s vysvětlením zabírá ≈ 90 px na prvním místě, než se dojde k čemukoli důležitému. Bez ilustrace je to jen šum. | pozorováno |
| H3 | **Dvě sady akcí v záhlaví detailu postavy.** „Upravit / Vylepšit / Sdílet…“ jsou tři stejně velká tlačítka bez zdůraznění cíle; „Vylepšit“ (postup za zkušenosti) a „Upravit“ (návrh změn) jsou pro nováčka těžko rozlišitelné. Nejde z nich poznat, co je každodenní a co vzácné. | pozorováno |
| H4 | **Sluj je koš na různorodé věci.** Skrývá pravidla (Příručka), bestiář, Grimoár, vyhledávání, nastavení, zálohu, Šatník, Švadlenu, Přijmout obsah, nápovědu a O aplikaci. Pro čtení pravidel u stolu (častá akce) je to ikona „jeskyně“ a dvě klepnutí; pro nastavení (vzácné) je to třetí úroveň (Sluj → Dílna → sekce). Název „Sluj“ nevypovídá o obsahu. | pozorováno |
| H5 | **Dílna míchá tři nesouvisející věci**: nastavení (jméno, lišta, odkazy), data (balíčky, záloha, ukázková data) a **vývojářské testy** (Zkouška zvuku, Test WebRTC) pod nadpisem „Pomůcky“. Ten název se přitom v aplikaci jinde používá pro pomůcky hry (léčení, výroba, kouzla). Zkoušky jsou pro testery, ne pro hráče, ale sedí vedle Zálohy. | pozorováno, `Dilna.svelte` |
| H6 | **Na stejnou věc je víc cest.** Příjem souboru / kódu / QR je na čtyřech místech („Import…“ u Postav, „Import družiny nebo postavy…“ u Družin, „Importovat…“ v Grimoáru, „Přijmout obsah“ v Dílně) a navíc dva různé importéry (`#/postavy/import` a `#/prijmout`). „Import / export“ má ještě Bestiář. Uživatel neví, kam co patří. | pozorováno, odkazy |
| H7 | **Družina: nejdůležitější obsah je dole.** Pořadí: název → role → 4 akce → Výpravy družiny → Žurnál → **Členové** → Nastavení. Členové jsou jádro družiny, ale jsou pod dvěma sekcemi, které bývají prázdné. Název družiny je holé textové pole místo nadpisu, takže vypadá jako formulář, ne jako stránka. | pozorováno |
| H8 | **Bestiář: filtry zaberou první obrazovku.** Hledání, 7 chipů druhů, 9 ikon prostředí, řazení a dvě tlačítka předcházejí prvnímu výsledku, který je až na samém okraji (y ≈ 780 z 812). Ikony prostředí jsou bez popisku a jedna je prázdná. Počet výsledků je až pod filtry. | pozorováno |
| H9 | **Výpravy: tři vrstvy stejných nadpisů a prázdných stavů.** „Co teď vedu“, „Dobrodružství“, „Výpravy“ jsou stejně velké h2 a každá je na čerstvé instalaci prázdná. Formulář „Název + Nová“ je pod prázdným textem. Dvě téměř stejné věci (Dobrodružství vs. Výprava) se vysvětlují teprve dlouhým úvodem. | pozorováno |

### 4.3 Konzistence napříč moduly (🟠 / 🟡)

| # | Nález | Důkaz |
|---|-------|-------|
| K1 | **Žádná sdílená vrstva rozvržení.** `app.css` definuje jen tlačítko, panel, dialog, pole a `hr`. Třídy `.row`, `.actions`, `.check`, `.chips`, `.head`, `.bar`, `.grid` jsou definované znovu v desítkách komponent (99 ze 114 souborů má vlastní `<style>`). Mezery, zarovnání a zalamování se tak od modulu k modulu liší. | `class="actions"` 51×, `row` 48× |
| K2 | **Typografická škála neexistuje.** Velikosti písma jsou po komponentách: 0,75 / 0,8 / 0,85 / 0,9 / 1,1 / 1,15 / 1,25 / 1,5 / 1,6 / 2,2 rem + několik `em`. Deset odlišných hodnot bez pojmenování. | grep |
| K3 | **Nadpisy sekcí nejsou jednotné.** V detailu postavy jsou Zdroje, Hod, Hotovost, Lektvary, Nástrahy jen tučný text (`<div>`, ne nadpis), zatímco Povolání, Zvláštní schopnosti, Výbava jsou `h2`. Sekce uvnitř panelů a mimo ně vypadají jako dva různé systémy; čtečka obrazovky skáče mezi úrovněmi. | strom stránky |
| K4 | **Tlačítko „Nová/Nový“ je pokaždé jinde.** Postavy: nahoře odkaz „Nová“ → tvorba. Družiny: dole formulář „Název + Nová“ (vytvoří rovnou). Výpravy: dole dva formuláře. Bestiář: nahoře odkaz „Nová“. Grimoár: nahoře tlačítko „Nový…“. Vzor akce „vytvořit“ není jeden. | pozorováno |
| K5 | **Tlačítko Zpět má pět podob:** `Zpět`, `Zpět na seznam` (10×), `Zpět na přehled`, `‹ Postavy`/`‹ Družiny`/`‹ Sluj`/`‹ Dílna` (podle místa), `Zpět do Příručky`. V Příručce jde o `button`, jinde `a.btn`. Nově existuje `BackButton` (vrací tam, odkud se přišlo), ale používá se jen v Šatníku a Švadleně. | grep `<nav>` |
| K6 | **Slovesa pro odstranění se míchají:** `Smazat` (jen u trvalého smazání záznamu), `Odebrat` (z kolekce), `Odstranit`, `Zahodit` (rozpracované) jsou použity v jedné a téže funkci bez pravidla (např. „Odstranit ukázková data“, „Odebrat ilustraci“, „Smazat bytost“). Potvrzení je ale vždy. | grep |
| K7 | **Název záložky ≠ název stránky.** Záložky: Postava, Družina, Výpravy, Sluj. Stránky: Postavy, Družiny, Výpravy, Sluj. Singulár vs. plurál způsobuje drobné zaškobrtnutí a u „Postava“ je navíc skok na naposledy otevřenou postavu, ne na seznam. | pozorováno |
| K8 | **Ovládací prvky stejné role mají různý tvar:** „Skrýt“ u banneru je text, „Skrýt upozornění“ u tvorby je ikona ✕; filtry jsou jednou chipy (Bestiář), jednou tlačítka s počtem v závorce (Grimoár), jednou skupina přepínačů (Hod); rozbalování je `<summary>` s trojúhelníkem a v jiných místech panel s tlačítkem „+ Nový zápis“. | pozorováno |
| K9 | **Prázdné stavy jsou suchá věta** („Žurnál je zatím prázdný.“, „Družina zatím nemá členy.“) bez další akce. Nikde není ilustrace, ani výzva „Přidejte prvního člena“ s tlačítkem na místě. | pozorováno |
| K10 | **Nativní prvky bez stylu:** `<input type=file>` v záloze (šedé „Vybrat soubor“ vedle tmavého Hávu), `<select>` a zaškrtávátka bez společného vzhledu. Působí jako přepsání z jiné aplikace. | pozorováno |
| K11 | **Název role se míchá:** „Průvodce“ (titul z Příručky, ≈ 130×) vs. „vypravěč“ (≈ 45×) v textech UI i dokumentech. Viz 6.2b. | grep |

### 4.4 Rozložení na různých rozlišeních (🟡)

- **Počítač (1280 px):** obsah je jeden sloupec široký 44 rem, uprostřed, po stranách prázdno. Detail postavy by na počítači
  unesl dva sloupce (hra | popis a výbava), dnes zůstává 3 600 px dlouhý. Levý svislý pruh lišty ale funguje dobře.
- **Na šířku v telefonu (812×375):** svislý pruh je dobrá volba, ale obsah má jen ≈ 270 px na výšku. Připnutý banner a hlavička
  Hávu (≈ 55 px) pak ubírají další prostor. Na výšce 375 px chybí způsob, jak je skrýt automaticky.
- **Tablet:** nezkoušeno, předpoklad stejný jako počítač (jeden sloupec).

## 4a. Co z pravidel plyne pro UI (smyčka hry)

Pro představu o tom, k čemu mají obrazovky sloužit, jsem přečetl klíčové kapitoly SRD v `content-packs/srd/`
(Základní pravidla, Složitější situace, Příprava a vedení hry, Zkušenosti). Z nich plyne, co se při hře opakuje a co ne.

**Hráč u stolu (opakuje se každých pár minut):**

1. Popíše záměr, hráči rozhodnou, zda hod vůbec dává smysl (kostky nerozhodují, *zda* jde akci provést).
2. Vybere dovednost, tedy **povolání** (hod = 2k6 + úroveň povolání).
3. Hod určí jen úspěch (≥ 9, nebo víc než soupeř), jinak hrozí neúspěch.
4. Při hrozbě **vyčerpání**: platí se tolik **Zdrojů** (Tělo, Duše, Vliv), kolik je **Ohrožení**, a Ohrožení vzroste o 1.
5. K tomu **manévry** (Obrana, Rozsáhle, Přesně, Mocně, Lstivě), **Výhoda** (žolík, mizí na konci konfliktu), **Jizva**
   (z nepřítele nebo z rozhodnutí hráče, snižuje zdatnost) a **odpočinek**.

Důsledek: trojice **Zdroje + Hod + Ohrožení / Výhoda** je jeden celek a je to to nejpoužívanější v celé aplikaci. Dnes
jsou Zdroje a Hod rozdělené ≈ 340 px a Ohrožení s Výhodou jsou až pod výsledkem hodu. Ve smyčce hry je vyčerpání *hlavní
rozhodnutí hráče*, takže u výsledku hodu musí být vždy vidět, kolik Zdrojů zbývá a co vyčerpání stojí (aplikace to už umí:
„Vyčerpání stojí N“, tlačítko Vyčerpat).

**Odpočinek (zjištěno ve zdrojích, upřesněno uživatelem 8. 12. 2026):** pravidla rozlišují **běžný odpočinek** (na výpravě,
obnoví typicky 3 Zdroje libovolně rozložené, množství se může lišit, volitelně 1 až 5) a **kvalitní odpočinek** (mezi
výpravami, všechny Zdroje do zdatnosti sníženě o Jizvy). V aplikaci hráč běžný odpočinek dělá ručně tlačítky − / + u
Zdrojů (vlastní uvážení) a tlačítko **Obnovit** je kvalitní odpočinek: v kódu (`Resources.svelte`, `rest()`) vynuluje
čerpání a dočasné Zdroje z Jizev. **Jizvy nehojí** a to odpovídá pravidlům: Jizva se hojí mezi výpravami odhadem (pravidla
nemají pevný postup) nebo na výpravě léčením (dovednosti); zdatnost snížená Jizvou zůstává, dokud se Jizva nezahojí.
Hojení Jizev je v aplikaci zvlášť (Zahojit / Léčení u Jizvy, zapisuje se do deníku).

**Konflikt (kola, iniciativa):** pořadí hlášení akcí podle iniciativy, jedna akce na kolo z iniciativy plus akce z obrany,
vyřazení a opuštění konfliktu. Pro Průvodce je to ukazatel „kdo je na řadě“, což odpovídá stránce Konflikt a Hra (časomíra).
Na telefonu by měl být kolem konfliktu připnutý pruh „Kolo N · na řadě: X [Další]“.

**Průvodce (jiný rytmus):** příprava mimo hru (dobrodružství → výpravy → příhody, cizí postavy, prostředí) a vedení hry
(uzlové body, příhody, odměňování zkušenostmi; Sudba, Jizvy a vyřazení u bytostí). Příprava je „psací“ úloha (formuláře,
klidné, často na počítači), vedení je „stolní“ úloha (rychlé odškrtávání, jedna ruka). Tomu odpovídají dnešní dvě půlky
Výprav, ale obě jsou v jedné stránce s jedním stylem; příprava a vedení by se měly vizuálně lišit (viz 6.4).

**Co je naopak vzácné:** tvorba a postup postavy (jednou za několik sezení), sdílení, záloha, Háv. Patří o úroveň hlouběji,
což potvrzuje návrh ve 6.2 a 6.3.

## 5. Principy pro přepracování

Návrhy níže vycházejí z těchto pravidel, ke kterým se budeme při diskusi vracet:

1. **Co potřebuji u stolu, je na dosah** (kostka, Zdroje, pravidlo). Co dělám jednou za sezení nebo jednou za čas
   (sdílení, záloha, ilustrace, Šatník), je o úroveň hlouběji.
2. **Jeden vzor, jedno místo.** Stejná role = stejný tvar a stejné místo (vytvořit, zpět, smazat, nápověda, prázdný stav).
3. **Nadpis říká, kde jsem; první obrazovka říká, co dělat.** Počítám s tím, že na telefonu se vejde ≈ 600 px obsahu.
4. **Sdílené prvky v jádru (`app.css`, `src/ui/`), ne v modulech.** Moduly skládají, nevymýšlejí.
5. **Nic nerozbít na Hávech.** Všechny nové prvky používají tokeny, role Hávu zůstávají stejné.

## 6. Návrhy řešení

### 6.1 Sdílené stavební prvky (základ všeho dalšího)

Nové v `app.css` a `src/ui/`:

- **Tokeny škály:** `--drd-fs-xs/sm/md/lg/xl` (0,75 / 0,875 / 1 / 1,25 / 1,75 rem), `--drd-space-1…6`, `--drd-tap` (44 px).
  Existující hodnoty se postupně převedou; Háv je může přepsat jako ostatní tokeny.
- **Hustota ovládacích prvků (volba uživatele, doplněno 9. 12. 2026):** token `--drd-tap` (minimální výška a šířka
  tlačítek, polí a řádků `<summary>`) a `--drd-space-*` se škálují jednou volbou **Velikost ovládacích prvků:
  Kompaktní / Standardní / Velké / Podle Hávu**. Kompaktní má menší prvky a mezery pro ty, kdo mají jemnější motoriku
  i zrak a chtějí víc obsahu na obrazovce; Velké pro ty, kdo potřebují větší cíle. Platí pro zařízení, Háv může nabídnout
  výchozí hodnotu, volba uživatele ji přepíše (stejný vzor jako `settings.navPosition`). Tokeny vznikají v U1; přepínač je v
  Nastavení (Sluj, U2), (volba „Řádky políček Zdrojů: 3 / 2“ ze 6.3b se ruší); do té doby jde jen o výchozí „Standardní“ (dnešní velikosti, bez změny vzhledu).
- **`PageHeader`** (nadpis h1 + volitelně „?“ + jedna hlavní akce vpravo + volitelně Zpět). Nahradí ruční kombinace
  `<nav>` + `<h1>` + tlačítka. Jediné místo pro „Nová“.
- **`Section`** (h2 se stejnou mezerou, volitelně „?“ a akcí vpravo, volitelně sbalitelná). Zastoupí volné `<div>` s tučným
  textem (K3) i rozdílné `h2`/`h3`.
- **`EmptyState`** (jedna věta + jedna akce): „Družina zatím nemá členy. [Přidat člena]“.
- **`Field`** (popisek + pole + nápověda + chyba), **`Actions`** (zalamovaný řádek tlačítek, hlavní akce vždy vlevo),
  **`Chips` / `Segmented`** (jediný vzhled pro filtry a přepínače).
- **Varianty tlačítka:** `primary`, výchozí, `quiet` (bez rámečku), `danger`, `icon` (čtvercové, 44×44). Dnes je jen `primary`.
- **Styl `input[type=search]`, `input[type=file]`, `input[type=checkbox|radio]`** a minimální velikost 44 px pro všechny cíle (B1, B4, K10).
- **`BackButton` všude.** Popisek vždy „Zpět“, cíl přes `fallback` (K5).
- **Slovník akcí** (zapsat do tohoto plánu a do `README`): *Smazat* = trvale z úložiště, *Odebrat* = vyjmout z
  kolekce (zůstane jinde), *Zahodit* = rozpracované, *Zrušit* = opustit dialog. Slovo *Odstranit* se nepoužívá (K6).
- **Symboly a slova na tlačítkách (doplněno 9. 12. 2026):** symbol musí mít na všech místech jediný význam. **✕ = odebrat /
  smazat položku** (vždy s potvrzením nebo možností vrátit); **skrytí upozornění je slovo „Skrýt“**, ne ✕ (opraveno v
  pruhu o balíčcích, instalaci a Tvorbě postavy). Zavření dialogu je „Zrušit“ / „Zavřít“. Nový symbol se přidává až po
  kontrole, že neznamená něco jiného jinde (grep).
- **Úspora místa na tlačítkách:** tlačítka se používají nejčastěji, takže u nich hledáme **kratší slova** všude, kde se
  význam neztratí (například „Zahodit rozpracované“ → „Zahodit“, „Importovat…“ → „Import“, „Zapsat do žurnálu“ →
  „Zapsat“), a u opakovaných tlačítek v seznamech necháváme slovo jen jednou v záhlaví nebo v `aria-label`. Pravidla: 
  nejvýš ≈ 12 znaků na telefonu, sloveso v základním tvaru, bez tří teček, nejde-li o dialog (dvojznačnost řešit
  `title`/`aria-label`). Při převodu modulů v U1 až U3 se prochází slovník tlačítek (`grep` na `<button`) a krátí se
  dávkově; texty se pak shodují s README a nápovědou.

### 6.2 Navigace a rozcestníky (upraveno podle diskuse 8. 12. 2026)

Lišta zůstává **konfigurovatelná** (přišpendlení vlevo a vpravo, pořadí, skrytí; vlastní volba uživatele), jen dostává
rozumné **předvolby** (6.2a) a jednotnější pojmenování.

| Dnes | Návrh | Poznámka |
|------|-------|----------|
| Postava | **Postavy** | vždy seznam postav; „naposledy otevřená“ nahradí řádek „Pokračovat: Jarik“ nahoře seznamu |
| Družina | **Družiny** | totéž |
| Výpravy | **Výpravy** | beze změny názvu (viz 6.2a, co se mezi Družinami a Výpravami přesune) |
| (Sluj) | **Knihovna** | sdružená položka: Příručka, Bestiář, Grimoár, **Dovednosti** (6.6) a hledání |
| (Dílna) | **Sluj** | rozcestník oddělení a nástrojů: Nastavení, Data, Šatník a Švadlena, O aplikaci, Pokusné |

- **Sluj zůstává na liště** (přišpendlená vpravo), nedělá se ikona ⚙ v záhlaví. Dřívější návrh ⚙ odpadá: záhlaví z Hávu
  jde skrýt, kdežto lišta je vždy. Sluj zůstává **nezamykatelná** (`LOCKED_TAB` v `tabbar.ts` se přenese na `sluj`), aby si
  uživatel nemohl odebrat jedinou cestu k nastavení. Odznak na záložce Sluj ukáže, že čekají aktualizace balíčků (nahradí
  velký banner, B3).
- **Knihovna je volitelná sdružená položka:** v liště může být buď Knihovna jedna, nebo kterákoli z Příručka, Bestiář,
  Grimoár, Dovednosti zvlášť (dnešní princip se zachová, dnešní „skrytá výjimka“ `SLUJ_TABS` se nahradí předvolbami).
- **Sekce „Spodní lišta“ v nastavení** se zjednoduší (dnes sedm řádků s pěti volbami): výběr předvolby, poloha lišty,
  „Upravit lištu…“ až na vlastní stránce. Migrace uložené `settings.tabbar` do `FORMAT.md` a `parseTabbar`.
- **Dílna se stane Sluji a rozdělí se:** *Nastavení* (jméno, lišta, odkazy, vzhled/Háv, Švadlena), *Data* (balíčky, záloha,
  ukázková data, Přijmout obsah) a *O aplikaci* (verze, instalace, poděkování, nápověda). **Zkoušky zvuku a WebRTC se skryjí**
  za volbu „Zobrazit pokusné funkce“ (zaškrtávátko v Nastavení, výchozí vypnuto, platí pro zařízení), která ve Sluji přidá
  oddíl *Pokusné* (rozhodnuto 8. 12. 2026). Tester ji zapne jednou (H5).
- **Jedno místo pro příjem** (H6): „Přijmout“ v Dataech + zkratka v seznamu postav, družin a Grimoáru, která vede na týž
  importér. Dnešní dva importéry sloučit nebo vést z jednoho vstupu, který pozná typ obsahu (už to dělá).
- **Rychlé hledání v pravidlech u stolu:** lupa v řádku nadpisu stránek (otevře hledání v Příručce a Bestiáři), aby pravidlo
  nebylo za dvěma klepnutími. (Součástí `PageHeader`, ne záhlaví z Hávu.)

### 6.2a Předvolby lišty Hráč a Průvodce

Uživatel střídá role (někdy hraje, někdy vede), proto role není trvalá vlastnost zařízení. Chytré zobrazení se **nedělá**
(nejasné, kdy se co ukáže). Lišta má dvě **předvolby** (vychází z návrhu uživatele; přišpendlení a pořadí si každý může
dál zpřeházet, úpravy platí zvlášť pro každou předvolbu):

| | Hráč | Průvodce |
|--|------|----------|
| Přišpendleno vlevo | Postavy | Družiny |
| Posuvný střed | Dovednosti, Příručka, Grimoár | Výpravy, Dovednosti, Příručka, Bestiář, Grimoár |
| Přišpendleno vpravo | Sluj | Sluj |

- Hráč **nepotřebuje Družiny na liště** (zřídka: přijetí družiny, hlas o zkušenostech, sdílený žurnál). Družina je dosažitelná
  z detailu postavy (menu ⋯, odkaz „Družina“) a z Přijmout obsah; kdo ji chce na liště, přidá si ji (úpravy lišty) nebo
  zvolí „Obojí“.
- **Obojí:** všechny cíle bez předvolby (dnešní chování, Knihovna jako jedna položka).
- **Přepínání:** střed lišty se už posouvá do stran, takže tažení po liště se nehodí; skrytá gesta se špatně objevují.
  Rychlé přepínání se **nedělá** (rozhodnuto 12. 12. 2026: roli u stolu nikdo během hry nemění a Obojí by se přepínáním dalo
  zahodit); role se volí při prvním spuštění a mění ve Sluj → Nastavení. Poslední role se pamatuje na zařízení; první spuštění se zeptá jednou (výchozí Hráč), ne při každém spuštění.
- **Rozhodnuto (8. 12. 2026):** Průvodce má přišpendlené **Družiny** (tam se hra vede), Výpravy jsou v posuvném středu.

**Družiny × Výpravy.** Uživatel upozornil, že **Družina slouží hlavně k řešení postav a jejich střetů s bytostmi**, kdežto
**Výpravy zahrnují i postup postav na výpravě a jednotlivé Příběhy**. Úplné přeskupení by znamenalo překopat koncept a
vymyslet nová tematická jména. Proto dvě varianty:

- **A – drobné přesuny (doporučeno pro etapu U4):** pojmy a záložky zůstanou. Přeházejí se jen vstupy: z Družiny je
  na prvním místě „Pokračovat ve vedení: <výprava>“ (dnes „Co teď vedu“ je jen ve Výpravách); Výpravy dostanou jasné dvě
  části „Příprava“ (dobrodružství, výpravy, příhody, cizí postavy) a „Právě se hraje“ (postup družiny, uzlové body).
  Žádná změna dat.
- **B – nový koncept (později, samostatný plán):** přejmenování a přeskupení pojmů včetně vedení výpravy pod Družinou. Vyžaduje
  workshop o pojmech.

### 6.2b Název role: Průvodce

Ověřeno grepem v SRD (`content-packs/srd/drd2-pravidla-2.json`): **„Průvodce“ se použije 460krát**, „vypravěč“ jen 7krát
(a vždy v jiném významu: lidový vypravěč, kronikář, „vzdálený vypravěč“), „Pán jeskyně“ 2krát (historický rámeček „Kdo byl
Pán jeskyně“). Titul role v Příručce je tedy **Průvodce** (a „Průvodcovy pomůcky“, „Role Průvodce a hráčů“).
V aplikaci se ale míchá: „Průvodce“ ≈ 130 výskytů, „vypravěč“ ≈ 45 (21 řádků v `.svelte`: Historie změn „odesláno
vypravěči“, Postup, Kontrola, Bestiář, …) a navíc README, TODO a plány („vypravěč“). **Rozhodnutí k potvrzení:** v celém UI
i dokumentech důsledně „Průvodce“ (sjednotit v etapě U1, jde o mechanickou úpravu textů).

### 6.3 Detail postavy (největší přínos) — rozhodnuto 8. 12. 2026

Cíl: z jedné dlouhé stránky na **tři záložky** s připnutou hlavičkou a Zdroji.

```
┌ Jarik · Hobit · Bojovník 1, Lovec 2  [⋯] ┐  ← připnutá hlavička: jméno, rasa, povolání, menu
│ Tělo 5/6   Duše 5/6   Vliv 3/3            │  ← připnuté Zdroje (− / + po klepnutí, jizvy)
├ Hra │ Výbava │ Deník ─────────────────────┤  ← segmentovaný přepínač, adresa #/postavy/id/ČÁST
│ …obsah záložky…                           │
```

- **Hra:** Hod (Zkouška / Výzva / Střet), Ohrožení a Výhoda hned u Hodu, Iniciativa, **Odpočinek** (Běžný +3 / Kvalitní
  vše, viz 4a), **Zvláštní schopnosti** (rozbalovací seznam pod Hodem; při hře se čtou často). Zdroje jsou nad přepínačem,
  takže vyčerpání vidí hráč vždy se zůstatkem.
- **Výbava:** Hotovost, Suroviny, Lektvary, Nástrahy, Kouzla, Výrobky, Výroba.
- **Deník:** Historie změn, Body zkušeností, popis postavy, ilustrace (malý portrét v hlavičce, přidání v menu).
- **Povolání** (dva řádky) se zkrátí do hlavičky; podrobnosti v Deníku.
- **Akce** „Upravit / Vylepšit / Sdílet…“, Ilustrace a Smazat jdou do menu `⋯` v hlavičce (H3). U „Vylepšit“ je odznak, když
  jsou k dispozici zkušenosti (12 = jedno zlepšení).
- Efekt: první obrazovka obsahuje Zdroje i Hod bez scrollu; žádná záložka nepřesáhne ≈ 2 obrazovky.
- Na **počítači (≥ 900 px)** místo přepínače dva sloupce: Hra vlevo, Výbava a Deník vpravo, Zdroje připnuté nahoře.
- Technicky: záložka je součást adresy (obnovení stránky ji zachová); stav rozbalení a poslední záložka se pamatují
  na postavu. E2E testy detailu postavy (`hod-manevry`, `kouzla`, `zahlavi`, …) se upraví spolu se změnou.

### 6.6 Dovednosti (nová funkce, podnět uživatele)

**Mezera:** v aplikaci nejsou snadno dostupné **Dovednosti základních povolání** (bez Zvláštních schopností). Dovednost smí
použít kdokoli (i bytost bez daného povolání s úrovní povolání 0); hráči i Průvodce je při hře potřebují. Dnes Hod nabízí jen
tlačítka povolání (a „Úroveň 0, bez povolání“), takže si hráč dovednost musí pamatovat a ručně vybrat povolání.

**Zadání:**
1. Samostatný **seznam Dovedností** (v Knihovně, volitelně i jako samostatná záložka lišty) s rychlým filtrem podle
   **povolání**, **vlastnosti** (Tělo, Duše, Vliv) a později podle **štítků** (město, příroda, výroba, …).
2. Z dovednosti jde **přímo do Zkoušky/Výzvy/Střetu**; úroveň povolání postavy se do hodu doplní sama (nemá-li povolání,
   0), pod správnou vlastností pro vyčerpání.
3. U postavy v záložce Hra (6.3) tlačítko **„Dovednost…“** vedle Hodu: výběr dovednosti místo výběru povolání.
4. **Moje povolání a ZS** má hráč nad ruku (záložka Hra, hlavička s úrovněmi povolání); dovednosti **mých** povolání se
   v seznamu zvýrazní.

**Data (zjištěno):** `docs/kartoteky/kartoteky.json` obsahuje **77 dovedností** s polem původu (povolání: Kejklíř, Lupič a Zvěd po 7,
Lovec, Zaklínač a Válečník po 6, další), `attribute` (Duše 38, Vliv 25, Tělo 13), `domain` (společenské 18, magie 12,
výroba 11, znalosti 9, boj 7, pohyb 4, léčení 4) a `environment`, plus text. Kartotéky Kostky už jsou tedy připravené jako
zdroj pro filtry a štítky; stejně tak mají dovednosti své místo v balíčku pravidel (`professions[].skills`). Zbývá rozhodnout,
zda se kartotéky vloží do balíčku (a zvýší se `PACK_BUILD`), nebo se počítají z balíčku v aplikaci. Štítky (město, příroda,
výroba) se doplní později jako pole `tags`.

**UI:** řádek seznamu = název, povolání, vlastnost, štítky; filtr jako chipy (jediný vzor, 6.1) v panelu Filtry; hledání
v textu dovednosti; detail s plným popisem a tlačítkem „Hodit zkoušku“.

### 6.3b Blok políček Zdrojů (specifikace od uživatele, 9. 12. 2026)

> **Upraveno 10. 12. 2026:** rezervovaný blok **3×3 a volba „3 / 2 řádky“ se ruší.** Nahradila je mřížka **6×3** mezi tlačítky − a +
> (nebo číslo `zbývá/maximum/zjizvení`, vždy s místem pro „00/00/00“), plněná po řádcích zleva doprava a shora dolů, s velmi slabě
> naznačenou roztečí volných míst; stejná mřížka platí pro Výhodu a Ohrožení (jedno číslo). Dočasné Zdroje z Jizvy se ukazují jen
> číslem „+N“ (čárkovaná políčka `bonusbox` zrušena). Níže zůstává platné: stavy políček, rychlost zápisu, vlastní vyobrazení v Hávu.

Ověřeno myší na počítači: Jizva se zasadí klepnutím kamkoli do bloku, i do mezery mezi políčky nebo do volného rohu
(například chybějící 6. políčko při 5 políčkách). Chování je tedy správné a zachová se. Návrh vzhledu a rozložení:

- ~~**Rezervovaný prostor minimálně 3×3 políčka**~~ (zrušeno, nahrazeno mřížkou 6×3) pro každou vlastnost, aby se řádky Těla, Duše a Vlivu nepřeskakovaly a
  vlastnosti měly stejnou výšku a zarovnání bez ohledu na počet Zdrojů.
- ~~**Počet políček není omezen**~~ (zrušeno): blok rostl **do šířky** přidáváním sloupců po třech políčkách; **nejvýše 3 řádky**.
- ~~**Volba počtu řádků (zařízení): 3 / 2.**~~ (zrušeno) Při 2 řádcích jsou políčka **o něco větší**, ale celý blok je **nižší** než při
  3 řádcích (stejná plocha, jiný poměr stran), což se hodí zejména pro **připnutou hlavičku Zdrojů** v detailu postavy (6.3),
  kde záleží na každém pixelu výšky. Součet políček je pořád maximum vlastnosti.
- **Vzhled stavů políčka (opraveno podle uživatele, 9. 12. 2026):** tři stavy plus „nic“:
  - **plné** = dostupný Zdroj,
  - **vyčerpané** = prázdný obrys políčka, nebo políčko proškrtnuté jedním červeným šrámem „/“,
  - **zjizvené** = políčko proškrtnuté dvěma červenými šrámy křížem „X“. Jizva je trvalá, dokud se nevyléčí: léčením i na
    výpravě (dovednosti), mimo hru samovolně časem nebo placenou službou (chrám apod.),
  - **prázdné místo v rezervované mřížce** není stav, jen průhledná plocha bez políčka (vlastní obrázek nepotřebuje).
  Stavy se liší **tvarem značky, ne jen barvou** (přístupné i pro barvoslepé).
- **Dočasné Zdroje z Jizvy (není stav políčka):** Zdroje, které si postava získá zasazením Jizvy v průběhu akce (si ji
  udělí sama, aby akci provedla, nebo při vyčerpání po neúspěchu) a které platí **jen do konce té akce**. Nelze je získat
  z Jizvy z prostředí ani udělené protivníkem. Dnes je kód ukazuje jako zvláštní políčka `bonusbox` vedle bloku a dialog
  Jizvy to rozlišuje zaškrtávátkem „Zasadit si sám/sama pro Zdroje“. Rozlišení zůstává, vzhled těchto Zdrojů se má od
  trvalých jasně lišit (např. přerušovaný obrys, jiný tvar) a může být **čtvrtým volitelným obrázkem Hávu**.
- **Rychlost zápisu je požadavek číslo jedna:** hráči si Zdroje a Jizvy často řeší „v hlavě, na prstech nebo poznámkou na
  papír“, proto musí zápis v aplikaci být rychlejší než papír. Dnes: klepnutí na blok → dialog Jizvy (závažnost 1, „sám“
  předvyplněno) → Zasadit = **2 klepnutí**, a to je cíl, který se **nesmí zhoršit** (žádné další kroky, vysvětlení jen v „?“).
  Dočasné Zdroje se při platbě utrácejí automaticky jako první a po akci mizí bez zásahu hráče (dnes je třeba „Zahodit“). **Konec akce = zavření Hodu** (rozhodnuto 9. 12. 2026): nespotřebovaný zbytek se při zavření Hodu zahodí, případně s upozorněním „Zahodilo se N dočasných Zdrojů“, aby se neztratil nepozorovaně.
- **Vlastní vyobrazení v Hávu (volitelné, později):** krejčí Hávu může dodat **vlastní obrázek políčka pro každý stav a každý
  Zdroj zvlášť** (3 stavy, volitelně 4. dočasný; až 3 × 4 = 12 obrázků). Tělo, Duše a Vliv se v různých pomůckách kreslí
  různě, například Síla jako rudý čtverec, Duše jako modrý kruh, Vliv jako zelený pětiúhelník. Co chybí, doplní výchozí
  vzhled. Vyžaduje nové role Hávu (dnes `background`, `panel`, `button`, `tab`, `divider`, `dialog`, `header`) včetně ověření
  obrázků, editoru ve Švadleně, formátu Hávu a testů, takže je to **samostatná etapa po U3**.
- **Výchozí tvar podle Zdroje (návrh k potvrzení):** i bez Hávu mít Tělo, Duši a Vliv **různý tvar** (např. čtverec, kruh,
  pětiúhelník), nejen jinou barvu. Řádky se pak poznají i při rychlém pohledu a bez rozlišení barev.
- Celý blok je jedna klepací plocha pro zasazení Jizvy (dnes 29×44 px); při 2 řádcích a širokém bloku se plocha zvětší,
  nezmenší.

### 6.3a Odpočinek (návrh k potvrzení)

Dnešní −/+ u každého Zdroje zůstanou (rychlé ruční úpravy). Přidává se jedno tlačítko **Odpočinek** vedle Zdrojů, které
otevře dialog se dvěma volbami:

1. **Běžný odpočinek:** hráč zadá **celkový počet** obnovených Zdrojů (výchozí 3, krokem − / +, rozmezí 1 až 5 podle
   volitelného pravidla, nebo jinak dle uvážení) a pak jej **rozdělí** mezi Tělo, Duše a Vliv. Dialog hlídá:
   - u každé vlastnosti nejde obnovit víc, než je čerpáno (strop = zdatnost snížená o Jizvy),
   - živé počítadlo „Zbývá rozdělit: N“, tlačítko Použít je aktivní až když je rozděleno všechno (nebo není kam),
   - dokud hráč nepotvrdí, může mezi vlastnostmi rozdělení přesouvat (nic se neukládá), čímž odpadá chybné klepání na
     skutečných Zdrojích.
2. **Mezi výpravami (kvalitní):** obnoví všechno (dnešní Obnovit). Pod tím nabídne seznam Jizev s krátkou otázkou
   „Zahojilo se něco mezi výpravami?“ a odkazem na stávající Zahojit / Léčení (Jizvy se zapisují do deníku jako revize; dnes
   je to jinde na stránce). Zdroje samotné se do deníku nezapisují (jsou stavem zařízení, `saveSpent`).

Dnešní tlačítko Obnovit se tím nahradí jedním tlačítkem Odpočinek. Dočasné Zdroje z Jizvy (upřesnění uživatele): platí jen do
konce akce, ve které Jizva vznikla (SRD: musí se spotřebovat v dané akci), takže je odpočinek nemusí řešit. Rozhodnuto 10. 12. 2026:
nespotřebovaný `bonus` se zahazuje při skončení akce, tj. když Hod začne novou akci (`onactionend` v `Roll.svelte`); Obnovit ho ruší nadále.

**Odloženo mimo UI (11. 12. 2026): více manévrů v akci a Zběhlost.** SRD dovoluje v akci jen jeden manévr; druhý dává Nadání nebo
vybavení (dlouhá zbraň, nástroj, Cit pro zbraň), stejný manévr dvakrát nelze. Zběhlost dává základní manévry (přesně, mocně,
lstivě) zdarma. Aplikace dnes umí jen jeden manévr a nezná ani jedno z toho. Dohoda s uživatelem: až bude řešeno, počítat s tím
i Zběhlostí zdarma, ale ne přepínači v panelu Hod: parametry hodu (počet manévrů, manévry zdarma, bravura) mají vycházet z vybrané
schopnosti postavy. Je to samostatná etapa v logice hodu, ne součást ladění UI.

**Zbývá k Odpočinku (zapsáno 10. 12. 2026, upřesnění uživatele):** při kvalitním odpočinku (Mezi výpravami) jde zahojit i Jizvy, všechny, jen některé, nebo jen částečně (zmírnění závažnosti). Dnes dialog Jizvy jen vypisuje a odkazuje na část Hra. Navrhnout přímo v dialogu: u každé Jizvy volba Zahojit / Zmírnit / Ponechat s použitím stávajících funkcí `healScar` / `easeScar` a zápisem do deníku revizí; až po tom se obnoví Zdroje (zdatnost se po zahojení zvýší). Mimo rozsah 1. řezu Odpočinku.

### 6.4 Další obrazovky

- **Družina (H7):** název jako h1 s ikonou tužky (úprava v dialogu), pod ním **Členové** jako první sekce (karty se stavem
  postavy), pak akce (Nové sezení, Hra, Konflikt, Sdílet) jako jeden řádek ikon s popisky, pak Žurnál, pak Výpravy, nastavení
  nakonec. Prázdný stav: „Přidejte první postavu“.
- **Bestiář (H8):** filtry za jedno tlačítko „Filtry (2)“, které otevře spodní list (bottom sheet) s druhy, prostředími a
  řazením; ikony prostředí s popiskem. První obrazovka: hledání + počet + seznam.
- **Výpravy (H9):** spojit „Co teď vedu“ a seznamy v jednu stránku s `Section`; formuláře „Nové …“ nahradit jedním tlačítkem
  `+ Nové` v hlavičce s výběrem Dobrodružství / Výprava; vysvětlení rozdílu přesunout do „?“.
- **Grimoár a Bestiář:** stejná hlavička, filtry a řádky seznamu (`ListItem`), stejný tvar „Nová / Import“.
- **Banner balíčků (B3):** jednořádkový proužek „Aktualizace balíčků [Aktualizovat] ✕“, na výšku do 500 px a na šířku se
  nahradí odznakem u ikony Nastavení.
- **Potvrzovací dialog (B2):** zavírat při změně trasy (`router` → `dismissConfirm()`).
- **Tvorba postavy:** výrazný pruh se stavem („Pokračujete v rozpracované…“) zkrátit na řádek s odkazem „Začít znovu“;
  popis povolání zkrátit na dva řádky s „Více“.

### 6.5 Tablet a počítač

- `main` max. 44 rem zůstane pro čtení, pro přehledové stránky (postava, družina, vedení výpravy) ≥ 900 px dva sloupce
  (CSS grid, bez JS), šířka `min(72rem, 100%)`.
- Při výšce okna < 500 px se hlavička Hávu a banner automaticky skryjí.

## 7. Plán etap

Etapy jsou nezávislé větve (jedna PR = jedna etapa), pořadí odpovídá poměru přínosu a rizika.

| Etapa | Obsah | Odhad práce | Riziko |
|-------|-------|-------------|--------|
| **U0 – Rychlé opravy** (hotovo 9. 12. 2026) | B1 (styl vyhledávání), B2 (dialog při změně trasy), B4 (jen min. výška `<summary>`), K10 (soubor, zaškrtávátko), prázdný stav ikon prostředí v Bestiáři | malá | nízké |
| **U1 – Základní prvky** (základ hotov 9. 12. 2026; zbývá převod dalších modulů a přepínač hustoty v U2) | Tokeny škály a hustoty (`--drd-tap`, `--drd-space-*`, výchozí Standardní), `PageHeader`, `Section`, `EmptyState`, `Field`, `Actions`, `Chips`/`Segmented`, varianty tlačítek, slovník akcí, `BackButton` všude (K5, K6); převést 2–3 jednoduché moduly jako vzor (Grimoár, Bestiář seznam) | střední | střední (zasahuje do mnoha souborů, ale mechanicky) |
| **U2 – Navigace a Sluj** (hotovo 12. 12. 2026: štítek role Hraju ⇄ Vedu na hlavních stránkách s pamětí lišty pro každou roli, dotaz na roli při prvním spuštění, odznak na záložce Sluj místo pruhů o balíčcích, množná čísla záložek Postavy / Družiny, jeden vstup „Přijmout“ ze Postav, Družin, Grimoáru a Sluje; Import postav zůstává jako zpracovatelská stránka a adresa pro QR) | Přejmenování záložek (K7: Postavy, Družiny, Výpravy, Knihovna), předvolby lišty Hráč / Průvodce / Obojí (migrace `settings.tabbar`, `LOCKED_TAB` → `sluj`), štítek role, rozdělení Dílny na Nastavení / Data / O aplikaci, přesměrování `#/knihovna/dilna`, pokusné funkce za volbou, jeden vstup „Přijmout“ (H4–H6), banner balíčků (B3) | střední | střední (mění adresy, nutná migrace odkazů a e2e) |
| **U3 – Detail postavy** | Připnutá hlavička a Zdroje, přepínač částí, menu `⋯`, přesun ilustrací, Ohrožení a Výhoda k Hodu, Odpočinek běžný / kvalitní, dvousloupec na počítači (H1–H3) | velká | vyšší (nejpoužívanější obrazovka, hodně e2e testů) |
| **U4 – Družina, Výpravy, Bestiář** (hotovo 12. 12. 2026: Členové jako první sekce Družiny; ve Výpravách jeden formulář s volbou Dobrodružství / Výprava a skryté prázdné „Co teď vedu“; Bestiář s tlačítkem Filtry a popisky prostředí, filtry jsou sbalený panel, ne spodní list) | H7–H9 podle 6.4 | střední | střední |
| **U5 – Rozložení pro velké obrazovky a nízká okna** (hotovo 13. 12. 2026: detail postavy ve dvou sloupcích už byl v U3, nově i družina; pruh nad lištou se při výšce pod 500 px skryje, hlavičku Hávu skrývá varianta `low`; vedení výpravy zůstává v jednom sloupci) | 6.5, automatické skrytí hlavičky | malá | nízké |
| **U6 – Dolaďování** (hotovo 13. 12. 2026: prázdné stavy s akcí a drobnou kresbou, jemný přechod mezi stránkami s respektem k omezení pohybu, kontrola tří vestavěných Hávů na 360 px; zbylé dolaďování podle zkoušení) | Prázdné stavy s akcemi (K9), ilustrace, animace přechodů, kontrola Hávů (Podzemí a vestavěné) po všech změnách | střední | nízké |
| **U7 – Dovednosti** (hotovo 13. 12. 2026: seznam s filtry vlastnost/oblast/povolání/moje povolání, hod z dovednosti, tlačítko „Dovednost…“ v Hodu; oblasti ze statické tabulky z Kartoték místo změny formátu balíčku, bez `PACK_BUILD`; štítky prostředí a „město, příroda“ zatím nejsou, v kartotékách je má jen 4 z 77 dovedností) | 6.6: seznam a filtry, přechod do Hodu s doplněnou úrovní povolání, tlačítko „Dovednost…“ u postavy, štítky v balíčku | velká | střední (nová funkce, formát balíčku, `PACK_BUILD`) |

Doporučené pořadí: **U0 → U1 → U2 → U3 → U4 → U5 → U6 → U7** (U7 po ověření prototypem). U0 jde vydat hned, U3 je nejvýraznější změna pro uživatele, ale
potřebuje základ z U1.

### Průřezová pravidla pro každou etapu

- Vzhled se ověřuje ve **třech velikostech** (375×812, 812×375, 1280×800) a v **Podzemí, tmavém a světlém** motivu.
- Změněné adresy zachovat jako přesměrování (záložky v prohlížeči, QR a odkazy ve sdílených zásilkách).
- E2E testy (`e2e/*.spec.ts`) aktualizovat spolu se změnou; pro nové prvky přidat test dostupnosti (role, popisek, velikost).
- Změny zapsat do `CHANGELOG.md`; `FORMAT.md` se nemění (jen UI).

## 8. Otevřené otázky k diskusi

1. ~~**Detail postavy: přepínač částí, nebo dlouhá stránka?**~~ **Rozhodnuto:** tři záložky Hra | Výbava | Deník, Zdroje
   připnuté, akce v menu `⋯` s odznakem u Vylepšit (viz 6.3).
2. ~~**Jméno „Sluj“ a kam s nastavením.**~~ **Rozhodnuto:** záložka s knihami se jmenuje **Knihovna**, nastavení a nástroje jsou ve **Sluji**, která zůstane přišpendlená
   na liště (ikona ⚙ odpadá). Příručka, Bestiář, Grimoár a Dovednosti se dají do lišty přidat i zvlášť (viz 6.2).
3. ~~**Pokusné funkce.**~~ **Rozhodnuto:** za volbou „Zobrazit pokusné funkce“ v Nastavení, oddíl *Pokusné* ve Sluji.
4. **Hráč a Průvodce (rozpracováno 8. 12. 2026).** Uživatel: hráči i Průvodce používají aplikaci u stolu stejně intenzivně;
   hráč obsluhuje postavu (Zdroje, Hod), Průvodce vede hru (Družina), Výpravy mají sloužit jen k přípravě. „Chytré zobrazení“
   zamítnuto. Rozhodnuto v zásadě: **předvolby lišty** Hráč / Průvodce / Obojí (6.2a), úpravy volitelné; zbývá detail přepínání. Družiny × Výpravy: varianta A (drobné přesuny), B později.
5. ~~**Odpočinek.**~~ **Upřesněno:** tlačítko „Obnovit“ je kvalitní odpočinek (správně, Jizvy nehojí), běžný se dělá ručně
   −/+. Návrh doplňku v 6.3a: dialog „Odpočinek“ se zadáním celkového počtu a rozdělením s kontrolou, a „Mezi výpravami“
   s nabídkou zahojení Jizev. K potvrzení.
6. ~~**Rozsah.**~~ **Rozhodnuto (8. 12. 2026):** postupně po etapách. Závazné jsou U0 a U1; další etapa se potvrdí po dokončení
   předchozí. U3 (detail postavy) a U7 (Dovednosti) se nejdřív ověří prototypem.

## 9. Co jsem nestihl ověřit

- Vedení výpravy, Hru, Konflikt, Nové sezení, Šatník a Švadlenu, dialogy pomůcek a editor postavy jsem naživo neprošel;
  jejich hodnocení vychází z kódu a bude doplněno u příslušné etapy.
- Čtečka obrazovky a ovládání klávesnicí nebyly testovány (zjištěno jen z atributů a struktury).
- Hodnoty kontrastu jsem měřil jen u vyhledávacího pole; ostatní barvy vycházejí z tokenů, které mají poznámky o kontrastu
  (světlý motiv) – Háv Podzemí je potřeba přeměřit samostatně.
