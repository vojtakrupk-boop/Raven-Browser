import type { SearchSitelink, WebSearchResult } from './types.ts';

export interface BrandDirectoryEntry {
  aliases: string[];
  domain: string;
  url: string;
  title: string;
  snippet: string;
  sitelinks: SearchSitelink[];
}

export const CZECH_GLOBAL_BRANDS: BrandDirectoryEntry[] = [
  {
    aliases: ['alza', 'alza cz', 'alzacz', 'alza.cz'],
    domain: 'alza.cz',
    url: 'https://www.alza.cz',
    title: 'Alza.cz — Největší český e-shop s elektronikou',
    snippet:
      'Počítače, mobily, spotřebiče, hry, drogerie i hračky skladem. Rychlé doručení do AlzaBoxů po celé ČR, odborné recenze a zákaznický servis.',
    sitelinks: [
      { title: 'Počítače a notebooky', url: 'https://www.alza.cz/pocitace-a-notebooky', description: 'Notebooky, PC sestavy a monitory' },
      { title: 'Mobilní telefony', url: 'https://www.alza.cz/mobily/18843445.htm', description: 'iPhone, Samsung, Xiaomi skladem' },
      { title: 'Akce a slevy', url: 'https://www.alza.cz/akcni-zbozi', description: 'Aktuální slevy a výprodeje' },
      { title: 'Pobočky a AlzaBoxy', url: 'https://www.alza.cz/prodejny', description: 'Otevírací doba a odběrná místa' },
    ],
  },
  {
    aliases: ['seznam', 'seznam cz', 'seznam.cz'],
    domain: 'seznam.cz',
    url: 'https://www.seznam.cz',
    title: 'Seznam.cz — Najdu tam, co neznám',
    snippet: 'Český internetový portál, e-mail, zprávy, mapy, jízdní řády, počasí a vyhledávání na jednom místě.',
    sitelinks: [
      { title: 'Seznam Zprávy', url: 'https://www.seznamzpravy.cz', description: 'Aktuální zpravodajství z domova i světa' },
      { title: 'Mapy.cz', url: 'https://mapy.cz', description: 'Turistické i automobilové mapy' },
      { title: 'Seznam Email', url: 'https://email.seznam.cz', description: 'Přihlášení do e-mailové schránky' },
      { title: 'Zboží.cz', url: 'https://www.zbozi.cz', description: 'Srovnávač cen a e-shopů' },
    ],
  },
  {
    aliases: ['datart', 'datart cz', 'datart.cz'],
    domain: 'datart.cz',
    url: 'https://www.datart.cz',
    title: 'DATART.cz — Opravdový elektro specialista',
    snippet: 'Široký výběr elektroniky, domácích spotřebičů, mobilů a televizí s dopravou zdarma a sítí prodejen po celé ČR.',
    sitelinks: [
      { title: 'Telefony a hodinky', url: 'https://www.datart.cz/telefony-chytre-hodinky.html', description: 'Chytré telefony a příslušenství' },
      { title: 'Notebooky a PC', url: 'https://www.datart.cz/pocitace.html', description: 'Výkonné notebooky i příslušenství' },
      { title: 'Prodejny', url: 'https://www.datart.cz/prodejny', description: 'Najít nejbližší prodejnu DATART' },
      { title: 'Akční nabídky', url: 'https://www.datart.cz/akcni-nabidky.html', description: 'Výprodeje a slevové akce' },
    ],
  },
  {
    aliases: ['heureka', 'heureka cz', 'heureka.cz'],
    domain: 'heureka.cz',
    url: 'https://www.heureka.cz',
    title: 'Heureka.cz — Porovnání cen a ověřené recenze',
    snippet: 'Srovnejte ceny produktů ze tisíců českých e-shopů, čtěte ověřené recenze zákazníků a vyberte nejvýhodnější nabídku.',
    sitelinks: [
      { title: 'Elektronika', url: 'https://www.heureka.cz/elektronika/', description: 'Mobily, TV a notebooky' },
      { title: 'Dům a zahrada', url: 'https://www.heureka.cz/dum-a-zahrada/', description: 'Nábytek, dílna i vybavení domu' },
      { title: 'Oblečení a móda', url: 'https://www.heureka.cz/obleceni-a-moda/', description: 'Obuv, bundy a doplňky' },
      { title: 'Recenze obchodů', url: 'https://obchody.heureka.cz', description: 'Hodnocení Ověřeno zákazníky' },
    ],
  },
  {
    aliases: ['zbozi', 'zbozi cz', 'zbozi.cz'],
    domain: 'zbozi.cz',
    url: 'https://www.zbozi.cz',
    title: 'Zboží.cz — Srovnávač cen a e-shopů',
    snippet: 'Najděte nejlepší cenu a dostupnost skladem napříč českými internetovými obchody.',
    sitelinks: [
      { title: 'Elektronika', url: 'https://www.zbozi.cz/elektronika/', description: 'Nejlepší ceny elektroniky' },
      { title: 'Dům a zahrada', url: 'https://www.zbozi.cz/dum-byt-a-zahrada/', description: 'Vybavení domácnosti' },
      { title: 'Sport', url: 'https://www.zbozi.cz/sport/', description: 'Kola, outdoor a fitness' },
      { title: 'Kosmetika a zdraví', url: 'https://www.zbozi.cz/krasa-a-zdravi/', description: 'Parfémy a péče' },
    ],
  },
  {
    aliases: ['allegro', 'allegro cz', 'allegro.cz'],
    domain: 'allegro.cz',
    url: 'https://allegro.cz',
    title: 'Allegro.cz — Tisíce obchodů a milionů produktů',
    snippet: 'Online tržiště s výhodnými cenami, programem Smart! a bezpečným nákupem.',
    sitelinks: [
      { title: 'Akční nabídky', url: 'https://allegro.cz/akce', description: 'Slevy dne a výhodné balíčky' },
      { title: 'Elektronika', url: 'https://allegro.cz/kategorie/elektronika', description: 'Notebooky, mobily a příslušenství' },
      { title: 'Dům a zahrada', url: 'https://allegro.cz/kategorie/dum-a-zahrada', description: 'Nábytek a zahradní technika' },
      { title: 'Allegro Smart!', url: 'https://allegro.cz/smart', description: 'Doprava zdarma bez omezení' },
    ],
  },
  {
    aliases: ['ikea', 'ikea cz', 'ikea.cz', 'ikea.com'],
    domain: 'ikea.com',
    url: 'https://www.ikea.com/cz/cs/',
    title: 'IKEA Česká republika — Nábytek a bytové doplňky',
    snippet: 'Inspirace a cenově dostupný nábytek do obývacího pokoje, ložnice, kuchyně i kanceláře.',
    sitelinks: [
      { title: 'Produkty', url: 'https://www.ikea.com/cz/cs/cat/produkty-products/', description: 'Celý katalog nábytku a doplňků' },
      { title: 'Kancelářské židle', url: 'https://www.ikea.com/cz/cs/cat/kancelarske-zidle-20652/', description: 'Ergonomické židle na práci' },
      { title: 'Obchodní domy', url: 'https://www.ikea.com/cz/cs/stores/', description: 'Praha, Brno, Ostrava' },
      { title: 'Slevy a nabídky', url: 'https://www.ikea.com/cz/cs/offers/', description: 'IKEA Family slevy' },
    ],
  },
  {
    aliases: ['mall', 'mall cz', 'mall.cz'],
    domain: 'mall.cz',
    url: 'https://www.mall.cz',
    title: 'MALL.cz — Internetová nákupní galerie',
    snippet: 'Spotřebiče, elektronika, drogerie, hračky, sport i vybavení pro dům a zahradu.',
    sitelinks: [
      { title: 'Elektronika', url: 'https://www.mall.cz/elektronika', description: 'Televize, audio a mobily' },
      { title: 'Bílá technika', url: 'https://www.mall.cz/bile-zbozi', description: 'Lednice, pračky a myčky' },
      { title: 'Výdejní místa', url: 'https://www.mall.cz/vydejni-mista', description: 'Osobní odběr v ČR' },
      { title: 'Akce', url: 'https://www.mall.cz/akce', description: 'Slevové akce a kupóny' },
    ],
  },
  {
    aliases: ['csfd', 'csfd cz', 'csfd.cz'],
    domain: 'csfd.cz',
    url: 'https://www.csfd.cz',
    title: 'ČSFD.cz — Česko-Slovenská filmová databáze',
    snippet: 'Hodnocení filmů, seriálů a herců, žebříčky, recenze uživatelů i program kin po celé České republice.',
    sitelinks: [
      { title: 'Žebříčky', url: 'https://www.csfd.cz/zebricky/', description: 'Nejlepší filmy a seriály' },
      { title: 'Kino program', url: 'https://www.csfd.cz/kino/', description: 'Aktuální premiéry v kinech' },
      { title: 'TV program', url: 'https://www.csfd.cz/televize/', description: 'Dnešní filmy v televizi' },
      { title: 'Novinky', url: 'https://www.csfd.cz/novinky/', description: 'Filmové zprávy a trailery' },
    ],
  },
  {
    aliases: ['mapy', 'mapy cz', 'mapy.cz'],
    domain: 'mapy.cz',
    url: 'https://mapy.cz',
    title: 'Mapy.cz — Podrobné mapy ČR a světa',
    snippet: 'Plánování tras autem, na kole i pěšky, turistické mapy, panoramata, doprava a tipy na výlety.',
    sitelinks: [
      { title: 'Plánovač tras', url: 'https://mapy.cz/zakladni?planovani-trasy', description: 'Auto, kolo, pěšky i MHD' },
      { title: 'Turistická mapa', url: 'https://mapy.cz/turisticka', description: 'Značené trasy a rozhledny' },
      { title: 'Letecká mapa', url: 'https://mapy.cz/letecka', description: 'Satelitní pohled' },
      { title: 'Zimní mapa', url: 'https://mapy.cz/zimni', description: 'Sjezdovky a běžecké trasy' },
    ],
  },
  {
    aliases: ['youtube', 'yt', 'youtube.com'],
    domain: 'youtube.com',
    url: 'https://www.youtube.com',
    title: 'YouTube — Videa, hudba a živé přenosy',
    snippet: 'Sledujte oblíbená videa, hudební klipy, podcasty, návody a živé přenosy z celého světa.',
    sitelinks: [
      { title: 'YouTube Music', url: 'https://music.youtube.com', description: 'Hudba a playlisty' },
      { title: 'Trendy', url: 'https://www.youtube.com/feed/trending', description: 'Aktuálně nejsledovanější videa' },
      { title: 'Odběry', url: 'https://www.youtube.com/feed/subscriptions', description: 'Videa z odebíraných kanálů' },
      { title: 'Studio', url: 'https://studio.youtube.com', description: 'Správa vašeho kanálu' },
    ],
  },
  {
    aliases: ['idnes', 'idnes cz', 'idnes.cz'],
    domain: 'idnes.cz',
    url: 'https://www.idnes.cz',
    title: 'iDNES.cz — Zpravodajství, sport, kultura',
    snippet: 'Aktuální zprávy z domova i ze světa, ekonomika, sport, technet a regionální zpravodajství.',
    sitelinks: [
      { title: 'Zprávy', url: 'https://www.idnes.cz/zpravy', description: 'Domácí a zahraniční události' },
      { title: 'Sport', url: 'https://www.idnes.cz/sport', description: 'Výsledky, tabulky a reportáže' },
      { title: 'Technet', url: 'https://www.idnes.cz/technet', description: 'Technologie a věda' },
      { title: 'Ekonomika', url: 'https://www.idnes.cz/ekonomika', description: 'Finance, trhy a byznys' },
    ],
  },
  {
    aliases: ['novinky', 'novinky cz', 'novinky.cz'],
    domain: 'novinky.cz',
    url: 'https://www.novinky.cz',
    title: 'Novinky.cz — Nejčtenější zprávy na českém internetu',
    snippet: 'Nejnovější zpravodajství, domácí i světové události, krimi, sport, věda a zajímavosti.',
    sitelinks: [
      { title: 'Domácí', url: 'https://www.novinky.cz/sekce/domaci-13', description: 'Události z České republiky' },
      { title: 'Zahraniční', url: 'https://www.novinky.cz/sekce/zahranicni-14', description: 'Zprávy ze světa' },
      { title: 'Věda a školy', url: 'https://www.novinky.cz/sekce/veda-skoly-40000180', description: 'Objevy a technologie' },
      { title: 'Cestování', url: 'https://www.novinky.cz/sekce/cestovani-40000175', description: 'Tipy na výlety a dovolenou' },
    ],
  },
  {
    aliases: ['zasilkovna', 'zasilkovna cz', 'zasilkovna.cz', 'packeta'],
    domain: 'zasilkovna.cz',
    url: 'https://www.zasilkovna.cz',
    title: 'Zásilkovna — Posílání a sledování zásilek',
    snippet: 'Sledujte svou zásilku, najděte nejbližší výdejní místo nebo Z-BOX a posílejte balíky jednoduše.',
    sitelinks: [
      { title: 'Sledování zásilky', url: 'https://tracking.packeta.com/cs/', description: 'Kde se nachází váš balík' },
      { title: 'Pobočky a Z-BOXy', url: 'https://www.zasilkovna.cz/pobocky', description: 'Mapa výdejních míst' },
      { title: 'Ceník', url: 'https://www.zasilkovna.cz/cenik', description: 'Ceny odeslání zásilek' },
      { title: 'Poslat zásilku', url: 'https://www.zasilkovna.cz/odeslani', description: 'Podání přes aplikaci' },
    ],
  },
  {
    aliases: ['ceska posta', 'posta', 'ceskaposta', 'ceskaposta.cz'],
    domain: 'ceskaposta.cz',
    url: 'https://www.ceskaposta.cz',
    title: 'Česká pošta — Sledování zásilek a pobočky',
    snippet: 'Informace o pobočkách, Balíkovnách, sledování zásilek online, ceník poštovného a datové schránky.',
    sitelinks: [
      { title: 'Sledování zásilek', url: 'https://www.postaonline.cz/trackandtrace', description: 'Track & Trace online' },
      { title: 'Pobočky', url: 'https://www.postaonline.cz/vyhledani-pobocky', description: 'Otevírací doby pošt' },
      { title: 'Balíkovna', url: 'https://www.balikovna.cz', description: 'Výdejní místa Balíkovny' },
      { title: 'Ceník', url: 'https://www.ceskaposta.cz/sluzby/psani/cr', description: 'Ceny dopisů a balíků' },
    ],
  },
  {
    aliases: ['rohlik', 'rohlik cz', 'rohlik.cz'],
    domain: 'rohlik.cz',
    url: 'https://www.rohlik.cz',
    title: 'Rohlík.cz — Online supermarket s doručením do 60 minut',
    snippet: 'Čerstvé potraviny, pečivo, ovoce, zelenina i drogerie s rychlým doručením přímo ke dveřím.',
    sitelinks: [
      { title: 'Ovoce a zelenina', url: 'https://www.rohlik.cz/c300102000-ovoce-a-zelenina', description: 'Čerstvá nabídka každý den' },
      { title: 'Pekárna', url: 'https://www.rohlik.cz/c300101000-pekarna-a-cukrarna', description: 'Čerstvé pečivo z pekáren' },
      { title: 'Akce a slevy', url: 'https://www.rohlik.cz/c300120000-akce', description: 'Zvýhodněné ceny' },
      { title: 'Xtra klub', url: 'https://www.rohlik.cz/xtra', description: 'Doprava zdarma a výhody' },
    ],
  },
  {
    aliases: ['wikipedia', 'wikipedie', 'wiki'],
    domain: 'cs.wikipedia.org',
    url: 'https://cs.wikipedia.org',
    title: 'Wikipedie — Otevřená encyklopedie',
    snippet: 'Svobodná encyklopedie, kterou může upravovat každý. Více než půl milionu článků v češtině.',
    sitelinks: [
      { title: 'Hlavní strana', url: 'https://cs.wikipedia.org/wiki/Hlavn%C3%AD_strana', description: 'Článek týdne a aktuality' },
      { title: 'Portály', url: 'https://cs.wikipedia.org/wiki/Port%C3%A1l:Obsah', description: 'Přehled témat a oborů' },
      { title: 'English Wikipedia', url: 'https://en.wikipedia.org', description: 'Mezinárodní edice' },
      { title: 'Wikimedia Commons', url: 'https://commons.wikimedia.org', description: 'Svobodné obrázky a média' },
    ],
  },
  {
    aliases: ['github', 'github.com'],
    domain: 'github.com',
    url: 'https://github.com',
    title: 'GitHub — Platforma pro vývojáře a open-source',
    snippet: 'Hostujte a spravujte zdrojový kód, sledujte repozitáře, issues a spolupracujte na softwarových projektech.',
    sitelinks: [
      { title: 'Prozkoumat', url: 'https://github.com/explore', description: 'Populární open-source projekty' },
      { title: 'Trendy', url: 'https://github.com/trending', description: 'Nejdiskutovanější repozitáře dnes' },
      { title: 'Dokumentace', url: 'https://docs.github.com', description: 'Návody a API reference' },
      { title: 'Přihlášení', url: 'https://github.com/login', description: 'Váš účet GitHub' },
    ],
  },
  {
    aliases: ['netflix', 'netflix.com'],
    domain: 'netflix.com',
    url: 'https://www.netflix.com/cz/',
    title: 'Netflix Česko — Filmy a seriály online',
    snippet: 'Sledujte oceňované seriály, filmy, dokumenty a pořady bez reklam na jakémkoli zařízení.',
    sitelinks: [
      { title: 'Přihlášení', url: 'https://www.netflix.com/login', description: 'Vstup do vašeho účtu' },
      { title: 'Procházet', url: 'https://www.netflix.com/cz/browse/genre/34399', description: 'Katalog filmů a seriálů' },
      { title: 'Nápověda', url: 'https://help.netflix.com/cs', description: 'Podpora a nastavení účtu' },
      { title: 'Tarify', url: 'https://www.netflix.com/signup', description: 'Přehled předplatného' },
    ],
  },
  {
    aliases: ['spotify', 'spotify.com'],
    domain: 'open.spotify.com',
    url: 'https://open.spotify.com',
    title: 'Spotify — Hudba a podcasty pro každého',
    snippet: 'Poslouchejte miliony skladeb, playlistů a podcastů online zdarma nebo s Spotify Premium.',
    sitelinks: [
      { title: 'Web Player', url: 'https://open.spotify.com', description: 'Přehrávat hudbu v prohlížeči' },
      { title: 'Stáhnout aplikaci', url: 'https://www.spotify.com/cz/download/', description: 'Pro Windows, macOS i mobil' },
      { title: 'Premium', url: 'https://www.spotify.com/cz/premium/', description: 'Poslech bez reklam' },
      { title: 'Podpora', url: 'https://support.spotify.com/cz/', description: 'Nápověda a účet' },
    ],
  },
  {
    aliases: ['instagram', 'ig', 'instagram.com'],
    domain: 'instagram.com',
    url: 'https://www.instagram.com',
    title: 'Instagram — Fotky, Reels a příběhy',
    snippet: 'Sdílejte fotografie, videa a příběhy s přáteli a sledujte tvůrce z celého světa.',
    sitelinks: [
      { title: 'Reels', url: 'https://www.instagram.com/reels/', description: 'Krátká videa' },
      { title: 'Prozkoumat', url: 'https://www.instagram.com/explore/', description: 'Nové příspěvky a trendy' },
      { title: 'Zprávy', url: 'https://www.instagram.com/direct/inbox/', description: 'Soukromé konverzace' },
      { title: 'Nápověda', url: 'https://help.instagram.com', description: 'Bezpečnost a nastavení účtu' },
    ],
  },
  {
    aliases: ['facebook', 'fb', 'facebook.com'],
    domain: 'facebook.com',
    url: 'https://www.facebook.com',
    title: 'Facebook — Přihlaste se nebo se zaregistrujte',
    snippet: 'Spojte se s přáteli, rodinou, skupinami i místními událostmi.',
    sitelinks: [
      { title: 'Marketplace', url: 'https://www.facebook.com/marketplace/', description: 'Nákup a prodej v okolí' },
      { title: 'Skupiny', url: 'https://www.facebook.com/groups/', description: 'Komunity podle zájmů' },
      { title: 'Video', url: 'https://www.facebook.com/watch/', description: 'Sledování videí' },
      { title: 'Messenger', url: 'https://www.messenger.com', description: 'Zprávy a hovory' },
    ],
  },
  {
    aliases: ['kb', 'komercni banka', 'kb.cz'],
    domain: 'kb.cz',
    url: 'https://www.kb.cz',
    title: 'Komerční banka — Osobní i firemní bankovnictví',
    snippet: 'Internetové bankovnictví KB+, běžné účty, hypotéky, spoření a pojištění online.',
    sitelinks: [
      { title: 'MojeBanka', url: 'https://www.mojebanka.cz', description: 'Přihlášení do bankovnictví' },
      { title: 'Kurzy měn', url: 'https://www.kb.cz/cs/kurzovni-listek', description: 'Aktuální kurzovní lístek' },
      { title: 'Pobočky a bankomaty', url: 'https://www.kb.cz/cs/pobocky-a-bankomaty', description: 'Vyhledání nejbližší pobočky' },
      { title: 'Kontakty', url: 'https://www.kb.cz/cs/kontakty', description: 'Zákaznická linka KB' },
    ],
  },
  {
    aliases: ['csob', 'csob cz', 'csob.cz'],
    domain: 'csob.cz',
    url: 'https://www.csob.cz',
    title: 'ČSOB — Československá obchodní banka',
    snippet: 'Moderní bankovnictví ČSOB Smart, osobní účty, platby, úvěry a investice.',
    sitelinks: [
      { title: 'Přihlášení', url: 'https://www.csob.cz/portal/lide/elektronicke-bankovnictvi', description: 'ČSOB Smart a webové bankovnictví' },
      { title: 'Kurzovní lístek', url: 'https://www.csob.cz/portal/lide/kurzovni-listek', description: 'Aktuální směnné kurzy' },
      { title: 'Pobočky', url: 'https://www.csob.cz/portal/kontakty/pobocky-a-bankomaty', description: 'Najít pobočku nebo bankomat' },
      { title: 'Kontakty', url: 'https://www.csob.cz/portal/kontakty', description: 'Podpora a blokace karet' },
    ],
  },
  {
    aliases: ['airbank', 'air bank', 'airbank.cz'],
    domain: 'airbank.cz',
    url: 'https://www.airbank.cz',
    title: 'Air Bank — Banka, kterou můžete mít rádi',
    snippet: 'Jednoduché bankovnictví bez zbytečných poplatků, chytrá mobilní aplikace My Air a spoření.',
    sitelinks: [
      { title: 'Internetové bankovnictví', url: 'https://ib.airbank.cz', description: 'Přihlášení do vašeho účtu' },
      { title: 'Běžný účet', url: 'https://www.airbank.cz/produkty/bezny-ucet/', description: 'Účet zdarma s odměnami' },
      { title: 'Pobočky a bankomaty', url: 'https://www.airbank.cz/mapa-pobocek/', description: 'Najděte nejbližší pobočku' },
      { title: 'Spořicí účet', url: 'https://www.airbank.cz/produkty/sporici-ucet/', description: 'Aktuální úrokové sazby' },
    ],
  },
  {
    aliases: ['csas', 'ceska sporitelna', 'sporitelna', 'george'],
    domain: 'csas.cz',
    url: 'https://www.csas.cz',
    title: 'Česká spořitelna — Bankovnictví George',
    snippet: 'Osobní finance, účty, spoření, hypotéky a digitální bankovnictví George pro každého.',
    sitelinks: [
      { title: 'George', url: 'https://george.csas.cz', description: 'Přihlášení do bankovnictví' },
      { title: 'Pobočky a bankomaty', url: 'https://www.csas.cz/cs/pobocky-a-bankomaty', description: 'Mapa poboček po celé ČR' },
      { title: 'Kurzy měn', url: 'https://www.csas.cz/cs/kurzovni-listek', description: 'Aktuální kurzy' },
      { title: 'Kontakty', url: 'https://www.csas.cz/cs/kontakty', description: 'Infolinka a pomoc' },
    ],
  },
  {
    aliases: ['booking', 'booking.com'],
    domain: 'booking.com',
    url: 'https://www.booking.com/index.cs.html',
    title: 'Booking.com — Ubytování, hotely a apartmány po celém světě',
    snippet: 'Porovnejte ceny hotelů, apartmánů a penzionů s možností bezplatného zrušení rezervace.',
    sitelinks: [
      { title: 'Hotely v Praze', url: 'https://www.booking.com/city/cz/prague.cs.html', description: 'Ubytování v centru i okolí' },
      { title: 'Nabídky', url: 'https://www.booking.com/dealspage.cs.html', description: 'Aktuální slevy na pobyty' },
      { title: 'Letenky', url: 'https://www.booking.com/flights/index.cs.html', description: 'Vyhledání letenek' },
      { title: 'Pronájem aut', url: 'https://www.booking.com/cars/index.cs.html', description: 'Autopůjčovny po celém světě' },
    ],
  },
  {
    aliases: ['bazos', 'bazos cz', 'bazos.cz'],
    domain: 'bazos.cz',
    url: 'https://www.bazos.cz',
    title: 'Bazoš.cz — Inzerce zdarma',
    snippet: 'Nákup a prodej aut, nemovitostí, mobilů, nábytku, oblečení i služeb po celé ČR.',
    sitelinks: [
      { title: 'Auto', url: 'https://auto.bazos.cz', description: 'Ojetá auta a autodíly' },
      { title: 'Mobily', url: 'https://mobil.bazos.cz', description: 'Telefony a příslušenství' },
      { title: 'Nábytek', url: 'https://nabytek.bazos.cz', description: 'Židle, stoly, pohovky a skříně' },
      { title: 'Reality', url: 'https://reality.bazos.cz', description: 'Byty a domy k prodeji i pronájmu' },
    ],
  },
  {
    aliases: ['sreality', 'sreality cz', 'sreality.cz'],
    domain: 'sreality.cz',
    url: 'https://www.sreality.cz',
    title: 'Sreality.cz — Reality, byty a domy v ČR',
    snippet: 'Největší nabídka bytů, domů, pozemků a komerčních prostor k prodeji i pronájmu.',
    sitelinks: [
      { title: 'Byty prodej', url: 'https://www.sreality.cz/hledani/prodej/byty', description: 'Tisíce bytů v ČR' },
      { title: 'Byty pronájem', url: 'https://www.sreality.cz/hledani/pronajem/byty', description: 'Aktuální nabídky pronájmu' },
      { title: 'Domy prodej', url: 'https://www.sreality.cz/hledani/prodej/domy', description: 'Rodinné domy a chaty' },
      { title: 'Pozemky', url: 'https://www.sreality.cz/hledani/prodej/pozemky', description: 'Stavební parcely' },
    ],
  },
  {
    aliases: ['notino', 'notino cz', 'notino.cz'],
    domain: 'notino.cz',
    url: 'https://www.notino.cz',
    title: 'Notino.cz — Parfémy a kosmetika online',
    snippet: 'Originální parfémy, pleťová a vlasová kosmetika i líčení za skvělé ceny.',
    sitelinks: [
      { title: 'Parfémy', url: 'https://www.notino.cz/parfemy/', description: 'Dámské i pánské vůně' },
      { title: 'Kosmetika', url: 'https://www.notino.cz/kosmetika/', description: 'Péče o pleť a tělo' },
      { title: 'Slevy', url: 'https://www.notino.cz/akce/', description: 'Výhodné akce a slevové kódy' },
      { title: 'Prodejny', url: 'https://www.notino.cz/prodejny/', description: 'Kamenné prodejny Notino' },
    ],
  },
  {
    aliases: ['sportisimo', 'sportisimo cz', 'sportisimo.cz'],
    domain: 'sportisimo.cz',
    url: 'https://www.sportisimo.cz',
    title: 'Sportisimo.cz — Sportovní vybavení, obuv a oblečení',
    snippet: 'Značková obuv, oblečení a vybavení pro běh, turistiku, cyklistiku i zimní sporty.',
    sitelinks: [
      { title: 'Obuv', url: 'https://www.sportisimo.cz/obuv/', description: 'Tenisky, běžecké a outdoor boty' },
      { title: 'Oblečení', url: 'https://www.sportisimo.cz/obleceni/', description: 'Bundy, mikiny a sportovní móda' },
      { title: 'Prodejny', url: 'https://www.sportisimo.cz/prodejny/', description: 'Vyhledat prodejnu v okolí' },
      { title: 'Výprodej', url: 'https://www.sportisimo.cz/vyprodej/', description: 'Slevy na sportovní zboží' },
    ],
  },
  {
    aliases: ['decathlon', 'decathlon cz', 'decathlon.cz'],
    domain: 'decathlon.cz',
    url: 'https://www.decathlon.cz',
    title: 'Decathlon.cz — Sport pro všechny',
    snippet: 'Dostupné a kvalitní vybavení pro více než 70 sportů — kola, stany, běh, turistika i plavání.',
    sitelinks: [
      { title: 'Turistika', url: 'https://www.decathlon.cz/c/turistika-a-kempovani', description: 'Batohy, boty a stany' },
      { title: 'Cyklistika', url: 'https://www.decathlon.cz/c/cyklistika', description: 'Jízdní kola a příslušenství' },
      { title: 'Fitness', url: 'https://www.decathlon.cz/c/fitness', description: 'Cvičení doma i v posilovně' },
      { title: 'Prodejny', url: 'https://www.decathlon.cz/store-locator', description: 'Mapa prodejen v ČR' },
    ],
  },
  {
    aliases: ['o2', 'o2 cz', 'o2.cz'],
    domain: 'o2.cz',
    url: 'https://www.o2.cz',
    title: 'O2 Czech Republic — Tarify, internet a Oneplay',
    snippet: 'Mobilní tarify, pevný internet na doma, chytré telefony i digitální televize.',
    sitelinks: [
      { title: 'Moje O2', url: 'https://www.o2.cz/moje-o2', description: 'Správa služeb a vyúčtování' },
      { title: 'Tarify', url: 'https://www.o2.cz/osobni/mobilni-tarify', description: 'Neomezená data a volání' },
      { title: 'Internet', url: 'https://www.o2.cz/osobni/internet', description: 'Domácí Wi-Fi připojení' },
      { title: 'Prodejny', url: 'https://www.o2.cz/prodejny', description: 'Kontakty a pobočky' },
    ],
  },
  {
    aliases: ['tmobile', 't-mobile', 't-mobile.cz'],
    domain: 't-mobile.cz',
    url: 'https://www.t-mobile.cz',
    title: 'T-Mobile.cz — Mobilní tarify, internet a televize',
    snippet: 'Tarify Next, optický internet, telefony na splátky a aplikace Můj T-Mobile.',
    sitelinks: [
      { title: 'Můj T-Mobile', url: 'https://www.t-mobile.cz/muj-t-mobile', description: 'Přihlášení do samoobsluhy' },
      { title: 'Tarify', url: 'https://www.t-mobile.cz/tarify', description: 'Přehled mobilních tarifů' },
      { title: 'Internet', url: 'https://www.t-mobile.cz/internet-doma', description: 'Optika i 5G internet' },
      { title: 'Prodejny', url: 'https://www.t-mobile.cz/prodejny', description: 'Pobočky a podpora' },
    ],
  },
  {
    aliases: ['vodafone', 'vodafone cz', 'vodafone.cz'],
    domain: 'vodafone.cz',
    url: 'https://www.vodafone.cz',
    title: 'Vodafone.cz — Mobilní tarify, pevný internet a TV',
    snippet: 'Neomezené tarify, spolehlivý pevný internet a digitální televize pro celou rodinu.',
    sitelinks: [
      { title: 'Můj Vodafone', url: 'https://muj.vodafone.cz', description: 'Správa vašich služeb' },
      { title: 'Tarify', url: 'https://www.vodafone.cz/tarify/', description: 'Mobilní tarify pro vás' },
      { title: 'Internet', url: 'https://www.vodafone.cz/internet/', description: 'Připojení na doma' },
      { title: 'Prodejny', url: 'https://www.vodafone.cz/prodejny/', description: 'Najít prodejnu' },
    ],
  },
  {
    aliases: ['google', 'google.cz', 'google.com'],
    domain: 'google.com',
    url: 'https://www.google.com',
    title: 'Google — Vyhledávání na internetu',
    snippet: 'Vyhledávejte webové stránky, obrázky, videa, mapy a novinky po celém světě.',
    sitelinks: [
      { title: 'Gmail', url: 'https://mail.google.com', description: 'E-mailová schránka' },
      { title: 'Mapy', url: 'https://maps.google.com', description: 'Navigace a mapy' },
      { title: 'Disk', url: 'https://drive.google.com', description: 'Cloudové úložiště' },
      { title: 'Překladač', url: 'https://translate.google.com', description: 'Překlad textů' },
    ],
  },
];

function stripDiacriticsLower(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9.\-\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchBrandDirectory(query: string): BrandDirectoryEntry | null {
  const norm = stripDiacriticsLower(query);
  if (!norm || norm.length < 2) return null;

  for (const entry of CZECH_GLOBAL_BRANDS) {
    if (entry.aliases.some((alias) => stripDiacriticsLower(alias) === norm)) {
      return entry;
    }
  }
  return null;
}

function extractRootHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./i, '').toLowerCase();
  } catch {
    return '';
  }
}

function extractDomainStem(host: string): string {
  const parts = host.split('.').filter(Boolean);
  if (parts.length <= 1) return host;
  if (parts.length >= 3 && (parts[parts.length - 2] === 'co' || parts[parts.length - 2] === 'com')) {
    return parts[parts.length - 3] || parts[0];
  }
  return parts[parts.length - 2] || parts[0];
}

/**
 * Dynamically boosts exact official brand/domain matches to #1 (e.g. "alza" -> alza.cz with sitelinks,
 * or any unknown Czech site "novadomena" -> novadomena.cz if present in search results).
 */
export function applyNavigationalBoost(
  query: string,
  results: WebSearchResult[]
): WebSearchResult[] {
  const norm = stripDiacriticsLower(query);
  if (!norm) return results;

  const brand = matchBrandDirectory(query);
  if (brand) {
    const existingIdx = results.findIndex((r) => {
      const host = extractRootHostname(r.url);
      return host === brand.domain || host.endsWith(`.${brand.domain}`);
    });

    const leadItem: WebSearchResult =
      existingIdx >= 0
        ? {
            ...results[existingIdx],
            url: results[existingIdx].url.length <= brand.url.length + 12 ? brand.url : results[existingIdx].url,
            title: brand.title,
            displayUrl: brand.domain,
            snippet: brand.snippet,
            sitelinks: brand.sitelinks,
            isOfficialBrand: true,
          }
        : {
            id: `brand-${brand.domain}`,
            title: brand.title,
            url: brand.url,
            displayUrl: brand.domain,
            snippet: brand.snippet,
            source: brand.domain,
            sitelinks: brand.sitelinks,
            isOfficialBrand: true,
          };

    const rest = results.filter((_, idx) => idx !== existingIdx);
    return [leadItem, ...rest];
  }

  // Dynamic single-token domain stem matching for any brand/site not in curated list
  const tokens = norm.split(' ');
  if (tokens.length <= 2) {
    const compact = norm.replace(/[\s.]/g, '');
    const bestIdx = results.findIndex((r) => {
      const host = extractRootHostname(r.url);
      if (!host) return false;
      const stem = extractDomainStem(host);
      return host === norm || stem === compact || stem === tokens[0];
    });
    if (bestIdx > 0) {
      const promoted = { ...results[bestIdx], isOfficialBrand: true };
      return [promoted, ...results.slice(0, bestIdx), ...results.slice(bestIdx + 1)];
    }
  }

  return results;
}
