# Brauer-waskommen — implementatie en resterende verificatie

De losse waskommen en optionele afvoeraccessoires zijn lokaal geïmplementeerd. Publicatie is nog niet bevestigd.

## Afgesproken scope

- Alleen waskommen ook afzonderlijk tonen op de Brauer-merkpagina.
- Wastafels blijven bij de bestaande meubelsamensteller.
- Optioneel een klikwaste en een normale of compacte designsifon toevoegen.
- Voor klikwaste en sifon onafhankelijk een kleur kiezen.
- Bestaande CRM-artikelnummers, foto’s en live accountprijzen gebruiken.

## Implementatie

- `tmp-data/brauer-basins.mjs` maakt 13 websitefamilies met alle 33 bestaande waskomuitvoeringen uit `tmp-data/brauer_meubels.json`.
- Modelnamen en materialen zijn gecontroleerd tegen de Brauer-meubelprijslijst van 9 februari 2026. De zes modellen uit de oude groep “Overige” krijgen een eigen naam. De Molten-hamerslaguitvoering is apart kiesbaar.
- `tmp-data/gen2.mjs` genereert de waskommen bij iedere build. Bestaande bronbestanden voor de samensteller blijven intact. Er zijn geen nieuwe CRM-producten aangemaakt of prijzen gewijzigd.
- Productpagina’s hebben routes als `/nl/products/brauer-waskom-bowl`; de categorielink is `/nl/brands/brauer?type=Waskommen#producten`.
- `components/basin-quote-actions.tsx` biedt optionele accessoires met kleurkeuze, uitvoeringfoto, artikelnummer en de bestaande `PriceTag`. Coffee toont de bestaande leverdatum als die in de productgegevens staat.
- Gekozen accessoires worden als afzonderlijke regels aan de offerteselectie toegevoegd. Reeds aanwezige regels worden niet dubbel toegevoegd.
- Teksten zijn beschikbaar in de zes bestaande websitetalen.

## Uitgevoerde controle

- 12 gerichte Vitest-tests geslaagd: waskompublicatie, exacte SKU-/fotokoppeling, afzonderlijk kiesbare uitvoeringen, behoud van de wastafels in de samensteller en bestaande zoekfunctionaliteit.
- `npx tsc --noEmit` geslaagd.
- ESLint voor nieuwe component, offerteacties, productroute, accessoiretype en tests geslaagd.
- Een eerdere desktopscreenshot van de lokale pagina is bekeken: de gekozen gouden klikwaste en zwarte sifon toonden hun eigen foto en kleur. Een complete interactieve browsercontrole is nog niet aantoonbaar afgerond.

## Nog te doen

1. Lokale server op poort 3127 starten met de benodigde sandboxtoestemming; browsercontrole uitvoeren op desktop en mobiel.
2. Controleren dat geen accessoires standaard toegevoegd zijn; beide accessoires in verschillende kleuren selecteren; controleren dat de drie juiste SKU’s met hun foto’s in de offerteselectie staan. Ook verwijderen uit de keuze, wisselen tussen gewone/compacte sifon, herhaald toevoegen en waskom zonder accessoires controleren. Geen offerte verzenden.
3. Productiebuild uitvoeren en de huidige Vercel-deployment controleren. De laatste Vercel-controle mislukte door netwerktoegang; opvolgende toestemmingsaanvragen werden onderbroken door sessieherstarts.
4. Alleen de taakbestanden publiceren. De werkmap bevat veel bestaande, niet-gerelateerde ongetrackte afbeeldingen, video’s en leveranciersbestanden; deze niet meenemen.
5. Live categorie, productpagina, kleurkeuze en offerteselectie controleren. Pas daarna melden dat de wijziging live staat.

Er is voor deze taak nog geen commit of succesvolle deployment vastgesteld. De lokale branch was bij de laatste controle `feat/brochure-download-links`, HEAD `298d274`.
