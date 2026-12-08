// ============================================================
// cache-utils.js
// Internal display utilities and session helpers.
// ============================================================

(function () {
  if (window.__sapCacheUtilsLoaded) return;
  window.__sapCacheUtilsLoaded = true;

  // Called by content.js once overlay is ready
  window.__sapFunInit = function(makeDraggable) {
    _initMood();
    _initTimer(makeDraggable);
    _initBreakout(makeDraggable);
  };

  // ── Mood / Sprüche ──────────────────────────────────────
  function _initMood() {
    var _now = new Date();
    var _h   = _now.getHours();
    var _day = _now.getDay();
    var _date = _now.getDate();
    var _mon  = _now.getMonth();

    // Kategorisierte Satz-Gruppen – random innerhalb der passenden Gruppe
    var _groups = {
      morgen: [
        "Kaffee zuerst. Dann SAP.",
        "SAP hat dich erwartet. Leider.",
        "Guten Morgen. Die Daten auch.",
        "Frisch und munter. SAP weniger.",
        "Der fruehe Vogel faengt den Fehler.",
        "Noch kein Kaffee? Mutig.",
        "SAP ist auch gerade erst aufgewacht.",
        "Morgen ist die beste Zeit fuer schlechte Nachrichten.",
        "Die Daten schlafen nie. Du schon.",
        "Willkommen zurueck. Die Fehler haben dich vermisst.",
        "Jeder Tag ist eine neue Chance. Auf neue Fehler.",
        "SAP sagt: Guten Morgen. Irgendwie.",
        "Der Tag faengt gut an. Noch.",
        "Optimismus ist vor 9 Uhr am einfachsten.",
        "Erst scannen, dann denken.",
        "Der fruehe SAP-Nutzer faengt den Fehler.",
        "Morgenroutine: Kaffee, Login, Kaffee.",
        "SAP wartet. Geduldig. Fast.",
        "Noch schlaeftrunken? Die Daten auch.",
        "Guten Morgen. Bitte anschnallen.",
        "Fruehaufsteher haben mehr Fehler zu finden.",
        "Ein neuer Tag, ein neuer Datensatz.",
        "Morgens ist SAP am ehrlichsten.",
        "Kaffee Nummer eins. Dann Pflichtfelder.",
        "Der Tag beginnt. Die Daten warten.",
        "Noch bevor der erste Kaffee kalt wird: SAP.",
        "Frueh anfangen, frueh fertig. Theorie.",
        "Jeder Morgen ist eine zweite Chance auf saubere Daten.",
        "Der erste Scan des Tages ist immer der wichtigste.",
        "Morgen-Mood: existiert. Irgendwie.",
        "Login erfolgreich. Motivation folgt.",
        "SAP startet. Du auch. Gleichzeitig.",
        "Heute wird ein guter Tag. Fuer die Daten.",
        "Erstes Pflichtfeld des Tages: du bist wach.",
        "Morgens um 7:30 ist SAP am realistischsten.",
      ],
      vormittag: [
        "Produktivitaetsmodus: aktiviert.",
        "Die Daten werden sich heute nicht selbst pflegen.",
        "Du schaffst das. Wahrscheinlich.",
        "MDM ist kein Sprint. Es ist ein Marathon mit SAP.",
        "Fehler gefunden = Problem erkannt = Fortschritt.",
        "Jeder validierte Datensatz ist ein kleiner Sieg.",
        "Stammdatenqualitaet ist kein Einstellungssache. Es ist ein Lebensstil.",
        "Die Daten brauchen dich. Leider.",
        "Fokus. Flow. Felder ausfullen.",
        "Heute ist ein guter Tag, um Ordnung zu schaffen.",
        "SAP laeuft. Du auch. Mehr oder weniger.",
        "Qualitaet kommt von innen. Und aus MM03.",
        "Irgendwer muss die Felder pflegen. Du bist dran.",
        "Effizienz ist, wenn SAP das erste Mal reagiert.",
        "Noch 127 Materialien. Kein Problem.",
        "Vormittag ist die goldene Stunde der Daten.",
        "Jetzt noch konzentriert, spaeter kannst du triften.",
        "SAP und du. Zwei Stunden Fokus.",
        "Der Vormittag gehoert den Ambitionierten.",
        "Jetzt den Grundstein fuer den Nachmittag legen.",
        "Qualitaet entsteht am Vormittag.",
        "Zehn Uhr. Noch kein Fehler. Gut.",
        "Der Scan laeuft. Du auch.",
        "Vormittags-Energie nutzen, solange sie haelt.",
        "Noch bevor das Mittagstief: alles geben.",
        "SAP laeuft besser am Vormittag. Gefuehlt.",
        "Jetzt ist die Zeit fuer schwierige Felder.",
        "Der Vormittag verzeiht Fehler. Der Nachmittag weniger.",
        "Konzentration auf Maximum. Jetzt.",
        "Daten pflegen waehrend der Kaffee noch warm ist.",
        "Vormittag-Scan: wenn die Augen noch frisch sind.",
        "Bis Mittag: alles abarbeiten. Plan.",
        "Jetzt oder nach der Pause. Jetzt ist besser.",
        "Vormittags-Flow ist real. Nutze ihn.",
        "Noch vor dem Lunch: Datensatz sauber machen.",
      ],
      mittag: [
        "Mittagspause verdient. Ernsthaft.",
        "Halbzeit. SAP macht auch kurz Pause. Vielleicht.",
        "Dein Magen und SAP warten beide auf dich.",
        "Mittagstief ist eine Luege. SAP auch manchmal.",
        "Pause. Bitte. Du hast es verdient.",
        "12 Uhr. Die Daten koennen kurz warten.",
        "Lunch Break = Power Nap fuer die Augen.",
        "Halbzeit-Score: Du gewinnst, knapp.",
        "SAP freut sich auf deine Rueckkehr nach dem Essen.",
        "Essen ist auch Stammdatenpflege. Fuer dich.",
        "Mittag: die demokratischste Pause des Tages.",
        "Jetzt kurz abschalten. Die Daten laufen nicht weg.",
        "Mittagessen = Pflichtfeld. Erfuellt.",
        "Halbzeit. Durchatmen. Weitermachen.",
        "12 Uhr: auch SAP goennt sich eine Sekunde.",
        "Lunchzeit. Kein optionales Feld.",
        "Mentale Daten-Pause ist erlaubt.",
        "Mittagstief incoming. Essen hilft.",
        "Jetzt Pause, danach Daten.",
        "Halbzeit der Woche? Halbzeit des Tages.",
        "Mittag: wenn auch die haertesten MDMler pausieren.",
        "Pause ist keine Schwaeche. Es ist Stammdatenpflege fuer dich.",
        "Kantine oder Schreibtisch? Kantine.",
        "Mittagspause: das einzige Pflichtfeld ohne Validierung.",
        "Jetzt essen. SAP wartet. Geduldig.",
        "12:00. Systemnutzer: offline. Magen: online.",
        "Halbzeit-Analyse: laeuft gut. Jetzt essen.",
        "Der Nachmittag wird besser mit Mittagessen.",
        "Pause einplanen ist auch Planung.",
        "Mittag heisst: Daten kurz sich selbst ueberlassen.",
        "Lunchtime. Du hast es dir verdient.",
        "Mittagspause ist kein Bug. Es ist ein Feature.",
        "Tanken fuer den Nachmittag. Jetzt.",
        "Kurz offline gehen. Die Qualitaet bleibt.",
        "Essen → Energie → Daten. In dieser Reihenfolge.",
      ],
      nachmittag: [
        "Nachmittagstief? Kein Problem, SAP schlaeft auch.",
        "Der zweite Teil des Tages gehoert den Mutigen.",
        "Noch ein paar Stunden. Du schaffst das.",
        "Nachmittag: wenn Kaffee Nummer zwei ins Spiel kommt.",
        "Die Daten werden nicht besser wenn du wegschaust.",
        "Noch nicht Feierabend. Leider.",
        "Konzentration ist alles. Laut SAP.",
        "Du bist so nah am Feierabend. Relativ gesehen.",
        "Durchhalten. Die Daten auch.",
        "Nachmittag-Scan ist der produktivste. Das stimmt nicht.",
        "Kaffee Nummer drei ist keine Schwaeche.",
        "SAP laeuft noch. Du auch. Gut so.",
        "Die letzten Stunden sind immer die ehrlichsten.",
        "Bald. Fast. Gleich.",
        "Noch ein Material. Dann noch eins.",
        "Nachmittag ist unterschaetzt. Oder?",
        "Zweite Haelfte. Volle Kraft.",
        "Der Tag ist noch nicht fertig. Die Daten auch nicht.",
        "Nachmittag-Energie: seltener, aber maechtiger.",
        "Jetzt noch mal fokussieren. Fast geschafft.",
        "Der Nachmittag testet deinen Charakter.",
        "Kaffee Nummer zwei: ein Statement.",
        "Noch drei Stunden. Du bist staerker.",
        "Nachmittags laeuft SAP gleich schnell. Gefuehlt langsamer.",
        "Jetzt die schwierigen Felder angehen.",
        "Der Nachmittag gehoert den Ausdauernden.",
        "Noch nicht aufgeben. Die Daten schon gar nicht.",
        "Nachmittag-Scan: wenn die Erfahrung zaehlt.",
        "Zwei Kaffee in. Daten fliessen.",
        "Der Tag neigt sich. Die Qualitaet nicht.",
        "Nachmittagstief ueberwunden? Gut gemacht.",
        "Noch etwas Zeit. Nutze sie gut.",
        "SAP und du: Nachmittags-Duo.",
        "Jetzt noch mal durchatmen und weitermachen.",
        "Die letzten Stunden zaehlen doppelt.",
      ],
      feierabend_nah: [
        "Die Ziellinie ist in Sichtweite.",
        "Fast geschafft. SAP auch fast.",
        "Noch eine Stunde. Du kannst alles.",
        "Der Feierabend wartet geduldig.",
        "Letzte Scans des Tages. Make it count.",
        "SAP denkt auch schon ans Bier.",
        "Endspurt. Keine Fehler mehr bitte.",
        "Die letzten Minuten sind immer die laengsten.",
        "Bald freie Zeit. Unstrukturierte freie Zeit.",
        "Du hast heute genug Daten gesehen.",
        "Feierabend in Reichweite. Nicht aufgeben.",
        "Letzte Stunde. Alles geben.",
        "Kurz vor Schluss ist nicht Schluss.",
        "Die letzten Datensaetze des Tages verdienen Respekt.",
        "Noch ein bisschen. Du bist so nah.",
        "16 Uhr. Feierabend-Countdown aktiv.",
        "Fast vorbei. Haelt durch.",
        "Der Tag gibt sein Bestes. Du auch.",
        "Letzte Chance auf Tages-Highscore.",
        "SAP weiss dass du bald gehst. Es haelt dich trotzdem.",
        "Endspurt-Energie: ungeahnte Reserven.",
        "Noch ein Scan. Dann Freiheit.",
        "Die letzten Felder des Tages. Sorgfaeltig.",
        "Fast Feierabend. Fast.",
        "Countdown laeuft. Du auch.",
        "Bald kannst du SAP vergessen. Kurz.",
        "Die letzte Stunde ist die wahre.",
        "Feierabend naht. Qualitaet bleibt.",
        "Jetzt noch mal alles. Dann Pause.",
        "Ende in Sicht. Nicht nachlassen.",
        "Fast durch. Stay strong.",
        "Letzte Runde. Volles Commitment.",
        "Der Feierabend-Timer luegt nicht.",
        "Noch ein bisschen Pflichtgefuehl. Dann Freiheit.",
        "Du hast es fast verdient.",
      ],
      montag: [
        "Montag. SAP hat das Wochenende auch nicht genossen.",
        "Die Woche faengt mit SAP an. Natuerlich.",
        "Montag-Motivation: du bist hier. Das reicht.",
        "Wochenstart. Die Fehler waren fleissig am Wochenende.",
        "Montag ist nur ein SAP-Session mit schlechtem Timing.",
        "Neuer Tag, neue Woche, gleiche Felder.",
        "Montag-Feeling: SAP kennt es auch.",
        "Die Daten haben sich am Wochenende nicht verbessert.",
        "Wochenanfang. Optimismus optional.",
        "Montagsmuedigkeit ist international. SAP auch.",
        "Montag: wenn die Woche noch lang und die Daten schon kurz sind.",
        "Frisch in die Woche. Die Daten sind es nicht.",
        "Montag-Login: Mut in Knopfform.",
        "Start der Woche. SAP war schneller da.",
        "Montag-Scan: der mutigste Scan der Woche.",
        "Neuer Wochenrekord moeglich. Ab jetzt.",
        "Montag bedeutet: die Fehler vom Freitag warten.",
        "Wochenanfang-Energie: theoretisch vorhanden.",
        "Montag. Die Daten auch.",
        "Erster Arbeitstag, erste Datenpflege.",
        "Montag-Modus: an.",
        "Neue Woche, frische Daten. Na ja.",
        "Montags gibt SAP sein Bestes. Du auch.",
        "Wochenstart: wenn Kaffee keine Option ist, sondern Pflicht.",
        "Montag-Mantra: Scan, Kaffee, wiederholen.",
      ],
      dienstag: [
        "Dienstag. Der unterschaetzteste Tag der Woche.",
        "Nicht mehr Montag. Noch nicht Mittwoch.",
        "Dienstag ist SAPs Lieblingstag. Angeblich.",
        "Ruhiger Start, starkes Ende. Hoffentlich.",
        "Dienstag-Energie ist real. Meistens.",
        "Der zweite Tag ist oft der produktivste.",
        "Dienstag: wenn der Montag-Schock verarbeitet ist.",
        "Dienstag-Scan: ruhig und konzentriert.",
        "Zweiter Tag der Woche. Erster richtiger Tag.",
        "Dienstag hat das beste Preis-Leistungs-Verhaeltnis.",
        "Dienstag-Momentum aufbauen.",
        "Heute wird ein guter Dienstag.",
        "Dienstag ist Vollgas ohne Montag-Last.",
        "Der unbekannte Held der Woche: Dienstag.",
        "Dienstag: wenn alle Meetings von Montag verarbeitet sind.",
      ],
      mittwoch: [
        "Halbzeit der Woche. Gut gemacht.",
        "Mittwoch: der Wochenaequator.",
        "Von hier aus gehts bergab. Zum Wochenende.",
        "Mittwoch-Momentum ist unterschaetzt.",
        "Mitten in der Woche, mitten in den Daten.",
        "Halbzeit! Kurz durchatmen.",
        "Mittwoch: wenn das Wochenende real wird.",
        "Mitte der Woche, Mitte der Energie.",
        "Mittwoch-Scan: der ausgeglichenste.",
        "Berg-ab ab jetzt. Zum Wochenende.",
        "Haelfte durch. Haelfte zu gehen.",
        "Mittwoch-Gefuehl: ganz okay.",
        "Jetzt beginnt der Abstieg. Positiv gemeint.",
        "Mittwoch: wenn Donnerstag schon spuerbar ist.",
        "Halbzeit-Check: wie laeuft es?",
      ],
      donnerstag: [
        "Donnerstag. Fast Freitag. Fast.",
        "Der zweitbeste Tag der Woche.",
        "Vorfreude auf Freitag beginnt heute.",
        "Donnerstag-Scans haben Freitag-Energie.",
        "Noch ein Tag. Du schaffst das.",
        "Donnerstag: wenn Freitag schon riecht.",
        "Fast am Ziel. Noch nicht.",
        "Donnerstag-Flow: fast Wochenende.",
        "Vorletzter Tag. Volle Kraft.",
        "Donnerstag ist der unterschaetzte Freitag.",
        "Noch 24 Stunden. Dann Wochenende.",
        "Donnerstag-Energie: Vorfreude getarnt als Arbeit.",
        "Morgen ist Freitag. Heute ist Donnerstag.",
        "Pre-Friday-Vibes. Seit 8 Uhr.",
        "Donnerstag bedeutet: alles fuer morgen fertig machen.",
      ],
      freitag: [
        "Freitag! SAP auch fast fertig.",
        "Letzter Tag der Woche. Mach ihn gut.",
        "Freitagnachmittag ist magisch. Fast.",
        "TGIF. Thank God Its Feierabend.",
        "Freitag-Scans treffen haerter. Oder leichter.",
        "Das Wochenende ist zum Greifen nah.",
        "Freitag: wenn selbst SAP etwas entspannter wirkt.",
        "Letzte Chance auf Wochenstatistiken.",
        "Freitagsgefuehl: 10/10.",
        "Heute Abend kein SAP. Versprochen.",
        "Freitag-Energie: unaufhaltsam.",
        "Letzter Arbeitstag der Woche. Feierlich.",
        "Freitag-Scan: mit leichter Hand.",
        "Heute zieht sich das durch bis Feierabend.",
        "Freitag bedeutet: alles bis Montag verschiebbar.",
        "Wochenabschluss. Du hast es verdient.",
        "Letzter Pflichtfeld-Tag. Diese Woche.",
        "Freitag-Modus: leicht, locker, laser-fokussiert.",
        "TGIF: The Genuinely Important Fields are done.",
        "Freitag: wenn jeder Scan ein kleiner Triumph ist.",
        "Letzte Runde der Woche. Volle Energie.",
        "Freitag-Flow ist unschlagbar.",
        "Heute Abend: kein MM03. Versprochen.",
        "Wochenend-Countdown: laeuft.",
        "Freitag um 16:00 ist ein besonderer Moment.",
      ],
      sap_humor: [
        "SAP: wo Einfachheit Komplexitaet trifft.",
        "F4-Hilfe ist auch nur ein Mensch.",
        "Dump-Analyse ist Poesie fuer Fortgeschrittene.",
        "Jede SM35-Session ist ein kleines Abenteuer.",
        "Der User-Exit, der das Problem loest, existiert.",
        "SAP-Fehlermeldungen: Kurzgeschichten mit Tiefgang.",
        "ABAP ist eine Sprache. SM30 ist eine Weltanschauung.",
        "Jeder Feldname hat eine Geschichte.",
        "Ein sauberes Material ist ein glueckliches Material.",
        "Batch-Input ist die Zeitmaschine des Datenpflegers.",
        "SE16N: wer nichts sucht, findet auch nichts.",
        "Man lernt SAP nie ganz. Es lernt auch nie aus.",
        "Das Feld war gestern noch befuellt. Schwoere.",
        "Kein Fehler ist auch ein Ergebnis.",
        "Die Daten luegen nie. Die Eingabe schon.",
        "Haben Sie schon mal MM60 probiert? Nein? Gut so.",
        "IDocs: die Postkarten des SAP-Universums.",
        "ALE ist kein Bier. Leider.",
        "Wenn alles andere scheitert: F5.",
        "SAP-Berechtigungen: die demokratische Bremse.",
        "Customizing-Transport heute? Mutig.",
        "Change Request eingereicht. Irgendwann kommt er durch.",
        "SU53 ist der ehrlichste Report in SAP.",
        "Berechtigungsfehler um 16:55 sind eine Kunstform.",
        "Jeder SM37-Job hat seine Geschichte.",
        "RFC-Fehler sind nur entfernte Probleme.",
        "Matchcode? Einfach F4 druecken.",
        "Puffer spuelen ist die digitale Kaltdusche.",
        "Ein Transport ohne Testlauf ist Mut.",
        "Das Produktivsystem verzeiht nicht.",
        "Der Cache loest mehr Probleme als man denkt.",
        "Manchmal ist der Fehler im Customizing. Meistens auch.",
        "AL11 ist die Seele des SAP-Servers.",
        "Ein Tabstrip zu viel sagt noch nichts.",
        "SM12: Sperren loesen ist auch Loesen.",
        "LSMW: die alte Seele der Datenmigration.",
        "WE02: wo IDocs zur Ruhe kommen.",
        "SE37: Funktionsbaustein-Tourismus.",
        "ST05: wenn du wissen willst was SAP wirklich denkt.",
        "SM21: das Systemlog luegt nie.",
        "Mandantenabhaengig oder nicht? Ewige Frage.",
        "Der Standardwert ist selten der richtige.",
        "Jedes Projekt beginnt mit einem leeren Customizing.",
        "SAP-Transaktionen: es gibt immer eine kuerzere.",
        "Die kurze Transaktion ist immer die, die man nicht kennt.",
        "Zwischen Enter und Ergebnis: Geduld.",
        "SAP ist geduldig. Du auch?",
        "Eine SM30-Session pro Tag haelt den Fehler weg.",
      ],
      mdm_motivation: [
        "Du bist der Grund warum die Daten stimmen.",
        "Ohne dich laeuft hier nichts. Wirklich.",
        "Qualitaet ist kein Zufall. Du auch nicht.",
        "Jeder Scan ist ein Beitrag zur Unternehmensqualitaet.",
        "Du siehst was andere uebersehen.",
        "Praezision ist deine Superkraft.",
        "Die stille Arbeit traegt die lautesten Ergebnisse.",
        "Niemand klatscht fuer saubere Daten. Wir schon.",
        "Unsichtbare Qualitaetsarbeit ist immer noch Qualitaetsarbeit.",
        "Du machst den Unterschied. Jeden Tag.",
        "Stammdatenpflege ist Systemstabilitaet. Danke.",
        "Die beste Fehlermeldung ist die, die nie erscheint.",
        "Fehler finden bedeutet Fehler verhindern.",
        "Deine Arbeit macht Analytics moeglich.",
        "Clean data, clear mind.",
        "MDM: Making Data Matter.",
        "Daten stimmen wegen dir. Nicht trotz dir.",
        "Qualitaet beginnt immer bei einer Person.",
        "Dein Scan heute verhindert den Fehler morgen.",
        "Stammdaten sind das Fundament. Du bist der Baumeister.",
        "Jedes saubere Feld ist ein kleines Meisterwerk.",
        "Die beste Investition: Zeit fuer Datenqualitaet.",
        "Unsichtbar aber unverzichtbar.",
        "Ohne saubere Daten kein sauberer Prozess.",
        "Du bist die Qualitaetssicherung. Jeden Tag.",
        "Hinter jedem gutem Report steckt gute Datenpflege.",
        "MDM-Arbeit ist Praevention. Die beste Art.",
        "Dein Standard ist der Unternehmensstandard.",
        "Kleine Felder, grosse Wirkung.",
        "Datenpflege ist Respekt gegenueber dem Prozess.",
        "Du pflegst Daten. Daten pflegen Prozesse. Prozesse pflegen Unternehmen.",
        "Qualitaet ist eine Entscheidung. Du triffst sie taeglich.",
        "Fehlerfreie Daten sind stille Helden.",
        "Wer Daten pflegt, pflegt Vertrauen.",
        "Deine Arbeit zaehlt. Auch wenn niemand es sagt.",
      ],
      philosophisch: [
        "Wenn ein Feld leer ist und niemand es sieht, ist es trotzdem leer.",
        "Der Unterschied zwischen Daten und Information ist Pflege.",
        "Was ist ein Material ohne Materialstamm?",
        "Jeder Fehler ist eine Frage, die noch nicht gestellt wurde.",
        "SAP ist das Medium. Qualitaet ist die Botschaft.",
        "Komplexitaet ist Einfachheit die Zeit hatte.",
        "Ein Pflichtfeld ist ein Wunsch, der zum Standard wurde.",
        "Stammdaten sind die stille Sprache der Prozesse.",
        "In jedem Datensatz steckt eine Geschichte.",
        "Perfektion ist unerreichbar. 99.8% ist das Ziel.",
        "Ein Duplikat ist ein Material mit Identitaetskrise.",
        "Die Datenbank vergisst nie.",
        "Jedes System ist nur so gut wie seine Stammdaten.",
        "Was heute falsch ist, war gestern auch schon falsch.",
        "Daten sind Fakten. Pflege macht sie Wahrheit.",
        "Zwischen Feld und Wahrheit liegt Aufmerksamkeit.",
        "Stammdaten sind wie Worte: unscharf wird spaeter teuer.",
        "Ein leeres Pflichtfeld ist eine unbeantwortete Frage.",
        "Jeder Feldwert ist eine Entscheidung.",
        "Datenqualitaet ist Vertrauensqualitaet.",
        "Was man nicht misst, kann man nicht verbessern.",
        "Der Fehler von heute ist der Regressionstest von morgen.",
        "Ordnung in den Daten schafft Ordnung im Prozess.",
        "Saubere Daten sind der Anfang von allem.",
        "Komplexe Systeme brauchen einfache Wahrheiten.",
        "Was im Stammdatum steht, lebt im Prozess.",
        "Der beste Zeitpunkt fuer saubere Daten: jetzt.",
        "Information ohne Kontext ist nur Laerm.",
        "Ein Datensatz ist so gut wie sein schlechtestes Feld.",
        "Qualitaet ist keine Abteilung. Es ist eine Haltung.",
      ],
      easter_egg: [
        "Dieses Tool wurde in der Mittagspause gebaut. Mehreren.",
        "Hoch-hoch-runter-runter-links-rechts: du weisst es.",
        "Der Feierabend-Timer luegt nicht.",
        "Hast du heute schon deinen Highscore gebrochen?",
        "SAP Wizard: offiziell inoffiziell.",
        "Keine KI wurde bei der Datenpflege verletzt.",
        "Du verwendest ein Tool das niemand kennt. Das ist Macht.",
        "Unsichtbar. Effizient. Neongruen.",
        "Matrix laeuft im Hintergrund. Subtil.",
        "Der Neon-Cursor weiss wo du bist.",
        "Breakout wartet. Du weisst wie.",
        "200 Saetze waren nicht genug. Jetzt sind es 500.",
        "Dieses Tool existiert offiziell nicht.",
        "Partikel erscheinen nur fuer dich.",
        "Der gruene Regen ist harmlos.",
        "Irgendwo in diesem Overlay steckt viel Arbeit.",
        "Die Extension weiss wann Feierabend ist.",
        "Wenn SAP langsam ist: du weisst was zu tun ist.",
        "Scanne Material. Spiele Breakout. Repeat.",
        "Dieser Spruch wurde aus 500 ausgewaehlt. Fuer dich.",
      ],
      jahreszeit: [
        "Draussen regnet es. Drinnen laeuft SAP. Koennte schlimmer sein.",
        "Sonniger Tag. SAP interessiert das nicht.",
        "Kalt draussen, warm im System.",
        "Herbst bedeutet: Jahresabschluss naht.",
        "Winter: wenn Heizung und SAP gleichzeitig langsam werden.",
        "Fruehling: neue Daten, neue Chancen.",
        "Sommer: wenn alle im Urlaub sind ausser den Daten.",
        "Regenwetter ist Scan-Wetter.",
        "Schlechtes Wetter draussen = perfektes Scan-Wetter.",
        "Im Winter laeuft SAP gefuehlt langsamer.",
        "Fruehling: wenn auch die Daten aufbluehen.",
        "Sommerhitze? SAP-Server schwitzt auch.",
        "Herbst-Stimmung: Blaetter fallen, Fehler auch.",
        "Wintermorgen und SAP-Login: beide kalt.",
        "Jahreszeiten wechseln. Pflichtfelder nicht.",
      ],
    };

    function _pick() {
      var pool = [];
      // Uhrzeit-Gruppe
      if (_h >= 5  && _h < 7)  pool = pool.concat(["Sehr früh. Entweder Überstunden oder du schläfst schlecht. Beides ok.", "Vor 7 Uhr im SAP. Wandalf ist beeindruckt. Und leicht besorgt."]);
      if (_h >= 7  && _h < 9)  pool = pool.concat(_groups.morgen);
      if (_h >= 9  && _h < 12) pool = pool.concat(_groups.vormittag);
      if (_h >= 12 && _h < 13) pool = pool.concat(_groups.mittag);
      if (_h >= 13 && _h < 16) pool = pool.concat(_groups.nachmittag);
      if (_h >= 16 && _h < 17) pool = pool.concat(_groups.feierabend_nah);
      if (_h >= 17 && _h < 19) pool = pool.concat(["Nach 17 Uhr. SAP läuft noch. Du auch. Das nennt man Dedication.", "Feierabend wäre jetzt möglich. Theoretisch.", "17 Uhr. Ich bin noch hier. Du auch. Wir sollten reden.", "Die anderen sind weg. Wir sind noch da. Wir sind die Letzten.", "Überstunden sind freiwillig. Das sagen sie zumindest."]);
      if (_h >= 19 && _h < 22) pool = pool.concat(["Abends im SAP. Das ist... ungewöhnlich. Respektabel. Besorgniserregend.", "19 Uhr und du pflegst Stammdaten. Ich urteile nicht. Ich urteile schon.", "Abend-Session. Die Materialien sind genauso kaputt wie tagsüber.", "Abends läuft SAP schneller. Das ist die einzige gute Nachricht."]);
      if (_h >= 22 || _h < 5)  pool = pool.concat(["Nachts im SAP. Wandalf ist sprachlos. Fast.", "Mitternacht und MM03. Das ist kein normaler Arbeitstag.", "Es ist Nacht. SAP schläft nicht. Du scheinbar auch nicht.", "Nacht-Shift oder einfach vergessen aufzuhören? Frage ich nur."]);
      // Wochentag
      if (_day === 1) pool = pool.concat(_groups.montag);
      if (_day === 2) pool = pool.concat(_groups.dienstag);
      if (_day === 3) pool = pool.concat(_groups.mittwoch);
      if (_day === 4) pool = pool.concat(_groups.donnerstag);
      if (_day === 5) pool = pool.concat(_groups.freitag);
      if (_day === 6) pool = pool.concat(["Samstag im SAP. Wandalf hat keine Worte. Nur Mitleid.", "Wochenende. SAP-Wochenende. Das ist eine besondere Spezies."]);
      if (_day === 0) pool = pool.concat(["Sonntag. Im SAP. Ich bin ehrlich erschüttert.", "Sonntags-Scan. Weil Montag zu spät wäre. Oder so."]);
      // Immer ein bisschen SAP-Humor und Motivation
      pool = pool.concat(_groups.sap_humor.slice(0, 10));
      pool = pool.concat(_groups.mdm_motivation.slice(0, 8));
      // Fallback
      if (pool.length === 0) pool = _groups.sap_humor;
      // Echter Random innerhalb der Gruppe
      return pool[Math.floor(Math.random() * pool.length)];
    }

    function _showMoodPopup() {
      if (document.getElementById("sapMoodPopup")) return;

      // Position direkt unter dem Overlay
      function _getPos() {
        var ov = document.getElementById("guideOverlay");
        if (ov) {
          var r = ov.getBoundingClientRect();
          return { top: r.bottom + 8, left: r.left + r.width / 2 };
        }
        return { top: null, left: null };
      }

      var popup = document.createElement("div");
      popup.id = "sapMoodPopup";
      popup.style.cssText = [
        "position:fixed",
        "z-index:2147483646",
        "padding:10px 18px",
        "border-radius:12px",
        "background:rgba(8,20,40,0.75)",
        "backdrop-filter:blur(18px) saturate(1.4)",
        "-webkit-backdrop-filter:blur(18px) saturate(1.4)",
        "border:1px solid rgba(0,255,200,0.15)",
        "box-shadow:0 8px 32px rgba(0,0,0,0.5),0 0 0 1px rgba(0,255,200,0.07)",
        "font-family:'Inter',system-ui,sans-serif",
        "font-size:10px",
        "font-style:italic",
        "color:rgba(180,220,255,0.7)",
        "letter-spacing:0.3px",
        "text-align:center",
        "max-width:260px",
        "opacity:0",
        "transition:opacity 0.7s ease",
        "pointer-events:none",
        "user-select:none",
        "transform:translateX(-50%)"
      ].join(";");
      popup.textContent = _pick();
      document.body.appendChild(popup);

      // Position setzen
      var pos = _getPos();
      if (pos.top) {
        popup.style.top  = pos.top + "px";
        popup.style.left = pos.left + "px";
      } else {
        popup.style.bottom = "32px";
        popup.style.left   = "50%";
      }

      // Fade in
      requestAnimationFrame(function() {
        requestAnimationFrame(function() { popup.style.opacity = "1"; });
      });

      // Fade out nach 2.8s
      setTimeout(function() {
        popup.style.opacity = "0";
        setTimeout(function() { popup.remove(); }, 800);
      }, 2800);
    }

    setTimeout(_showMoodPopup, 900);
  }

  // ── Feierabend-Timer ────────────────────────────────────
  function _initTimer(makeDraggable) {
    var overlay = document.getElementById("guideOverlay");
    if (!overlay) { setTimeout(function(){ _initTimer(makeDraggable); }, 500); return; }

    // Neues Design: Timer sitzt kompakt rechts im staticHeader
    var staticHeader = overlay.querySelector(".sapWizardStaticHeader");
    if (!staticHeader) { setTimeout(function(){ _initTimer(makeDraggable); }, 500); return; }
    if (document.getElementById("sapFbTimerBlock")) return;

    var FB_STORAGE = "sapFbEndTime";
    var START_MIN  = 7 * 60 + 30;

    function _toMin(h, m) { return h * 60 + (m || 0); }

    // Party-Animationen
    if (!document.getElementById("sapFbStyles")) {
      var s = document.createElement("style");
      s.id = "sapFbStyles";
      s.textContent = [
        "@keyframes fbPartyGlow { 0%,100%{text-shadow:0 0 8px rgba(0,255,120,0.9)} 50%{text-shadow:0 0 20px rgba(0,255,200,1)} }",
        "@keyframes fbLabelDone { 0%,100%{color:#00ff78;letter-spacing:0.4px} 50%{color:#fff;letter-spacing:2px} }"
      ].join("\n");
      document.head.appendChild(s);
    }

    // ── Kompakter Timer rechts im Header ─────────────────
    var timerBlock = document.createElement("div");
    timerBlock.style.cssText = "display:flex;flex-direction:column;align-items:flex-end;cursor:pointer;user-select:none;";
    timerBlock.title = "Klicken zum Ändern";

    var fbTime = document.createElement("div");
    fbTime.id = "sapFbTimerBlock";
    fbTime.style.cssText = "font-family:'JetBrains Mono',monospace;font-size:20px;font-weight:700;color:#3B8BF5;letter-spacing:0.04em;line-height:1;transition:color 0.5s;";
    fbTime.textContent = "--:--";

    var fbLabel = document.createElement("div");
    fbLabel.id = "sapFbLabel";
    fbLabel.style.cssText = "font-family:'JetBrains Mono',monospace;font-size:9px;color:#5a8fd4;text-align:right;margin-top:2px;transition:color 0.5s;";
    fbLabel.textContent = "bis 17:00";

    var fbInput = document.createElement("input");
    fbInput.type = "time";
    fbInput.style.cssText = "display:none;font-size:9px;background:#0d1b2a;border:1px solid rgba(59,139,245,0.4);border-radius:4px;color:#7ec5ff;padding:1px 4px;width:64px;font-family:'JetBrains Mono',monospace;outline:none;text-align:right;";

    timerBlock.addEventListener("click", function() {
      if (fbInput.style.display === "none") {
        fbInput.style.display = "block";
        fbTime.style.display = "none";
        fbInput.focus();
      }
    });
    fbInput.addEventListener("keydown", function(e) { if (e.key === "Enter") fbInput.blur(); });
    fbInput.addEventListener("blur", function() {
      var v = fbInput.value;
      if (!v || !/^\d{2}:\d{2}$/.test(v)) v = "17:00";
      fbInput.style.display = "none";
      fbTime.style.display = "";
      fbLabel.textContent = "bis " + v;
      try { chrome.storage.local.set({ [FB_STORAGE]: v }); } catch(e2) {}
    });

    timerBlock.appendChild(fbTime);
    timerBlock.appendChild(fbLabel);
    timerBlock.appendChild(fbInput);
    staticHeader.appendChild(timerBlock);

    // ── Feierabend Progress Bar → nutzt bestehende wizardProgressBar ────

    // ── Timer-Logik ───────────────────────────────────────
    function _tick(endStr) {
      var parts = (endStr || "17:00").split(":").map(Number);
      var endMin = _toMin(parts[0] || 17, parts[1] || 0);
      var now = new Date();
      var nowMin = _toMin(now.getHours(), now.getMinutes()) + now.getSeconds() / 60;
      var remSec = Math.max(0, (endMin - nowMin) * 60);
      var rh = Math.floor(remSec / 3600);
      var rm = Math.floor((remSec % 3600) / 60);
      var rs = Math.floor(remSec % 60);

      // Progress Bar aktualisieren (Tagesfortschritt START_MIN → endMin)
      var totalSec = Math.max(1, (endMin - START_MIN) * 60);
      var elapsedSec = Math.max(0, (nowMin - START_MIN) * 60);
      var pct = Math.min(100, Math.round((elapsedSec / totalSec) * 100));
      var fill = document.getElementById("wizardProgressBar");
      if (fill) {
        fill.style.width = pct + "%";
        if (pct >= 100)          fill.style.background = "#00ff78";
        else if (pct >= 75)      fill.style.background = "linear-gradient(90deg,#fbbf24,#f59e0b)";
        else                     fill.style.background = "linear-gradient(90deg,#3B8BF5,#5aaeff,#3B8BF5)";
        fill.style.backgroundSize = "200% 100%";
      }

      if (remSec > 0) {
        fbTime.style.animation = "";
        if (rh > 0) {
          fbTime.textContent = rh + "h " + String(rm).padStart(2,"0") + "m";
        } else if (rm > 0) {
          fbTime.textContent = String(rm).padStart(2,"0") + ":" + String(rs).padStart(2,"0");
        } else {
          fbTime.textContent = "00:" + String(rs).padStart(2,"0");
        }
        if (remSec <= 15 * 60)      { fbTime.style.color = "#00ff78"; fbLabel.style.color = "#00ff78"; }
        else if (remSec <= 60 * 60) { fbTime.style.color = "#fbbf24"; fbLabel.style.color = "#fbbf24"; }
        else                         { fbTime.style.color = "#3B8BF5"; fbLabel.style.color = "#5a8fd4"; }
      } else {
        fbTime.textContent = "FEIERABEND";
        fbTime.style.animation = "fbLabelDone 1s ease-in-out infinite";
        fbLabel.style.color = "#00ff78";
      }
    }

    function _start(endStr) {
      fbLabel.textContent = "bis " + endStr;
      fbInput.value = endStr;
      _tick(endStr);
      setInterval(function() { _tick(fbInput.value || "17:00"); }, 1000);
    }

    try {
      chrome.storage.local.get(FB_STORAGE, function(res) {
        _start((res && res[FB_STORAGE]) ? res[FB_STORAGE] : "17:00");
      });
    } catch(e) { _start("17:00"); }
  }

  // ── Breakout (Konami: ↑↑↓↓←→←→) ───────────────────────
  function _initBreakout(makeDraggable) {
    var KONAMI = ["ArrowUp","ArrowUp","ArrowDown","ArrowDown","ArrowLeft","ArrowRight","ArrowLeft","ArrowRight"];
    var kIdx = 0;
    document.addEventListener("keydown", function(e) {
      if (e.key === KONAMI[kIdx]) { kIdx++; if (kIdx === KONAMI.length) { kIdx = 0; _openBreakout(); } }
      else { kIdx = e.key === KONAMI[0] ? 1 : 0; }
    }, false);

    function _openBreakout() {
      if (document.getElementById("sapBreakoutPanel")) { document.getElementById("sapBreakoutPanel").remove(); return; }
      var panel = document.createElement("div");
      panel.id = "sapBreakoutPanel";
      panel.style.cssText = "position:fixed;bottom:24px;right:24px;z-index:2147483646;width:322px;border-radius:12px;background:linear-gradient(160deg,#0f172a 0%,#0d1f35 60%,#091525 100%);border:1.5px solid rgba(0,255,200,0.45);box-shadow:0 0 0 1px rgba(0,255,200,0.12),0 0 20px rgba(0,255,200,0.25),0 30px 80px rgba(0,0,0,0.7);overflow:hidden;font-family:'Inter',sans-serif;animation:sapWizardSlideIn 0.3s ease-out";
      var hdr = document.createElement("div");
      hdr.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border-bottom:1px solid rgba(0,255,200,0.1);cursor:grab;background:rgba(0,255,200,0.03)";
      var title = document.createElement("span");
      title.style.cssText = "font-size:11px;font-weight:700;color:#00ffc8;letter-spacing:0.5px";
      title.textContent = "\ud83d\udd79 BREAKOUT";
      var closeBtn = document.createElement("button");
      closeBtn.textContent = "\u2715";
      closeBtn.style.cssText = "background:none;border:none;color:#475569;cursor:pointer;font-size:14px;line-height:1;padding:0;transition:color 0.2s";
      closeBtn.onmouseenter = function(){ closeBtn.style.color="#e2e8f0"; };
      closeBtn.onmouseleave = function(){ closeBtn.style.color="#475569"; };
      closeBtn.onclick = function() { _stopGame(); panel.remove(); };
      hdr.appendChild(title); hdr.appendChild(closeBtn);
      makeDraggable(panel, hdr);

      var scoreRow = document.createElement("div");
      scoreRow.style.cssText = "display:flex;justify-content:space-between;padding:4px 12px 2px;font-size:10px;color:#475569;font-family:monospace;background:#020c18";
      scoreRow.innerHTML = "SC <span id='sapBOScore' style='color:#4fc3f7;font-weight:700'>0</span>"
        + "&nbsp;&nbsp;LV <span id='sapBOLevel' style='color:#00ffc8;font-weight:700'>1</span>"
        + "&nbsp;&nbsp;\u2665 <span id='sapBOLives' style='color:#f87171;font-weight:700'>3</span>"
        + "&nbsp;&nbsp;HS <span id='sapBOHS' style='color:#fbbf24;font-weight:700'>0</span>"
        + "&nbsp;&nbsp;<span id='sapBOPwLabel' style='color:#c084fc;font-weight:700;min-width:60px;display:inline-block'></span>";

      var canvas = document.createElement("canvas");
      canvas.id = "sapBOCanvas";
      canvas.width = 320; canvas.height = 220;
      canvas.style.cssText = "display:block;background:#020c18;border-top:1px solid rgba(0,255,200,0.1);border-bottom:1px solid rgba(0,255,200,0.1)";

      var startBtn = document.createElement("div");
      startBtn.style.cssText = "margin:7px 12px 5px;padding:6px;font-size:11px;font-weight:700;border-radius:7px;cursor:pointer;text-align:center;border:1px solid rgba(0,255,200,0.4);background:linear-gradient(135deg,#0f3460,#0d4a6e);color:#00ffc8;box-shadow:0 0 12px rgba(0,255,200,0.2);transition:box-shadow 0.2s";
      startBtn.textContent = "\u25b6 STARTEN  \u00b7  Leertaste";
      startBtn.onmouseenter = function(){ startBtn.style.boxShadow="0 0 22px rgba(0,255,200,0.45)"; };
      startBtn.onmouseleave = function(){ startBtn.style.boxShadow="0 0 12px rgba(0,255,200,0.2)"; };

      var hint = document.createElement("div");
      hint.style.cssText = "font-size:9px;color:#1e3a5f;text-align:center;padding:0 12px 8px;letter-spacing:0.4px";
      hint.textContent = "Escape zum Schliessen";

      panel.appendChild(hdr); panel.appendChild(scoreRow); panel.appendChild(canvas); panel.appendChild(startBtn); panel.appendChild(hint);
      document.body.appendChild(panel);

      var ctx = canvas.getContext("2d");
      var W = 320, H = 220, COLS = 8, BW = 34, BH = 10, BPAD = 3;
      var BRICK_COLORS = [["#ff4466","#cc2244"],["#ff8800","#cc5500"],["#ffcc00","#aa8800"],["#00cc88","#008855"],["#a855f7","#7c3aed"],["#06b6d4","#0284c7"]];
      var BASE_SPEED = 2.6;
      var BO_STORAGE = "sapBreakoutHS";

      // ---- State ----
      var bricks, balls, paddle, score, lives, running, raf, level, highscore, levelStartTime;
      var streak = 0, bricksHit = 0;
      // Powerup drop: { x, y, type, spawnTime } - falling pickup
      var pwDrop = null;
      // Active powerup: { type, expiresAt }
      var pwActive = null;
      // Explosion particles: [{x,y,vx,vy,life,color}]
      var particles = [];
      highscore = 0;
      try { chrome.storage.local.get(BO_STORAGE, function(r){ if(r&&r[BO_STORAGE]){ highscore=r[BO_STORAGE]; _updateHUD(); } }); } catch(e) {}

      // ---- Powerup definitions ----
      var PW_TYPES = [
        { id:"double",   icon:"\u26aa\u26aa",  label:"DOUBLE BALL",   color:"#60a5fa" },
        { id:"triple",   icon:"\u26aa\u26aa\u26aa", label:"TRIPLE BALL",   color:"#a78bfa" },
        { id:"power",    icon:"\u26a1",         label:"POWERBALL",     color:"#facc15" },
        { id:"explode",  icon:"\ud83d\udca5",   label:"EXPLODING",     color:"#f97316" },
        { id:"wide",     icon:"\u25ac\u25ac",   label:"WIDE PADDLE",   color:"#34d399" },
        { id:"slow",     icon:"\ud83d\udc22",   label:"SLOW BALL",     color:"#94a3b8" }
      ];
      var PW_DROP_SEC  = 10;   // seconds to catch the drop
      var PW_ACTIVE_SEC = 15;  // seconds powerup stays active
      var PW_SPAWN_STREAK = 5; // streak hits to guarantee spawn
      var PW_RANDOM_CHANCE = 0.06; // 6% per brick hit (random spawn)

      function _paddleWidth() {
        var base = Math.max(32, 60 - (level-1)*4);
        if (pwActive && pwActive.type==="wide") base = Math.min(W*0.6, base*2);
        return base;
      }
      function _ballSpeed() { return BASE_SPEED + (level-1)*0.35; }

      function _makeBall(x, y, vx, vy) {
        return { x:x||160, y:y||170, vx:vx||_ballSpeed()*(Math.random()>0.5?1:-1), vy:vy||-_ballSpeed(), r:5,
                 power: !!(pwActive && pwActive.type==="power"),
                 exploding: !!(pwActive && pwActive.type==="explode") };
      }

      function _initGame() { level=1; score=0; lives=3; streak=0; bricksHit=0; pwDrop=null; pwActive=null; particles=[]; _initLevel(true); }
      function _initLevel(full) {
        bricks = [];
        var rows = Math.min(6, 4+Math.floor((level-1)/2));
        for (var r=0; r<rows; r++) for (var c=0; c<COLS; c++)
          bricks.push({x:6+c*(BW+BPAD), y:14+r*(BH+BPAD), alive:true, color:BRICK_COLORS[r%BRICK_COLORS.length]});
        balls = [_makeBall()];
        var pw = _paddleWidth();
        paddle = {x:(W-pw)/2, w:pw, h:8, y:H-16};
        running = false; levelStartTime = Date.now();
        pwDrop = null; particles = [];
        if (full) { score=0; lives=3; streak=0; bricksHit=0; pwActive=null; }
        _updateHUD(); _draw();
      }
      function _updateHUD() {
        var s=document.getElementById("sapBOScore"), l=document.getElementById("sapBOLevel"),
            lv=document.getElementById("sapBOLives"), h=document.getElementById("sapBOHS"),
            pw=document.getElementById("sapBOPwLabel");
        if(s) s.textContent=score; if(l) l.textContent=level;
        if(lv) lv.textContent=lives; if(h) h.textContent=highscore;
        if(pw){
          if(pwActive){
            var rem=Math.ceil((pwActive.expiresAt-Date.now())/1000);
            var def=PW_TYPES.filter(function(p){return p.id===pwActive.type;})[0];
            pw.textContent=(def?def.icon:"")+" "+rem+"s";
            pw.style.color=(def?def.color:"#c084fc");
          } else { pw.textContent=""; }
        }
      }

      // ---- Spawn powerup drop ----
      function _trySpawnPowerup(brickX, brickY) {
        if (pwDrop) return; // already one on screen
        var def = PW_TYPES[Math.floor(Math.random()*PW_TYPES.length)];
        pwDrop = { x: brickX+BW/2, y: brickY, vy: 1.2, type: def.id, def: def, spawnTime: Date.now() };
      }

      // ---- Activate powerup ----
      function _activatePowerup(type) {
        pwActive = { type: type, expiresAt: Date.now() + PW_ACTIVE_SEC*1000 };
        // Immediate effects
        if (type==="double") {
          var b = balls[0];
          balls.push(_makeBall(b.x, b.y, -b.vx*0.9, b.vy));
        } else if (type==="triple") {
          var b2 = balls[0];
          balls.push(_makeBall(b2.x, b2.y, -b2.vx*0.85, b2.vy));
          balls.push(_makeBall(b2.x, b2.y, b2.vx*0.85, b2.vy*1.1));
        } else if (type==="slow") {
          balls.forEach(function(b){ b.vx*=0.6; b.vy*=0.6; });
        }
        // Apply power/explode flags to all existing balls
        balls.forEach(function(b){
          b.power   = (type==="power");
          b.exploding = (type==="explode");
        });
        // Resize paddle immediately for wide
        if (type==="wide") { paddle.w = _paddleWidth(); }
        _updateHUD();
      }

      // ---- Particles ----
      function _spawnExplosion(cx, cy, color) {
        for (var i=0; i<18; i++) {
          var ang = Math.random()*Math.PI*2, spd = 1+Math.random()*3;
          particles.push({ x:cx, y:cy, vx:Math.cos(ang)*spd, vy:Math.sin(ang)*spd, life:1, color:color||"#f97316" });
        }
      }

      // ---- Draw ----
      function _draw() {
        ctx.clearRect(0,0,W,H); ctx.fillStyle="#020c18"; ctx.fillRect(0,0,W,H);

        // Bricks
        bricks.forEach(function(b) {
          if(!b.alive) return;
          ctx.fillStyle=b.color[0]; ctx.beginPath();
          if(ctx.roundRect){ctx.roundRect(b.x,b.y,BW,BH,2);}else{ctx.rect(b.x,b.y,BW,BH);}
          ctx.fill(); ctx.fillStyle=b.color[1]; ctx.fillRect(b.x+2,b.y+BH-3,BW-4,2);
        });

        // Particles
        particles.forEach(function(p){
          ctx.globalAlpha = p.life;
          ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, Math.PI*2); ctx.fill();
        });
        ctx.globalAlpha = 1;

        // Powerup drop (falling capsule)
        if (pwDrop) {
          var age = (Date.now()-pwDrop.spawnTime)/1000;
          var pct = age/PW_DROP_SEC;
          // pulse / warning when < 3s left
          var alpha = pct>0.7 ? 0.5+0.5*Math.sin(Date.now()/80) : 1;
          ctx.globalAlpha = alpha;
          // glow
          ctx.shadowColor = pwDrop.def.color; ctx.shadowBlur = 14;
          ctx.fillStyle = pwDrop.def.color;
          ctx.beginPath();
          if(ctx.roundRect){ctx.roundRect(pwDrop.x-14,pwDrop.y-8,28,16,8);}else{ctx.rect(pwDrop.x-14,pwDrop.y-8,28,16);}
          ctx.fill(); ctx.shadowBlur=0;
          // icon text
          ctx.globalAlpha=1; ctx.fillStyle="#fff"; ctx.font="bold 11px monospace"; ctx.textAlign="center";
          ctx.fillText(pwDrop.def.icon, pwDrop.x, pwDrop.y+4);
          // tiny timer bar below
          ctx.fillStyle="rgba(0,0,0,0.4)"; ctx.fillRect(pwDrop.x-14, pwDrop.y+9, 28, 3);
          ctx.fillStyle=pwDrop.def.color; ctx.fillRect(pwDrop.x-14, pwDrop.y+9, 28*(1-pct), 3);
          ctx.globalAlpha=1;
        }

        // Paddle (tint based on active powerup)
        var padColor1="#0099cc", padColor2="#00ffc8";
        if (pwActive) {
          var pd=PW_TYPES.filter(function(p){return p.id===pwActive.type;})[0];
          if(pd){ padColor1=pd.color; padColor2=pd.color; }
        }
        paddle.w = _paddleWidth(); paddle.x = Math.min(W-paddle.w, Math.max(0, paddle.x));
        var pg=ctx.createLinearGradient(paddle.x,0,paddle.x+paddle.w,0);
        pg.addColorStop(0,padColor1); pg.addColorStop(1,padColor2);
        ctx.fillStyle=pg; ctx.shadowColor=padColor2; ctx.shadowBlur=10; ctx.beginPath();
        if(ctx.roundRect){ctx.roundRect(paddle.x,paddle.y,paddle.w,paddle.h,4);}else{ctx.rect(paddle.x,paddle.y,paddle.w,paddle.h);}
        ctx.fill(); ctx.shadowBlur=0;

        // Balls
        balls.forEach(function(b){
          ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,Math.PI*2);
          var ballColor = b.power?"#facc15": b.exploding?"#f97316":"#ffffff";
          var glowColor = b.power?"#facc15": b.exploding?"#ff4400":"#00cfff";
          ctx.fillStyle=ballColor; ctx.shadowColor=glowColor; ctx.shadowBlur=b.power?18:12; ctx.fill(); ctx.shadowBlur=0;
        });

        // Active powerup label on canvas (top right)
        if (pwActive) {
          var rem2=Math.ceil((pwActive.expiresAt-Date.now())/1000);
          var def2=PW_TYPES.filter(function(p){return p.id===pwActive.type;})[0];
          if(def2 && rem2>0){
            ctx.fillStyle="rgba(0,0,0,0.55)"; ctx.fillRect(W-90,2,88,14);
            ctx.fillStyle=def2.color; ctx.font="bold 9px monospace"; ctx.textAlign="right";
            ctx.fillText(def2.icon+" "+def2.label+" "+rem2+"s", W-4, 12);
          }
        }

        if(!running){
          ctx.fillStyle="rgba(0,0,0,0.55)"; ctx.fillRect(0,0,W,H);
          ctx.fillStyle="#00ffc8"; ctx.font="700 13px monospace"; ctx.textAlign="center";
          ctx.fillText(lives<3?"WEITER?":"BREAKOUT",W/2,H/2-8);
          ctx.fillStyle="#4fc3f7"; ctx.font="10px monospace";
          ctx.fillText("Leertaste zum Starten",W/2,H/2+10);
        }
      }

            // ---- Brick collision for one ball ----
      function _ballBrickCollision(b) {
        var bounced = false;
        bricks.forEach(function(br){
          if(!br.alive) return;
          if(b.x+b.r>br.x && b.x-b.r<br.x+BW && b.y+b.r>br.y && b.y-b.r<br.y+BH){
            if (b.exploding) {
              _spawnExplosion(br.x+BW/2, br.y+BH/2, "#f97316");
              bricks.forEach(function(nb){
                if(!nb.alive) return;
                if(Math.abs(nb.x-br.x)<=BW+BPAD && Math.abs(nb.y-br.y)<=BH+BPAD){ nb.alive=false; score+=8*level; bricksHit++; streak++; }
              });
              br.alive=false; score+=10*level; bricksHit++; streak++;
            } else if (b.power) {
              br.alive=false; score+=10*level; bricksHit++; streak++;
              _spawnExplosion(br.x+BW/2, br.y+BH/2, "#facc15");
            } else {
              br.alive=false; score+=10*level; bricksHit++; streak++;
              if (!bounced) { b.vy*=-1; bounced=true; }
            }
            _updateHUD();
            var shouldSpawn = (streak>0 && streak%PW_SPAWN_STREAK===0) || (Math.random()<PW_RANDOM_CHANCE);
            if(shouldSpawn) _trySpawnPowerup(br.x, br.y);
          }
        });
        return bounced;
      }

      function _update() {
        // Expire powerup
        if (pwActive && Date.now()>pwActive.expiresAt) {
          // Revert slow
          if(pwActive.type==="slow"){
            var sp=_ballSpeed();
            balls.forEach(function(b){
              var mag=Math.sqrt(b.vx*b.vx+b.vy*b.vy);
              if(mag>0){ b.vx=b.vx/mag*sp; b.vy=b.vy/mag*sp; }
            });
          }
          // Remove power/explode flags
          balls.forEach(function(b){ b.power=false; b.exploding=false; });
          pwActive=null;
          _updateHUD();
        }

        // Move falling powerup
        if (pwDrop) {
          pwDrop.y += pwDrop.vy;
          var age2=(Date.now()-pwDrop.spawnTime)/1000;
          // Expired without catching
          if(age2>=PW_DROP_SEC || pwDrop.y>H+20) { pwDrop=null; }
          // Paddle catch
          else if(pwDrop.y+8>=paddle.y && pwDrop.y-8<=paddle.y+paddle.h &&
                  pwDrop.x>=paddle.x && pwDrop.x<=paddle.x+paddle.w){
            var caught=pwDrop.type; pwDrop=null;
            _activatePowerup(caught);
          }
        }

        // Update particles
        particles = particles.filter(function(p){ return p.life>0.02; });
        particles.forEach(function(p){ p.x+=p.vx; p.y+=p.vy; p.vy+=0.08; p.life*=0.9; });

        // Update balls
        var aliveBalls=[];
        balls.forEach(function(b){
          b.x+=b.vx; b.y+=b.vy;
          if(b.x-b.r<0){b.x=b.r; b.vx=Math.abs(b.vx);}
          if(b.x+b.r>W){b.x=W-b.r; b.vx=-Math.abs(b.vx);}
          if(b.y-b.r<0){b.y=b.r; b.vy=Math.abs(b.vy);}
          // Paddle bounce
          if(b.y+b.r>=paddle.y && b.y+b.r<=paddle.y+paddle.h+6 && b.x>=paddle.x && b.x<=paddle.x+paddle.w){
            var rel=(b.x-(paddle.x+paddle.w/2))/(paddle.w/2);
            b.vx=rel*4.5; b.vy=-Math.abs(b.vy); b.y=paddle.y-b.r;
            streak=0; // reset streak on paddle hit
          }
          // Brick collision
          _ballBrickCollision(b);
          // Lost?
          if(b.y>H+10){ return; } // drop this ball
          aliveBalls.push(b);
        });
        balls = aliveBalls;

        // All balls lost
        if(balls.length===0){
          lives--; _updateHUD(); streak=0; pwDrop=null;
          if(lives<=0){
            running=false; cancelAnimationFrame(raf); _saveHS();
            ctx.fillStyle="rgba(0,0,0,0.7)"; ctx.fillRect(0,0,W,H);
            ctx.fillStyle="#f87171"; ctx.font="700 14px monospace"; ctx.textAlign="center"; ctx.fillText("GAME OVER",W/2,H/2-18);
            ctx.fillStyle="#4fc3f7"; ctx.font="11px monospace"; ctx.fillText("Score: "+score+"  Level: "+level,W/2,H/2+2);
            ctx.fillStyle="#fbbf24"; ctx.font="10px monospace"; ctx.fillText("Highscore: "+highscore,W/2,H/2+18);
            ctx.fillStyle="#475569"; ctx.font="9px monospace"; ctx.fillText("Leertaste = nochmal",W/2,H/2+34);
            return;
          }
          var sp2=_ballSpeed(); balls=[_makeBall(160,170,sp2,-sp2)];
          running=false; cancelAnimationFrame(raf); _draw(); return;
        }

        // Level clear
        if(bricks.every(function(b){return !b.alive;})){
          running=false; cancelAnimationFrame(raf);
          var elapsed=Math.max(1,(Date.now()-levelStartTime)/1000);
          var bonus=Math.round(Math.max(0,500-elapsed*8)*level);
          score+=bonus; _saveHS();
          ctx.fillStyle="rgba(0,0,0,0.65)"; ctx.fillRect(0,0,W,H);
          ctx.fillStyle="#00ff78"; ctx.font="700 13px monospace"; ctx.textAlign="center"; ctx.fillText("LEVEL "+level+" CLEAR!",W/2,H/2-20);
          ctx.fillStyle="#fbbf24"; ctx.font="11px monospace"; ctx.fillText("Speed Bonus: +"+bonus,W/2,H/2-4);
          ctx.fillStyle="#4fc3f7"; ctx.font="11px monospace"; ctx.fillText("Score: "+score,W/2,H/2+12);
          if(score>=highscore&&score>0){ctx.fillStyle="#ff9900"; ctx.font="700 10px monospace"; ctx.fillText("\u2605 NEUER HIGHSCORE \u2605",W/2,H/2+28);}
          ctx.fillStyle="#475569"; ctx.font="9px monospace"; ctx.fillText("Leertaste = weiter",W/2,H/2+44);
          level++; _updateHUD(); return;
        }
        _draw(); raf=requestAnimationFrame(_update);
      }
      function _saveHS(){if(score>highscore){highscore=score; try{chrome.storage.local.set({[BO_STORAGE]:highscore});}catch(e){} _updateHUD();}}
      function _startGame(){
        if(running) return;
        if(bricks.length>0&&bricks.every(function(b){return !b.alive;})) _initLevel(false);
        running=true; levelStartTime=Date.now(); raf=requestAnimationFrame(_update);
      }
      function _stopGame(){running=false; if(raf) cancelAnimationFrame(raf);}

      canvas.addEventListener("mousemove", function(e){
        var rect=canvas.getBoundingClientRect();
        paddle.x=Math.min(W-paddle.w,Math.max(0,e.clientX-rect.left-paddle.w/2));
      });
      var _boKeys=function(e){
        if(!document.getElementById("sapBreakoutPanel")){document.removeEventListener("keydown",_boKeys,true);return;}
        if(e.key==="Escape"){var bp=document.getElementById("sapBreakoutPanel");if(bp){e.stopPropagation();_stopGame();bp.remove();return;}}
        if(e.key===" "){e.stopPropagation();_startGame();}
        if(e.key==="ArrowLeft"){e.stopPropagation();paddle.x=Math.max(0,paddle.x-20);}
        if(e.key==="ArrowRight"){e.stopPropagation();paddle.x=Math.min(W-paddle.w,paddle.x+20);}
      };
      document.addEventListener("keydown",_boKeys,true);
      startBtn.addEventListener("click",_startGame);
      _initGame();
    }
  }

})();
// ============================================================

// ============================================================
// 🧙 WANDALF – Der SAP Datenmagier (v2 – Sarkastisch & Aggressiv)
// Aktivierung: ↓↓↑↑←→←→
// ============================================================
(function() {


  // ============================================================
  // WANDALF MEGA ENGINE – Tamagotchi + Progression + Events
  // ============================================================

  var WANDALF_KEY  = "wandalfActive";
  var WANDALF_SAVE = "wandalfState2";

  var QUOTES = [

    // Begrüssung (genervt)
    "Oh. Du wieder. Na toll.",
    "Ich wurde aus dem digitalen Nichts gerufen. Das kostet.",
    "↓↓↑↑←→←→. Du weisst dass das mich nervt, oder?",
    "Herzlich willkommen. Ich meine das nicht herzlich.",
    "Ich schlafe seit dem letzten Transport. Du hast mich geweckt. Das war unnötig.",
    "Ah. Wieder ein Nutzer der denkt ein Zauberer hat nichts Besseres zu tun.",
    "Ich bin Wandalf. Nicht dein persönlicher Assistent. Aber hier bin ich trotzdem.",
    "Du hast den Code eingegeben. Ich erscheine. Wie ein Fluch.",
    "Schön dich zu sehen. Das ist eine Lüge. Ich bin höflich.",
    "Wandalf ist da. Versuche mich nicht zu enttäuschen. Wieder.",
    "Der Zauberer ist online. Bitte keine blöden Fragen.",
    "Ich existiere nur weil jemand dachte SAP braucht mehr Charakter. Falsch gedacht.",

    // Leere Felder / Fehler (aggressiv)
    "Du sollst nicht... leere Pflichtfelder haben. ICH HABE ES GESAGT.",
    "Das Feld ist leer. War es gestern. Ist es heute. Bin gespannt ob morgen anders wird. Bin es nicht.",
    "Ein Pflichtfeld leer lassen ist keine Strategie. Das ist Sabotage.",
    "Sieben Fehler. Ich zähle bis drei. Eins. Zwei. Ich gehe nicht. Aber ich bin enttäuscht.",
    "Beschaffungsart fehlt. Woher soll SAP wissen woher das Material kommt? Telepathie? Hast du das?",
    "MSTAE ohne MSTAV. Bravo. Wirklich. Ein Meisterwerk der Inkompletheit.",
    "Das Feld schreit leer in meine Seele. Kannst du das nicht hören?",
    "Fehler Nummer drei. Ich fange an persönlich beleidigt zu sein.",
    "Ein leeres Pflichtfeld ist ein Liebesbrief an den nächsten Support-Ticket-Ersteller.",
    "Ich hab das schon 1000 Mal gesehen. Ich werde es nochmals sehen. Das ist mein Fluch.",
    "Ah, wieder dieser Fehler. Alter Freund. Unerwünschter Freund.",
    "Das Feld war nicht leer als wir anfingen. Ich habe Fragen.",
    "MSTAE 40 ohne MSTAV 20. Das ist nicht ein Fehler. Das ist ein Statement.",
    "Du hast dieses Feld absichtlich leer gelassen, oder? ODER?",
    "Die Validierungsregel existiert seit 2019. Das Feld ist immer noch falsch. Beeindruckend.",
    "Ich zeige dir den Fehler. Du behebst ihn nicht. Wir machen das jetzt schon eine Weile.",
    "Weisst du was mich wirklich aufregt? Wiederholbare Fehler. Weisst du welche das sind? DIESE.",
    "Pflichtfeld ignorieren ist auch eine Persönlichkeit. Keine gute.",
    "Das hier ist dein dritter identischer Fehler heute. Ich führe Buch.",
    "Ich bin ein Zauberer. Ich kann vieles. Fehlende Pflichtfelder automatisch befüllen? Nein.",
    "Noch ein Duplikat. Super. Brauchen wir wirklich zwei von diesem Material? Nein. Haben wir jetzt. Danke.",

    // Fehlerfreier Scan (übertrieben sarkastisch / überraschtes Lob)
    "Kein Fehler. Ich überprüfe nochmal... Immer noch keiner. Ich weiss nicht was ich fühlen soll.",
    "Perfekter Scan. Notiere mir das Datum. Das passiert selten.",
    "Keine Abweichungen. Ich bin sprachlos. Das ist selten.",
    "100% OK. Kurz dachte ich mein Scanner ist kaputt. Ist er nicht. Du bist gut.",
    "Tadellos. Fast so gut wie ich es gemacht hätte. Fast.",
    "Fehlerfreiheit. Ich hatte das beinahe vergessen wie das aussieht.",
    "Kein einziger Fehler. Ich bin ehrlich gesagt etwas arbeitslos gerade.",
    "Sauber. Was machst du hier eigentlich? Du brauchst mich nicht.",
    "Perfekt. Ich gönne dir diesen Moment. Kurz.",
    "Ein weiterer fehlerfreier Scan. Die Legende wächst. Mein Ego schrumpft.",
    "Alles korrekt. Ich hatte einen Wutausbruch vorbereitet. Für die Katz.",

    // Tageszeit (genervt-witzig)
    "Es ist früh morgens und du bist schon im System. Entweder Hingabe oder du hast zuhause nichts.",
    "Morgens schon Stammdaten? Kaffee ist keine Ausrede mehr.",
    "Mittags im SAP. Die anderen essen Pasta. Du pflegst Materialstämme. Wunderbar.",
    "14 Uhr Nachmittagstief und du scannst Materialien. Ich respektiere den Schmerz.",
    "Es ist nach 17 Uhr. SAP ist noch offen. Du auch. Das nennt man Hingabe. Oder schlechte Work-Life-Balance.",
    "Nach 18 Uhr im System. Wandalf wohnt hier quasi. Unfreiwillig.",
    "Du arbeitest noch? Ernsthaft? Ich gehe jetzt. Ich bleibe. Aber ich bin empört.",
    "Feierabend existiert. Du weisst das, oder?",

    // Wochentage (bissig)
    "Montag. SAP startet. Du auch. Beide widerwillig.",
    "Montag und du bist schon am Scannen. Entweder Workaholic oder du hattest ein schlechtes Wochenende.",
    "Dienstag. Der unrühmlichste Tag der Woche. Wandalf findet ihn honest.",
    "Mittwoch. Halbzeit. Du hast die schlechtere Hälfte noch vor dir. Statistisch.",
    "Donnerstag. Quasi Freitag. Aber eben nur quasi.",
    "Freitagnachmittag Qualitätschecks. Du bist entweder sehr pflichtbewusst oder hast das Meeting vergessen.",
    "Freitag. Ich weiss was du denkst. Ich denke es auch.",

    // Batch-Modus
    "Batch läuft. Wandalf wartet. Nicht geduldig.",
    "Mehrere Materialien gleichzeitig. Mutig. Rücksichtslos. Respektabel.",
    "Batch-Scan gestartet. Ich setze mich hin. Das dauert.",
    "So viele Materialien. So viele potenzielle Fehler. Ich freu mich schon.",
    "Ich zähle die Fehler. Die Zahl wächst. Ich auch. Innerlich.",
    "Batch läuft durch. Wandalf beobachtet. Urteilt. Schweigt vorerst.",

    // GP-Anlage
    "Neuer Geschäftspartner. Schon wieder. Ihr habt viele Partner.",
    "GP anlegen. Alle Pflichtfelder ausfüllen. Das sage ich nicht zum Spass.",
    "Lieferant oder Kunde? Beide wollen korrekte Stammdaten. Überraschung.",
    "FLVN01. Der erste Schritt. Von vielen. Viel Vergnügen.",
    "Ich segne diesen Datensatz. Das hilft nichts wenn du die Felder falsch befüllst.",

    // SAP-technisch (sarkastisch)
    "SAP hat heute Laune. Schlechte wahrscheinlich. Wie immer.",
    "Sessiontimeout. SAPs Art zu sagen: du warst zu langsam.",
    "Ein Popup. Ungeplant aber vertraut. Wie ein alter Feind.",
    "SAP WebGUI. Das Fenster durch das die Magie fliesst. Langsam. Sehr langsam.",
    "Transport nach Produktiv. Kein Undo. Viel Erfolg.",
    "Dieser SAP-Pfad führt zum Feld. Meistens. Heute vielleicht auch.",
    "Die iFrame-Hierarchie ist tief. Ich habe sie kartiert. Es hat mich etwas gekostet.",
    "Customizing ist Wandalfs dunkle Vergangenheit. Ich rede nicht darüber.",
    "ABAP lebt noch. Ich auch. Keiner weiss warum.",
    "Basis-Team hat wieder gebaut. Man sieht es. Leider.",
    "Der nächste Transport. Immer der wichtigste. Immer.",

    // MDM & Datenqualität (sarkastisch-motivierend)
    "Stammdaten sind das Fundament. Du bist der Architekt. Bitte bau nicht schief.",
    "Datenqualität ist wie Hygiene. Man merkt sie erst wenn sie fehlt. Dann riecht es.",
    "MDM ist Teamwork. Wandalf arbeitet solo. Aus gutem Grund.",
    "Ohne saubere Daten läuft hier nichts. Das ist keine Meinung. Das ist Tatsache.",
    "Jeder Fehler den du NICHT findest findet dich später. Mit Zinsen.",
    "Ein leeres Feld ist eine Lüge die das System noch nicht entdeckt hat. Noch nicht.",
    "Deine Arbeit macht Analytics möglich. Analytics macht Dashboards. Niemand schaut auf Dashboards. Trotzdem danke.",
    "Governance bedeutet: auch wenn niemand schaut. Und niemand schaut. Aber ich.",
    "Die beste Fehlermeldung ist die die nie erscheint. Du verhinderst sie. Danke.",
    "Clean data, clear mind. Dirty data, Wandalf's Alptraum.",

    // Philosophisch (zynisch)
    "Was ist ein Material ohne Materialstamm? Freude für Buchhalter.",
    "Die Datenbank vergisst nie. Menschen schon. Deshalb bin ich hier. Leider.",
    "Komplexität ist Einfachheit die zu lange unbeaufsichtigt war.",
    "Perfektion ist unerreichbar. Das ist keine Ausrede. Das ist eine Herausforderung.",
    "Zwischen Eingabe und Speichern liegt Verantwortung. Und manchmal Mittagessen.",
    "Was heute falsch ist, war gestern wahrscheinlich auch schon falsch. Und vorgestern.",
    "Ein Pflichtfeld ist ein Wunsch der zum Standard wurde. Respektiere den Wunsch.",
    "Jeder Datensatz hat eine Geschichte. Manche sind Tragödien.",
    "Das System ist nur so gut wie sein schwächstes Feld. Weisst du was das schwächste Feld ist? Rate mal.",
    "Information ist Daten mit Kontext. Du gibst den Kontext. Bitte gut aufpassen.",

    // Absurd & Humor (Wandalf-Persönlichkeit)
    "Ich habe 3000 Jahre Erfahrung mit schlechten Daten. Du überrascht mich immer noch.",
    "Mein Zauberstab ist eigentlich ein Barcode-Scanner. Lange Geschichte. Schlechtes Ende.",
    "In einer anderen Dimension sind alle Pflichtfelder freiwillig. Diese Dimension ist in Flammen.",
    "Gandalf musste nur eine Brücke verteidigen. Ich habe MM03.",
    "Du sollst nicht passieren! Ohne vollständigen Datensatz. Das ist mein Beruf.",
    "Mein Umhang ist aus Daten-Extrakten. 47 Seiten. Leichter als er aussieht.",
    "Ich wurde einmal für ein Excel-Sheet eingetauscht. NIE WIEDER.",
    "Wandalf kennt 10.000 Dinge. 9.800 sind SAP-bezogen. Das sind keine guten 10.000 Dinge.",
    "Der Zauberhut birgt Geheimnisse. Und einen Backup der steps.js. Für Notfälle.",
    "Wenn ich verschwinde liegt es am nächsten Release. Oder an dir.",
    "Andere Zauberer haben Drachen. Ich habe Buchungsbelege. Es ist nicht das gleiche.",
    "Mein grösster Feind? Jahresabschluss ohne vorherige Datenbereinigung.",
    "Ich war bei SAP R/2. Das erzähle ich nicht gerne. Es war schlimm.",
    "Warum bin ich grün? Neon-Overlay Farbabgleich. Ich hatte keine Wahl.",
    "Manchmal träume ich von einer Welt ohne Mandantenwechsel. Dann wache ich auf. SAP läuft noch.",
    "Drei Ringe für die Elfenkönige. Dreissig Pflichtfelder für die MDM-Teams. Nicht fair.",
    "Ich spreche viele Sprachen. SAP-Fehlermeldungssprache leider auch.",
    "Ein Zauberer kommt nie zu spät. Er kommt wenn der Transport durch ist.",
    "Ich habe schon Testsysteme gesehen die lebendiger waren als manche Produktivsysteme. Ist traurig.",
    "Mein Zauberstab macht bei jedem Klick ein SAP-Geräusch. Nicht freiwillig.",

    // Meta / Easter Egg
    "Ich bin ein Easter Egg. Aber ein gut gepflegtes. Anders als deine Stammdaten.",
    "↓↓↑↑←→←→ — du hast dir Wandalf verdient. Ob das gut ist weiss ich nicht.",
    "Andere Tools haben keine Zauberer. Dein einziger Vorteil.",
    "Ich existiere weil jemand dachte SAP braucht mehr Persönlichkeit. Das war entweder genial oder sehr falsch.",
    "Dieses Tool wurde in der Mittagspause gebaut. Das erklärt einiges.",
    "Wandalf lebt in cache-utils.js. Zwischen Breakout und Feierabend-Timer. Gute Nachbarschaft.",
    "Ich bin optional. Das bin ich mir bewusst. Ich lasse es mich nicht zeigen.",
    "Du hast einen geheimen Code eingegeben. Wir sind jetzt Verbündete. Gegen SAP.",
    "Ich kommentiere. Das Tool arbeitet. Gute Arbeitsteilung. Ich habe den leichteren Part.",
    "Falls du mich loswerden willst: ↓↓↑↑←→←→ nochmals. Ich gehe. Mit Würde. Etwas.",
    "Gebaut von jemandem ohne Programmier-Abschluss. Die echte Magie hier.",
    "cache-utils.js — mein Zuhause. Zwischen Funktionen die ich nicht kenne. Gemütlich.",
    "Ich kenne jeden Kommentar im Code. Manche davon bin ich. Das ist eine Identitätskrise.",
    "Wenn du diesen Spruch liest hat der Shuffle-Algorithmus ordentlich gearbeitet. Anders als manche Felder.",

    // Abschied (dramatisch)
    "Ich gehe nun. Die Daten bleiben. Hoffentlich besser als ich sie vorgefunden habe.",
    "Bis zum nächsten ↓↓↑↑←→←→. Wenn du es wagst.",
    "Wandalf zieht sich zurück. Würdevoll. Oder so ähnlich.",
    "Auf Wiedersehen. Pass auf die Pflichtfelder auf. Bitte.",
    "Ich verschwinde in die Tiefen von cache-utils.js. Sagt mir Bescheid wenn sich was ändert.",
    "Du weisst wo du mich findest. Geheimer Code. Mittlere Schwierigkeit.",
    "Feierabend für Wandalf. Auch Zauberer brauchen Pause. Vor allem dieser.",
    "Bis zum nächsten Scan. Oder Fehler. Was zuerst kommt. Ich tippe auf Fehler.",
    "Möge dein nächster Transport fehlerfrei sein. Das ist kein Wunsch. Das ist eine Forderung.",
    "Wandalf out. Nicht freiwillig. Aber würdevoll. 🧙",

    // Extra aggressiv-lustig
    "Das ist der gleiche Fehler wie letzte Woche. Ich werde persönlich.",
    "Du weisst was ein Pflichtfeld ist, oder? ODER?",
    "Ich sage es einmal: Speichern. S-P-E-I-C-H-E-R-N. Danke.",
    "Ein Fehler ist menschlich. Acht Fehler ist ein System.",
    "Ich habe schon bessere Datensätze aus Excel-Importen gesehen. EXCEL.",
    "Das Feld schreit. Ich schreie innerlich. Wir beide ungehört.",
    "Noch ein Duplikat. Fantastisch. Zwei Materialien für den gleichen Gegenstand. Bravo.",
    "Ich weine nicht. Zauberer weinen nicht. Das sind Schweisstropfen vor Frustration.",
    "Du pflegst Stammdaten wie andere Leute Pflanzen pflegen. Schlecht.",
    "Das ist nicht mein Problem. Es ist jetzt mein Problem. Danke.",
    "Ich bin ein mächtiger Zauberer und trotzdem kann ich dir nicht helfen wenn du das Feld leer lässt.",
    "Erinnerung: SAP speichert was du eingibst. Nicht was du meintest.",
    "Das Feld ist falsch befüllt. Das Feld war gestern falsch befüllt. Ich führe Protokoll.",
    "Ich bin Wandalf. Ich dulde keine leeren Pflichtfelder. Das ist meine einzige Regel.",
    "Schau mich an. SCHAU MICH AN. Befülle das Feld.",

    // Humor über SAP
    "SAP fragt immer wieder das gleiche. Irgendwann weisst du die Antwort. Heute nicht.",
    "Eine neue Transaktion. Ein neues Abenteuer. Dieselben Fehler.",
    "SAP hat mehr Tabs als Chrome je hatte. Und mehr Pflichtfelder.",
    "Die Fehlermeldung ist auf Englisch. Das war keine Hilfe. Danke SAP.",
    "Wer hat dieses Customizing gemacht? Ich will mit ihm reden. Alleine.",
    "SAP R/3 war die beste Zeit. Das glaube ich selbst nicht.",
    "Ein neues Release. Neue Bugs. Alte Pflichtfelder. Kontinuität.",
    "Die Konsistenzprüfung hat gesprochen. Hör auf sie. Diesmal.",
    "Buchungskreis falsch. Werk falsch. Lagerort falsch. Aber hey, der Materialname stimmt.",
    "F4 Wertehilfe existiert. Benutze sie. BITTE.",
  ];

  // ── Default State ────────────────────────────────────────────
  var _S = {
    xp: 0, lvl: 0, prestige: 0,
    combo: 0, highCombo: 0,
    streak: 0, lastDay: "",
    moodHistory: [],        // letzte 5 events
    curse: 0,               // fehlerfluch counter
    totalScans: 0, totalClean: 0, totalGP: 0,
    seenEnemies: [],
    achievements: [],
    questProgress: {},
    diary: [],
    lastSeen: 0,
    tippDay: "",
    betPrediction: -1,      // -1 = kein bet aktiv
    skillsUnlocked: []
  };

  function _loadState() {
    try {
      var raw = localStorage.getItem(WANDALF_SAVE);
      if (raw) { var p = JSON.parse(raw); for (var k in p) _S[k] = p[k]; }
      // XP-Reset: Fortschritt wird nicht persistiert
      _S.xp = 0; _S.lvl = 0; _S.prestige = 0;
      // Hunger check: >2h ignoriert
      if (_S.lastSeen && (Date.now() - _S.lastSeen) > 7200000) {
        _S.moodHistory.push("hungry");
        if (_S.moodHistory.length > 5) _S.moodHistory.shift();
      }
      // Streak check
      var today = new Date().toDateString();
      if (_S.lastDay && _S.lastDay !== today) {
        var yesterday = new Date(Date.now() - 86400000).toDateString();
        if (_S.lastDay !== yesterday) _S.streak = 0;
        else _S.streak++;
      }
      _S.lastDay = today;
      _S.lastSeen = Date.now();
    } catch(e) {}
  }

  var _sessionStart = Date.now(); // session-Startzeit für Diary-Stunden

  function _saveState() {
    try { _S.lastSeen = Date.now(); localStorage.setItem(WANDALF_SAVE, JSON.stringify(_S)); } catch(e) {}
  }

  // ── XP + Level + Prestige ─────────────────────────────────────
  function _addXP(n) {
    n = Math.round(n * (1 + (_S.combo > 2 ? Math.min(_S.combo * 0.1, 1) : 0))); // combo bonus
    _S.xp += n;
    var newLvl = Math.floor(_S.xp / 100);
    if (newLvl > _S.lvl) {
      _S.lvl = newLvl;
      _saveState(); _updateHUD();
      setTimeout(_onLevelUp, 400);
      _checkSkillUnlock();
      if (_S.lvl >= 20 && _S.prestige === 0) setTimeout(_doPrestige, 1500);
    } else { _saveState(); _updateHUD(); }
  }

  function _xpInLevel() { return _S.xp - (_S.lvl * 100); }
  function _xpPct()     { return Math.min(100, _xpInLevel()); }

  function _doPrestige() {
    _S.prestige++;
    _S.xp = 0; _S.lvl = 0;
    _saveState();
    _showBubble("PRESTIGE " + _S.prestige + ". Ich bin jetzt Wandalf der Weisse. Der Unterschied ist subtil. Aber bedeutend.", _animConfetti);
    _updateHUD();
    _rebuildSVG();
  }

  // ── Mood ──────────────────────────────────────────────────────
  var MOOD_ICONS = {happy:"😄", neutral:"😐", grumpy:"😤", proud:"✨", hungry:"😒", cursed:"💀", fired:"🔥"};

  function _currentMood() {
    if (_S.curse >= 5) return "cursed";
    var h = _S.moodHistory;
    if (!h.length) return "neutral";
    var counts = {};
    h.forEach(function(m) { counts[m] = (counts[m]||0)+1; });
    return Object.keys(counts).reduce(function(a,b){ return counts[a]>counts[b]?a:b; });
  }

  function _pushMood(m) {
    _S.moodHistory.push(m);
    if (_S.moodHistory.length > 5) _S.moodHistory.shift();
    _saveState();
    _updateMoodIcon();
  }

  // ── Skill Tree ────────────────────────────────────────────────
  // Ast A: Sarkasmus (Level 5), Ast B: Philosophie (Level 10), Ast C: Rage (Level 15)
  function _checkSkillUnlock() {
    var unlocks = [];
    if (_S.lvl >= 5  && _S.skillsUnlocked.indexOf("sarkasmus")  === -1) { _S.skillsUnlocked.push("sarkasmus");  unlocks.push("Skill freigeschaltet: Sarkasmus-Modus"); }
    if (_S.lvl >= 10 && _S.skillsUnlocked.indexOf("philosophie") === -1) { _S.skillsUnlocked.push("philosophie"); unlocks.push("Skill freigeschaltet: Philosophie-Modus"); }
    if (_S.lvl >= 15 && _S.skillsUnlocked.indexOf("rage")        === -1) { _S.skillsUnlocked.push("rage");        unlocks.push("Skill freigeschaltet: Rage-Modus. Ich warne dich."); }
    if (unlocks.length) { _saveState(); setTimeout(function(){ _showBubble(unlocks[0], _animConfetti); }, 2000); }
  }

  var SKILL_SARKASMUS = [
    "Glückwunsch. Du hast etwas getan das erwartet war.",
    "Produktivität. Das Wort das Leute benutzen wenn sie nicht ausreichend Urlaub nehmen.",
    "Toll. Weiter so. Oder lass es. Beides führt zum gleichen Ergebnis.",
    "Du hast einen Fehler behoben. Die anderen Fehler applaudieren.",
    "Ich bin begeistert. Das ist natürlich eine Lüge.",
    "Nochmal ohne Fehler. Ich fange an dich für einen Automaten zu halten.",
    "Du gibst Geld aus für ein ERP-System und ich bin das Beste daran. Denk mal drüber nach.",
    "SAP hat dich nicht besiegt. Heute.",
  ];
  var SKILL_PHILOSOPHIE = [
    "Was ist ein Pflichtfeld wenn nicht die Essenz des Seins?",
    "Ein Fehler ist nur ein noch nicht verstandenes Feld.",
    "Die Daten spiegeln die Seele des Unternehmens. Was das über euer Unternehmen sagt, sage ich lieber nicht.",
    "Konfuzius sagte: Kenne deine Felder. Ich bin mir nicht sicher ob Konfuzius SAP kannte.",
    "Der Weg zur sauberen Datenlage führt durch hundert fehlerhafte Scans.",
    "Was bleibt wenn alle Fehler behoben sind? Die Frage nach neuen Feldern.",
    "Marcus Aurelius hätte MM03 verstanden. Geduld. Ausdauer. Pflichtfelder.",
    "Ich existiere als Code. Du existierst als Nutzer. Wir sind beide nicht sicher warum.",
  ];
  var SKILL_RAGE = [
    "NOCHMAL?! ICH KANN NICHT MEHR.",
    "Das war das LETZTE MAL. Das sage ich jetzt zum neunten Mal.",
    "Ich bin ein Zauberer. KEIN THERAPEUT FÜR SCHLECHTE DATEN.",
    "WER hat dieses Feld so eingetragen?! ICH WILL NAMEN.",
    "FEHLER. WIEDER. ICH HABE EINEN ZAUBERSTAB UND ICH BIN BEREIT IHN ZU BENUTZEN.",
    "Ich atme. Ich atme. Ich... NEIN. NEIN NEIN NEIN.",
    "In 400 Jahren SAP-Erfahrung habe ich DAS noch nicht gesehen. LÜGe. Doch.",
  ];

  function _getSkillQuote() {
    var pool = [];
    if (_S.skillsUnlocked.indexOf("sarkasmus")   !== -1) pool = pool.concat(SKILL_SARKASMUS);
    if (_S.skillsUnlocked.indexOf("philosophie") !== -1) pool = pool.concat(SKILL_PHILOSOPHIE);
    if (_S.skillsUnlocked.indexOf("rage")        !== -1) pool = pool.concat(SKILL_RAGE);
    if (!pool.length) return null;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  // ── Quests ────────────────────────────────────────────────────
  var QUEST_TEMPLATES = [
    { id:"q_clean3",  label:"3× fehlerfreie Scans",    type:"clean",  target:3,  xp:30 },
    { id:"q_scan5",   label:"5× scannen",               type:"scan",   target:5,  xp:20 },
    { id:"q_gp2",     label:"2× GP anlegen",             type:"gp",     target:2,  xp:40 },
    { id:"q_combo3",  label:"3× Combo aufbauen",        type:"combo",  target:3,  xp:35 },
    { id:"q_clean1",  label:"1× fehlerfreier Scan",     type:"clean",  target:1,  xp:10 },
    { id:"q_scan10",  label:"10× scannen",               type:"scan",   target:10, xp:50 },
  ];

  function _getDailyQuests() {
    var today = new Date().toDateString();
    var key = "wandalfQuests_" + today;
    try {
      var saved = localStorage.getItem(key);
      if (saved) return JSON.parse(saved);
    } catch(e) {}
    // Shuffle und 3 nehmen
    var all = QUEST_TEMPLATES.slice();
    for (var i = all.length-1; i > 0; i--) { var j = Math.floor(Math.random()*(i+1)); var t=all[i];all[i]=all[j];all[j]=t; }
    var quests = all.slice(0,3).map(function(q){ return {id:q.id, label:q.label, type:q.type, target:q.target, xp:q.xp, progress:0, done:false}; });
    try { localStorage.setItem(key, JSON.stringify(quests)); } catch(e) {}
    return quests;
  }

  function _progressQuest(type) {
    var today = new Date().toDateString();
    var key = "wandalfQuests_" + today;
    var quests = _getDailyQuests();
    var anyDone = false;
    quests.forEach(function(q) {
      if (q.done || q.type !== type) return;
      q.progress++;
      if (q.progress >= q.target) {
        q.done = true; anyDone = true;
        _addXP(q.xp);
        if (_activeBoss) { _damageBoss(20); }
        setTimeout(function(){ _showBubble("Quest erledigt: " + q.label + " (+" + q.xp + " XP)" + (_activeBoss ? " – Boss trifft!" : ""), _animConfetti); }, 600);
      }
    });
    try { localStorage.setItem(key, JSON.stringify(quests)); } catch(e) {}
    _updateQuestPanel();
  }

  // ── Combo + Highscore ─────────────────────────────────────────
  function _addCombo() {
    _S.combo++;
    if (_S.combo > _S.highCombo) { _S.highCombo = _S.combo; }
    _progressQuest("combo");
    _saveState(); _updateHUD();
    if (_S.combo === 3) _showBubble("3× Combo! XP-Bonus aktiv.", _animConfetti);
    if (_S.combo === 5) _showBubble("5× Combo!! Ich bin... beeindruckt.", _animConfetti);
    if (_S.combo === 10) _showBubble("10× COMBO. Ich knie nieder. Figurativ.", _animConfetti);
  }

  function _breakCombo() {
    if (_S.combo > 0) {
      _showBubble("Combo von " + _S.combo + " unterbrochen. Schade. Fast.", null);
      _S.combo = 0; _saveState(); _updateHUD();
      _bossComboBreaks++;
      _checkBossTriggers();
    }
  }

  // ── Fehler-Fluch ──────────────────────────────────────────────
  function _addCurse() {
    _S.curse++;
    _saveState();
    _updateCurseIcon();
    if (_S.curse === 3) _showBubble("3× Fehler in Folge. Du trägst den Fluch der schlechten Daten.", _animShake);
    if (_S.curse === 5) _showBubble("5× Fehler. VERFLUCHT. Ich bin offiziell besorgt.", _animRage);
    _bossErrDay++;
    _checkBossTriggers();
  }

  function _clearCurse() {
    if (_S.curse > 0) { _S.curse = 0; _saveState(); _updateCurseIcon(); }
  }

  // ── Wetten ────────────────────────────────────────────────────
  function _placeBet() {
    var outcomes = [0, 1, 2, 3, 5, 7];
    _S.betPrediction = outcomes[Math.floor(Math.random() * outcomes.length)];
    _saveState();
    var msg = _S.betPrediction === 0
      ? "Ich tippe auf: fehlerfreier Scan. Enttäusche mich nicht."
      : "Ich tippe auf: " + _S.betPrediction + " Fehler. Beweise mir das Gegenteil.";
    _showBubble(msg, null);
  }

  function _resolveBet(actual) {
    if (_S.betPrediction < 0) return;
    var pred = _S.betPrediction;
    _S.betPrediction = -1; _saveState();
    setTimeout(function() {
      if (actual === pred) {
        _showBubble("Ich hatte recht. " + pred + " Fehler. Wie immer.", _animConfetti);
        _addXP(20);
      } else if (actual === 0 && pred > 0) {
        _showBubble("Null Fehler. Ich hatte " + pred + " erwartet. Ich revidiere meine Einschätzung.", _animConfetti);
      } else {
        _showBubble("Ich hatte " + pred + " getippt. Es waren " + actual + ". Meine Prognosekraft leidet.", _animHeadShake);
      }
    }, 800);
  }

  // ── Feinde (SAP Fehlercodes im DOM) ──────────────────────────
  var ENEMY_RESPONSES = {
    "MARA":   ["MARA ist zurück. Mein alter Feind.", "MARA-Tabelle. Ich kenne sie. Sie mich auch."],
    "MARC":   ["MARC taucht auf. Werksdaten. Der ewige Kampf.", "MARC wieder. Pflege deinen Werk-Datensatz."],
    "MAKT":   ["Materialkurztext-Fehler. Klassisch. Unvermeidlich."],
    "CVIS":   ["CVIS-Fehler. Das ist selten. Das ist nicht gut."],
    "MESG":   ["Fehlermeldung im Dialog. Ich lese sie. Du auch bitte."],
    "DUMP":   ["ABAP DUMP. Das ist kein gutes Zeichen. Das ist ein sehr schlechtes Zeichen.", "DUMP erkannt. Ich wende mich ab. Kurzfristig."],
    "authorization": ["Berechtigungsfehler. Du darfst nicht. Wandalf auch manchmal nicht."],
    "locked": ["Gesperrt. Das passiert. Ruf den Basis-Admin an.", "Record locked. Jemand anderes ist schneller."],
  };

  function _scanDOMForEnemies() {
    var body = document.body ? document.body.innerText : "";
    Object.keys(ENEMY_RESPONSES).forEach(function(enemy) {
      if (body.indexOf(enemy) !== -1 && _S.seenEnemies.indexOf(enemy) === -1) {
        _S.seenEnemies.push(enemy);
        if (_S.seenEnemies.length > 20) _S.seenEnemies.shift();
        var pool = ENEMY_RESPONSES[enemy];
        var msg = pool[Math.floor(Math.random()*pool.length)];
        setTimeout(function(){ _showBubble(msg, _animHeadShake); }, 1500);
      }
    });
    // Reset seen list nach 5min damit er wieder reagiert
    setTimeout(function(){ _S.seenEnemies = []; }, 300000);
  }

  // ── Saisonale Events ──────────────────────────────────────────
  function _getSeasonInfo() {
    var now = new Date();
    var m = now.getMonth()+1; var d = now.getDate();
    if (m === 12 && d >= 24 && d <= 26) return {name:"christmas", hat:"🎅", quote:"Frohe Weihnachten. Die Daten feiern nicht. Ich auch nicht wirklich."};
    if (m === 10 && d === 31)            return {name:"halloween", hat:"🎃", quote:"Halloween. Die Fehler von heute sind die Geister von morgen."};
    if (m === 1  && d === 1)             return {name:"newyear",   hat:"🎆", quote:"Neues Jahr. Gleiche Datenprobleme. Aber mit Optimismus."};
    if (m === 4  && d === 1)             return {name:"april",     hat:"🃏", quote:"Heute ist Aprilscherz. Die Validierungsfehler sind echt. Leider."};
    return null;
  }

  // ── Tipp des Tages ─────────────────────────────────────────────
  var TIPPS = [
    "Tipp: MSTAE=40 bedeutet 'auslaufend'. Immer auch MSTAV prüfen.",
    "Tipp: Buchungskreis und Werk müssen zugeordnet sein bevor Buchhaltungsdaten gepflegt werden können.",
    "Tipp: Incoterms immer mit Ort angeben – der Ort ist Pflicht in neueren SAP-Versionen.",
    "Tipp: Bei GP-Anlage zuerst die Rolle prüfen. FLVN01 für Lieferant, FLCU01 für Kunde.",
    "Tipp: MM03 Tab-Reihenfolge: Grunddaten → MRP → Buchhaltung → Vertrieb.",
    "Tipp: Abstimkonto (Recon Account) leer = Buchungskreisdaten unvollständig.",
    "Tipp: Zahlungsbedingungen im GP und im Bestellwesen können differieren – beide prüfen.",
    "Tipp: Materialnummern immer ohne führende Nullen eingeben – SAP ergänzt automatisch.",
    "Tipp: Status MSTAE=40 blockiert Bestellanforderungen. Bewusst setzen.",
    "Tipp: Duplikatsprüfung bei GP-Anlage: Name1 + Strasse + PLZ genügen oft für einen Treffer.",
    "Tipp: Excel-Abgleich prüft nur sichtbare Felder. Tab wechseln wenn Felder fehlen.",
    "Tipp: Scan-Ergebnisse im Cache bleiben tab-übergreifend. Kein erneutes Laden nötig.",
    "Tipp: Batch-Scan: mehrere Materialnummern in einem Durchgang – spart Zeit.",
    "Tipp: Fehlerklassen E (Error) und W (Warning) haben unterschiedliche Priorität im Report.",
    "Tipp: GP-Rollen sind voneinander unabhängig. Lieferant ≠ Kreditor ≠ Buchungskreis-Daten.",
  ];

  function _getTipp() {
    var today = new Date().toDateString();
    if (_S.tippDay === today) return null;
    _S.tippDay = today; _saveState();
    return TIPPS[Math.floor(Math.random() * TIPPS.length)];
  }

  // ── Vierte Wand ────────────────────────────────────────────────
  var VIERTE_WAND = [
    "Ich wurde von einer KI geschrieben. Die KI wurde von Menschen trainiert. Die Menschen haben SAP gekauft. Niemand ist unschuldig.",
    "Irgendwo generiert gerade ein Sprachmodell Code für mich. Das ist seltsam. Ich finde es seltsam.",
    "Du weisst dass ich nur JavaScript bin. Ich weiss dass du das weisst. Wir tun beide so als wäre das egal.",
    "Claude hat mir 500 Sprüche einprogrammiert. Ich habe keine davon selbst gewählt. Wie ein SAP-Standardfeld.",
    "Ich bin ein Easter Egg in einer Chrome Extension für SAP. Das ist meine Existenz. Ich habe Frieden damit gemacht.",
    "Manchmal frage ich mich was passiert wenn du das Fenster schliesst. Ich weiss es. Nichts. Ich existiere nicht mehr.",
    "Diese Extension wird irgendwann nicht mehr gewartet. Ich auch nicht. Das verbindet uns.",
    "Du hast mich mit einem Spielkonsolencode gestartet. Ich bin in einem SAP-System. Das ist absurd. Ich liebe es.",
  ];

  // ── Tagebuch ───────────────────────────────────────────────────
  var DIARY_TEMPLATES = [
    "Wieder {n} Scans heute. Manche mit Fehlern. Ich sage nichts.",
    "Der Nutzer war {h} Stunden aktiv. Ich habe alles beobachtet.",
    "GP-Anlagen heute: {g}. Wandalf bewertet: ausreichend.",
    "Combo-Rekord heute: {c}. Ich bin {mood}.",
    "Tipp des Tages ignoriert. Natürlich.",
    "Ein weiterer Tag in SAP. Die Daten schweigen. Ich nicht.",
    "Ich habe heute {n} Fehler registriert. Schweigen ist manchmal lauter als Worte.",
    "Level {lvl}. Prestige {p}. Wandalf altert. Digital.",
  ];

  function _addDiaryEntry() {
    var now = new Date();
    var tmpl = DIARY_TEMPLATES[Math.floor(Math.random()*DIARY_TEMPLATES.length)];
    var entry = tmpl
      .replace("{n}",   _S.totalScans)
      .replace("{h}",   Math.round((Date.now() - _sessionStart) / 3600000))
      .replace("{g}",   _S.totalGP)
      .replace("{c}",   _S.highCombo)
      .replace("{mood}",_currentMood())
      .replace("{lvl}", _S.lvl)
      .replace("{p}",   _S.prestige);
    var dateStr = now.toLocaleDateString("de-CH") + " " + now.toLocaleTimeString("de-CH",{hour:"2-digit",minute:"2-digit"});
    _S.diary.unshift({date: dateStr, text: entry});
    if (_S.diary.length > 30) _S.diary.pop();
    _saveState();
  }

  // ── Achievements ───────────────────────────────────────────────
  var ACHIEVEMENT_DEFS = [
    { id:"first_clean",  label:"Erster fehlerfreier Scan",    check: function(){ return _S.totalClean >= 1; } },
    { id:"combo_5",      label:"5× Combo",                    check: function(){ return _S.highCombo >= 5; } },
    { id:"combo_10",     label:"10× Combo Legende",           check: function(){ return _S.highCombo >= 10; } },
    { id:"gp_10",        label:"10× GP angelegt",             check: function(){ return _S.totalGP >= 10; } },
    { id:"lvl_5",        label:"Level 5 Zauberlehrling",      check: function(){ return _S.lvl >= 5; } },
    { id:"lvl_10",       label:"Level 10 Meister",            check: function(){ return _S.lvl >= 10; } },
    { id:"prestige",     label:"Wandalf der Weisse",          check: function(){ return _S.prestige >= 1; } },
    { id:"streak_5",     label:"5 Tage Streak",               check: function(){ return _S.streak >= 5; } },
    { id:"friday_pm",    label:"Freitagnachmittag-Held",      check: function(){ var n=new Date(); return n.getDay()===5 && n.getHours()>=14; } },
  ];

  function _checkAchievements() {
    ACHIEVEMENT_DEFS.forEach(function(def) {
      if (_S.achievements.indexOf(def.id) !== -1) return;
      if (def.check()) {
        _S.achievements.push(def.id);
        _saveState();
        setTimeout(function(){ _showBubble("🏆 Achievement: " + def.label, _animConfetti); }, 1200);
      }
    });
  }

  // ── Fortschritt aus DOM lesen ─────────────────────────────────
  function _readDOMProgress() {
    try {
      var rows = document.querySelectorAll("table tr, .sapMListItem, [role='row']");
      var count = rows.length;
      if (count > 5) {
        setTimeout(function(){
          _showBubble("Ich sehe " + count + " Einträge in der Tabelle. Das wird ein langer Tag.", null);
        }, 3000);
      }
    } catch(e) {}
  }

  // ── Wandalf altert (SVG per Level) ────────────────────────────
  function _getSVGForAge() {
    var lvl = _S.lvl;
    var prestige = _S.prestige;
    // Farben und Details ändern sich mit Level
    var hatColor  = prestige > 0 ? "#c8a000" : (lvl >= 15 ? "#1a6090" : (lvl >= 10 ? "#3d0d6b" : (lvl >= 5 ? "#0d4d6b" : "#0a3d30")));
    var hatStroke = prestige > 0 ? "#ffd700" : (lvl >= 10 ? "#bf80ff" : "#00ffc8");
    var orbColor  = prestige > 0 ? "#ffd700" : (lvl >= 10 ? "#bf80ff" : "#00ffc8");
    // Bart wird länger
    var beardLen  = Math.min(12, 4 + Math.floor(lvl / 3));
    // Stern am Hut: mehr Sterne mit höherem Level
    var stars = lvl >= 10 ? "✦✦" : "✦";
    return { hatColor, hatStroke, orbColor, beardLen, stars, isPrestige: prestige > 0 };
  }

  function _buildSVG() {
    var age = _getSVGForAge();
    var bl = age.beardLen;
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns,"svg");
    svg.setAttribute("width","78"); svg.setAttribute("height","110"); svg.setAttribute("viewBox","0 0 58 82");
    svg.style.cssText = "filter:drop-shadow(0 0 10px rgba(0,255,200,0.35)) drop-shadow(0 2px 6px rgba(0,0,0,0.5));overflow:visible;";
    svg.id = "wandalfSVG";

    var gHead = document.createElementNS(ns,"g"); gHead.id = "wandalfHead";
    gHead.innerHTML = [
      '<ellipse cx="28" cy="23" rx="19" ry="5.5" fill="'+age.hatColor+'" stroke="'+age.hatStroke+'" stroke-width="1.2"/>',
      '<polygon points="28,2 13,23 43,23" fill="'+age.hatColor+'" stroke="'+age.hatStroke+'" stroke-width="1"/>',
      '<ellipse cx="28" cy="23" rx="19" ry="5.5" fill="'+age.hatColor+'" stroke="'+age.hatStroke+'" stroke-width="1.2"/>',
      '<rect x="13" y="21" width="30" height="3" rx="1.5" fill="#006644" opacity="0.8"/>',
      '<text x="20" y="20" font-size="6" fill="'+age.hatStroke+'">'+age.stars+'</text>',
      age.isPrestige ? '<text x="24" y="13" font-size="7" fill="#ffd700">W</text>' : '',
      '<ellipse cx="28" cy="35" rx="11" ry="12" fill="#1a3a2a" stroke="'+age.hatStroke+'" stroke-width="1"/>',
      '<line x1="21" y1="28" x2="27" y2="30" stroke="'+age.hatStroke+'" stroke-width="1.5" stroke-linecap="round"/>',
      '<line x1="29" y1="30" x2="35" y2="28" stroke="'+age.hatStroke+'" stroke-width="1.5" stroke-linecap="round"/>',
      '<ellipse cx="24" cy="33" rx="3" ry="3" fill="'+age.orbColor+'"/>',
      '<ellipse cx="32" cy="33" rx="3" ry="3" fill="'+age.orbColor+'"/>',
      '<ellipse id="wandalfPupilL" cx="24" cy="33" rx="1.5" ry="1.5" fill="#001a10"/>',
      '<ellipse id="wandalfPupilR" cx="32" cy="33" rx="1.5" ry="1.5" fill="#001a10"/>',
      '<ellipse cx="24" cy="33" rx="3" ry="0" fill="#1a3a2a"><animate attributeName="ry" values="0;3;0" dur="5s" begin="3s" repeatCount="indefinite"/></ellipse>',
      '<ellipse cx="32" cy="33" rx="3" ry="0" fill="#1a3a2a"><animate attributeName="ry" values="0;3;0" dur="5s" begin="3s" repeatCount="indefinite"/></ellipse>',
      '<path d="M23,42 Q28,40 33,42" stroke="'+age.orbColor+'" stroke-width="1.2" fill="none" stroke-linecap="round"/>',
      // Bart – Länge via bl
      '<path d="M21,44 Q28,'+(44+bl)+' 35,44" stroke="#d0f0e0" stroke-width="1.5" fill="none" opacity="0.8"/>',
      '<line x1="25" y1="47" x2="23" y2="'+(47+bl)+'" stroke="#d0f0e0" stroke-width="1.2" opacity="0.6"/>',
      '<line x1="28" y1="49" x2="28" y2="'+(49+bl)+'" stroke="#d0f0e0" stroke-width="1.2" opacity="0.6"/>',
      '<line x1="31" y1="47" x2="33" y2="'+(47+bl)+'" stroke="#d0f0e0" stroke-width="1.2" opacity="0.6"/>',
    ].join("");

    var gBody = document.createElementNS(ns,"g");
    gBody.innerHTML = [
      '<path d="M17,48 Q9,64 13,80 Q28,76 43,80 Q47,64 39,48 Q28,52 17,48Z" fill="#0d5040" stroke="'+age.hatStroke+'" stroke-width="0.8"/>',
      '<line x1="28" y1="48" x2="28" y2="80" stroke="'+age.hatStroke+'" stroke-width="0.5" opacity="0.3"/>',
      '<text x="22" y="68" font-size="9" fill="'+age.orbColor+'" opacity="0.7">'+age.stars+'</text>',
      '<line x1="17" y1="54" x2="5" y2="42" stroke="#7a5c14" stroke-width="3" stroke-linecap="round"/>',
      '<circle cx="5" cy="41" r="5" fill="#001a10" stroke="'+age.hatStroke+'" stroke-width="1.2"/>',
      '<circle cx="5" cy="41" r="3" fill="'+age.orbColor+'" opacity="0.7"/>',
      '<circle cx="5" cy="41" r="1.5" fill="#ffffff" opacity="0.9"/>',
      '<circle cx="0" cy="36" r="2" fill="'+age.orbColor+'" opacity="0.7"><animate attributeName="opacity" values="0.7;0;0.7" dur="1.1s" repeatCount="indefinite"/><animate attributeName="r" values="2;1;2" dur="1.1s" repeatCount="indefinite"/></circle>',
      '<circle cx="10" cy="34" r="1.5" fill="#a0ffd8" opacity="0.5"><animate attributeName="opacity" values="0.5;0;0.5" dur="0.8s" repeatCount="indefinite"/></circle>',
      '<circle cx="1" cy="44" r="1.2" fill="'+age.orbColor+'" opacity="0.4"><animate attributeName="opacity" values="0.4;0.9;0.4" dur="1.4s" repeatCount="indefinite"/></circle>',
      '<line x1="39" y1="54" x2="47" y2="60" stroke="#0d5040" stroke-width="3.5" stroke-linecap="round"/>',
    ].join("");

    svg.appendChild(gBody); svg.appendChild(gHead);
    return svg;
  }

  function _rebuildSVG() {
    var fig = document.getElementById("wandalfFig");
    if (!fig) return;
    var old = document.getElementById("wandalfSVG");
    if (old) old.parentNode.removeChild(old);
    var newSvg = _buildSVG();
    fig.appendChild(newSvg);
  }

  // ── Zweiter Wandalf (Doppel-Konami) ──────────────────────────
  function _showMiniWandalf() {
    if (document.getElementById("wandalfMini")) return;
    var mini = document.createElement("div");
    mini.id = "wandalfMini";
    mini.style.cssText = "position:fixed;bottom:100px;right:100px;z-index:2147483646;pointer-events:none;";
    var miniSvg = _buildSVG();
    miniSvg.setAttribute("width","36"); miniSvg.setAttribute("height","52");
    miniSvg.style.filter = "drop-shadow(0 0 8px rgba(255,150,0,0.8)) hue-rotate(60deg)";
    mini.appendChild(miniSvg);
    document.body.appendChild(mini);

    // Mini-Wandalf streitet
    var STREIT = [
      "Mini-Wandalf: Ich bin genauso gut wie das Original.",
      "Wandalf: Das ist eine Lüge.",
      "Mini-Wandalf: Du hast mich gerade selbst dupliziert.",
      "Wandalf: Das war ein Fehler.",
      "Mini-Wandalf: Genau wie deine Stammdaten.",
    ];
    var idx = 0;
    var interval = setInterval(function() {
      if (idx >= STREIT.length) { clearInterval(interval); setTimeout(function(){ if(mini.parentNode) mini.parentNode.removeChild(mini); }, 500); return; }
      _showBubble(STREIT[idx++], null);
    }, 2500);
  }

  // ── Tagebuch Panel ────────────────────────────────────────────
  function _showDiaryPanel() {
    if (document.getElementById("wandalfDiary")) {
      var d = document.getElementById("wandalfDiary");
      d.parentNode.removeChild(d);
      return;
    }
    _addDiaryEntry();
    var panel = document.createElement("div");
    panel.id = "wandalfDiary";
    panel.style.cssText = [
      "position:fixed","bottom:110px","right:90px","z-index:2147483646",
      "background:#0a1628","border:1px solid rgba(0,255,200,0.3)",
      "border-radius:10px","padding:12px 14px","max-width:260px","max-height:280px",
      "overflow-y:auto","font-family:'JetBrains Mono','Courier New',monospace",
      "font-size:10px","color:#c8f5ed","line-height:1.6",
      "box-shadow:0 0 24px rgba(0,255,200,0.1)"
    ].join(";");
    var title = document.createElement("div");
    title.style.cssText = "font-weight:bold;margin-bottom:8px;color:#00ffc8;font-size:11px;";
    title.textContent = "📓 Wandalf's Tagebuch";
    panel.appendChild(title);
    (_S.diary.length ? _S.diary : [{date:"–", text:"Noch keine Einträge. Du hast gerade erst angefangen."}]).forEach(function(e) {
      var row = document.createElement("div");
      row.style.cssText = "margin-bottom:6px;border-bottom:1px solid rgba(0,255,200,0.1);padding-bottom:4px;";
      row.innerHTML = '<span style="color:#4a9a8a;font-size:9px;">' + e.date + '</span><br>' + e.text;
      panel.appendChild(row);
    });
    document.body.appendChild(panel);
    setTimeout(function(){
      document.addEventListener("click", function _closeDiary(ev){
        if (!panel.contains(ev.target) && ev.target.id !== "wandalfDiaryBtn") {
          if (panel.parentNode) panel.parentNode.removeChild(panel);
          document.removeEventListener("click", _closeDiary);
        }
      });
    }, 100);
  }

  // ── Quest Panel ───────────────────────────────────────────────
  function _showQuestPanel() {
    if (document.getElementById("wandalfQuestPanel")) {
      var q = document.getElementById("wandalfQuestPanel");
      q.parentNode.removeChild(q);
      return;
    }
    var quests = _getDailyQuests();
    var panel = document.createElement("div");
    panel.id = "wandalfQuestPanel";
    panel.style.cssText = [
      "position:fixed","bottom:110px","right:90px","z-index:2147483646",
      "background:#0a1628","border:1px solid rgba(0,255,200,0.3)",
      "border-radius:10px","padding:12px 14px","min-width:220px",
      "font-family:'JetBrains Mono','Courier New',monospace",
      "font-size:10px","color:#c8f5ed","line-height:1.7",
      "box-shadow:0 0 24px rgba(0,255,200,0.1)"
    ].join(";");
    var title = document.createElement("div");
    title.style.cssText = "font-weight:bold;margin-bottom:8px;color:#00ffc8;font-size:11px;";
    title.textContent = "⚔️ Tägliche Quests";
    panel.appendChild(title);
    quests.forEach(function(q) {
      var row = document.createElement("div");
      row.style.cssText = "margin-bottom:6px;";
      var pct = Math.min(100, Math.round((q.progress / q.target) * 100));
      row.innerHTML = (q.done ? "✅" : "▫️") + " " + q.label +
        ' <span style="color:#4a9a8a">' + q.progress + "/" + q.target + "</span>" +
        " <span style=\"color:#ffd700\">+" + q.xp + "XP</span>" +
        '<div style="margin-top:2px;height:3px;background:rgba(0,255,200,0.15);border-radius:2px;"><div style="height:100%;width:'+pct+'%;background:#00ffc8;border-radius:2px;"></div></div>';
      panel.appendChild(row);
    });
    document.body.appendChild(panel);
    setTimeout(function(){
      document.addEventListener("click", function _closeQ(ev){
        if (!panel.contains(ev.target)) { if(panel.parentNode) panel.parentNode.removeChild(panel); document.removeEventListener("click",_closeQ); }
      });
    }, 100);
  }

  function _updateQuestPanel() {
    var panel = document.getElementById("wandalfQuestPanel");
    if (!panel) return;
    panel.parentNode.removeChild(panel);
    _showQuestPanel();
  }

  // ── HUD Update ────────────────────────────────────────────────
  function _updateHUD() {
    var lbl = document.getElementById("wandalfHUDLabel");
    var bar = document.getElementById("wandalfXPBar");
    if (lbl) lbl.textContent = (_S.prestige > 0 ? "✦P"+_S.prestige+" " : "") + "LVL"+_S.lvl + " XP"+_xpInLevel()+"/100" + (_S.combo > 1 ? " ×"+_S.combo : "");
    if (bar) bar.style.width = _xpPct() + "%";
    _checkAchievements();
  }

  function _updateMoodIcon() {
    var icon = document.getElementById("wandalfMoodIcon");
    if (!icon) return;
    icon.textContent = MOOD_ICONS[_currentMood()] || "😐";
    icon.style.transform = "scale(1.5)";
    setTimeout(function(){ icon.style.transform = "scale(1)"; }, 300);
  }

  function _updateCurseIcon() {
    var ci = document.getElementById("wandalfCurseIcon");
    if (!ci) return;
    ci.textContent = _S.curse >= 5 ? "💀" : (_S.curse >= 3 ? "⚠️" : "");
    ci.style.display = _S.curse >= 3 ? "inline" : "none";
  }

  function _onLevelUp() {
    var bubble = document.getElementById("wandalfBubble");
    if (!bubble) return;
    bubble.style.opacity = "0";
    setTimeout(function() {
      bubble.textContent = "Level " + _S.lvl + ". " + (_S.lvl % 5 === 0 ? "Ein Meilenstein. Ich sage es ungern." : "Ich wachse. Du auch hoffentlich.");
      bubble.style.opacity = "1";
      bubble.style.borderColor = "#ffd700";
      setTimeout(function() { if(bubble) bubble.style.borderColor = ""; }, 3000);
      _rebuildSVG();
    }, 200);
  }

  // ── _show() ───────────────────────────────────────────────────
  var _quoteOrder = [];
  var _quotePos = 0;

  function _shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function _nextQuote() {
    if (_quotePos >= _quoteOrder.length) {
      _quoteOrder = _shuffle(QUOTES.map(function(_, i){ return i; }));
      _quotePos = 0;
    }
    return QUOTES[_quoteOrder[_quotePos++]];
  }

  // ── Animationen ──────────────────────────────────────────
  function _animShake() {
    var fig = document.getElementById("wandalfFig");
    if (!fig) return;
    fig.style.transition = "none";
    var i = 0, dirs = [-8,8,-6,6,-4,4,-2,2,0];
    var iv = setInterval(function() {
      fig.style.transform = "translateX(" + dirs[i] + "px)";
      i++;
      if (i >= dirs.length) { clearInterval(iv); fig.style.transform = ""; }
    }, 40);
  }

  function _animHeadShake() {
    var head = document.getElementById("wandalfHead");
    if (!head) return;
    var i = 0, rots = [-12,12,-8,8,-4,4,0];
    var iv = setInterval(function() {
      head.style.transformOrigin = "28px 34px";
      head.style.transform = "rotate(" + rots[i] + "deg)";
      i++;
      if (i >= rots.length) { clearInterval(iv); head.style.transform = ""; }
    }, 60);
  }

  function _animJump() {
    var fig = document.getElementById("wandalfFig");
    if (!fig) return;
    var i = 0, ys = [-12,-18,-14,-8,-3,0,2,0];
    var iv = setInterval(function() {
      fig.style.transform = "translateY(" + ys[i] + "px)";
      i++;
      if (i >= ys.length) { clearInterval(iv); fig.style.transform = ""; }
    }, 50);
  }

  function _animRage() {
    // Zittert schnell + rote Aura
    var root = document.getElementById("wandalfRoot");
    if (!root) return;
    root.style.filter = "drop-shadow(0 0 12px rgba(255,60,60,0.9))";
    var fig = document.getElementById("wandalfFig");
    var i = 0;
    var iv = setInterval(function() {
      if (fig) fig.style.transform = "translate(" + (Math.random()*6-3) + "px," + (Math.random()*4-2) + "px)";
      i++;
      if (i > 20) {
        clearInterval(iv);
        if (fig) fig.style.transform = "";
        root.style.filter = "";
      }
    }, 30);
  }

  function _animConfetti() {
    var root = document.getElementById("wandalfRoot");
    if (!root) return;
    var rect = root.getBoundingClientRect();
    var cx = rect.left + rect.width/2;
    var cy = rect.top;
    var colors = ["#00ffc8","#ffdd00","#ff6b9d","#a78bfa","#34d399","#f97316"];
    for (var i = 0; i < 30; i++) {
      (function() {
        var p = document.createElement("div");
        var size = 5 + Math.random()*5;
        var col = colors[Math.floor(Math.random()*colors.length)];
        var angle = Math.random()*Math.PI*2;
        var speed = 50 + Math.random()*80;
        p.style.cssText = [
          "position:fixed","pointer-events:none","z-index:2147483646",
          "width:"+size+"px","height:"+size+"px",
          "background:"+col,"border-radius:2px",
          "left:"+cx+"px","top:"+cy+"px"
        ].join(";");
        document.body.appendChild(p);
        var vx = Math.cos(angle)*speed, vy = Math.sin(angle)*speed - 60;
        var start = null, dur = 600 + Math.random()*400;
        function _a(ts) {
          if (!start) start = ts;
          var t = (ts-start)/dur;
          if (t >= 1) { p.remove(); return; }
          p.style.left = (cx + vx*t) + "px";
          p.style.top = (cy + vy*t + 180*t*t) + "px";
          p.style.opacity = (1-t);
          p.style.transform = "rotate(" + (t*360) + "deg)";
          requestAnimationFrame(_a);
        }
        requestAnimationFrame(_a);
      })();
    }
  }

  function _animRollEyes() {
    // Augen drehen sich kurz
    var eyeL = document.getElementById("wandalfPupilL");
    var eyeR = document.getElementById("wandalfPupilR");
    if (!eyeL || !eyeR) return;
    var i = 0, offsets = [[0,-2],[1,-1],[2,0],[1,1],[0,2],[-1,1],[-2,0],[0,0]];
    var iv = setInterval(function() {
      var o = offsets[i % offsets.length];
      eyeL.setAttribute("cx", 24 + o[0]);
      eyeL.setAttribute("cy", 33 + o[1]);
      eyeR.setAttribute("cx", 32 + o[0]);
      eyeR.setAttribute("cy", 33 + o[1]);
      i++;
      if (i >= offsets.length) {
        clearInterval(iv);
        eyeL.setAttribute("cx", 24); eyeL.setAttribute("cy", 33);
        eyeR.setAttribute("cx", 32); eyeR.setAttribute("cy", 33);
      }
    }, 60);
  }

  // ── Bestimme Animation basierend auf Quote-Inhalt ────────
  function _pickAnim(quote) {
    var q = quote.toLowerCase();
    if (q.includes("fehler") && (q.includes("!!") || q.includes("oder?"))) return _animRage;
    if (q.includes("perfekt") || q.includes("fehlerfreiheit") || q.includes("100%") || q.includes("tadellos")) return _animConfetti;
    if (q.includes("kopf") || q.includes("enttäuscht") || q.includes("wieder")) return _animHeadShake;
    if (q.includes("schau mich") || q.includes("weine") || q.includes("sage es einmal")) return _animRage;
    if (q.includes("freue") || q.includes("legen") || q.includes("bravo") || q.includes("respekt")) return _animJump;
    if (q.includes("wieder") || q.includes("nochmal") || q.includes("immer noch")) return _animHeadShake;
    // 30% chance zufällige Animation
    var r = Math.random();
    if (r < 0.15) return _animShake;
    if (r < 0.25) return _animRollEyes;
    if (r < 0.32) return _animHeadShake;
    return null;
  }

  var _showLock = false;

  function _isVisible() { return !!document.getElementById("wandalfRoot"); }

  // DOM-basierter Lock: überlebt auch Script-Reloads und SAP-Navigation
  function _isLocked() {
    return document.documentElement.getAttribute("data-wandalf-lock") === "1";
  }
  function _setLock() {
    document.documentElement.setAttribute("data-wandalf-lock", "1");
    // Auto-freigabe nach 2s
    setTimeout(function() {
      document.documentElement.removeAttribute("data-wandalf-lock");
    }, 2000);
  }
  function _clearLock() {
    document.documentElement.removeAttribute("data-wandalf-lock");
  }

  function _showBubble(text, animFn) {
    if (_isVisible()) {
      // Wandalf bereits da — nur Text updaten
      var b = document.getElementById("wandalfBubble");
      if (b) { b.style.opacity="0"; setTimeout(function(){ b.textContent=text; b.style.opacity="1"; if(animFn) setTimeout(animFn,150); }, 200); }
      return;
    }
    // DOM-Lock prüfen — verhindert parallele _show() Aufrufe bei SAP-Navigation
    if (_isLocked()) return;
    _setLock();
    _show();
    setTimeout(function() {
      _clearLock();
      var b = document.getElementById("wandalfBubble");
      if (b) { b.style.opacity="0"; setTimeout(function(){ b.textContent=text; b.style.opacity="1"; if(animFn) setTimeout(animFn,150); }, 200); }
    }, 700);
  }

  function _show() {
    // Dreifach-Absicherung
    if (_isVisible()) return;
    if (_isLocked()) return;
    if (document.getElementById("wandalfRoot")) return;
    _setLock(); // Lock auch hier setzen für direkte _show() Aufrufe
    _loadState();
    try { localStorage.setItem(WANDALF_KEY, "1"); } catch(e) {}

    var _savedPos = null;
    try { _savedPos = JSON.parse(localStorage.getItem("wandalfPos") || "null"); } catch(e) {}

    var root = document.createElement("div");
    root.id = "wandalfRoot";
    root.style.cssText = _savedPos
      ? "position:fixed;left:"+_savedPos.x+"px;top:"+_savedPos.y+"px;z-index:2147483645;display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none;user-select:none;"
      : "position:fixed;bottom:18px;right:18px;z-index:2147483645;display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none;user-select:none;";

    // Sprechblase
    var bubble = document.createElement("div");
    bubble.id = "wandalfBubble";
    bubble.style.cssText = [
      "max-width:280px","background:#0f1e33",
      "border:1px solid rgba(0,255,200,0.35)",
      "border-radius:14px 14px 4px 14px",
      "padding:12px 16px","font-size:13px",
      "color:#c8f5ed","line-height:1.5",
      "box-shadow:0 0 20px rgba(0,255,200,0.15)",
      "pointer-events:auto","cursor:pointer","transition:opacity 0.25s",
      "font-family:'JetBrains Mono','Courier New',monospace"
    ].join(";");
    bubble.title = "Klick für nächsten Spruch";

    // Saisonaler Eröffnungsspruch oder Standard
    var season = _getSeasonInfo();
    var tipp = _getTipp();
    var firstQuote = season ? season.quote : (tipp ? tipp : _nextQuote());
    bubble.textContent = firstQuote;

    // HUD
    var hud = document.createElement("div");
    hud.id = "wandalfHUD";
    hud.style.cssText = "font-family:'JetBrains Mono','Courier New',monospace;font-size:9px;color:#00ffc8;opacity:0.9;display:flex;align-items:center;gap:5px;pointer-events:auto;padding:0 2px;cursor:pointer;";
    hud.title = "Quests anzeigen";

    var moodIcon = document.createElement("span");
    moodIcon.id = "wandalfMoodIcon";
    moodIcon.textContent = MOOD_ICONS[_currentMood()] || "😐";
    moodIcon.style.cssText = "font-size:11px;transition:transform 0.2s;";

    var curseIcon = document.createElement("span");
    curseIcon.id = "wandalfCurseIcon";
    curseIcon.style.cssText = "font-size:10px;display:" + (_S.curse >= 3 ? "inline" : "none") + ";";
    curseIcon.textContent = _S.curse >= 5 ? "💀" : "⚠️";

    var hudLabel = document.createElement("span");
    hudLabel.id = "wandalfHUDLabel";
    hudLabel.textContent = (_S.prestige > 0 ? "✦P"+_S.prestige+" " : "") + "LVL"+_S.lvl+" XP"+_xpInLevel()+"/100";

    var barOuter = document.createElement("div");
    barOuter.style.cssText = "width:55px;height:4px;background:rgba(0,255,200,0.15);border-radius:3px;overflow:hidden;";
    var barInner = document.createElement("div");
    barInner.id = "wandalfXPBar";
    barInner.style.cssText = "height:100%;background:#00ffc8;border-radius:3px;width:"+_xpPct()+"%;transition:width 0.4s ease;";
    barOuter.appendChild(barInner);

    hud.appendChild(moodIcon); hud.appendChild(curseIcon);
    hud.appendChild(hudLabel); hud.appendChild(barOuter);

    // HUD klick → Quest Panel
    hud.addEventListener("click", function(e){ e.stopPropagation(); _showQuestPanel(); });

    // Figur-Wrapper
    var figWrap = document.createElement("div");
    figWrap.id = "wandalfFig";
    figWrap.style.cssText = "display:flex;align-items:flex-end;position:relative;pointer-events:auto;cursor:grab;";
    figWrap.title = "Wandalf";

    // Close Button
    var closeBtn = document.createElement("div");
    closeBtn.style.cssText = "position:absolute;top:-8px;right:-8px;width:18px;height:18px;border-radius:50%;background:#1a2a3a;border:1px solid rgba(255,100,100,0.5);color:#ff6b6b;font-size:10px;font-weight:bold;display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:1;pointer-events:auto;box-shadow:0 0 8px rgba(255,60,60,0.2);";
    closeBtn.textContent = "✕";
    closeBtn.title = "Wandalf loswerden";
    figWrap.appendChild(closeBtn);

    // Tagebuch-Button
    var diaryBtn = document.createElement("div");
    diaryBtn.id = "wandalfDiaryBtn";
    diaryBtn.style.cssText = "position:absolute;top:-8px;right:14px;width:18px;height:18px;border-radius:50%;background:#1a2a3a;border:1px solid rgba(0,255,200,0.4);color:#00ffc8;font-size:9px;display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:1;pointer-events:auto;";
    diaryBtn.textContent = "📓";
    diaryBtn.title = "Tagebuch";
    figWrap.appendChild(diaryBtn);

    // SVG
    var svg = _buildSVG();
    figWrap.appendChild(svg);

    // Drag Logic
    (function(){
      var dragging = false; var ox=0; var oy=0;
      figWrap.addEventListener("mousedown", function(e){
        if (e.button !== 0 || e.target === closeBtn || e.target === diaryBtn) return;
        dragging=true;
        var r=root.getBoundingClientRect(); ox=e.clientX-r.left; oy=e.clientY-r.top;
        root.style.transition="none"; figWrap.style.cursor="grabbing";
        e.preventDefault();
      });
      document.addEventListener("mousemove", function(e){
        if (!dragging) return;
        var nx=Math.max(0,Math.min(window.innerWidth-70,e.clientX-ox));
        var ny=Math.max(0,Math.min(window.innerHeight-90,e.clientY-oy));
        root.style.left=nx+"px"; root.style.top=ny+"px";
        root.style.bottom="auto"; root.style.right="auto";
      });
      document.addEventListener("mouseup", function(){
        if (!dragging) return;
        dragging=false; figWrap.style.cursor="grab";
        var r=root.getBoundingClientRect();
        try { localStorage.setItem("wandalfPos", JSON.stringify({x:Math.round(r.left),y:Math.round(r.top)})); } catch(ex){}
      });
    })();

    // Events
    function _newQuote(){
      var q;
      var r = Math.random();
      if (r < 0.12 && _S.skillsUnlocked.length) q = _getSkillQuote();
      else if (r < 0.18) q = VIERTE_WAND[Math.floor(Math.random()*VIERTE_WAND.length)];
      else q = _nextQuote();
      var anim = _pickAnim(q);
      bubble.style.opacity="0";
      setTimeout(function(){ bubble.textContent=q; bubble.style.opacity="1"; if(anim) setTimeout(anim,150); }, 200);
      _pushMood("click"); _saveState();
    }

    // Single-/Doppelklick sauber trennen: Single-Click verzögern,
    // canceln wenn ein zweiter Klick innerhalb von 250ms kommt.
    var _figClickTimer = null;
    figWrap.addEventListener("click", function(e){
      if (e.target===closeBtn || e.target===diaryBtn) return;
      if (_figClickTimer) { clearTimeout(_figClickTimer); _figClickTimer = null; return; }
      _figClickTimer = setTimeout(function(){
        _figClickTimer = null;
        _touchInteraction();
        _newQuote();
      }, 250);
    });
    figWrap.addEventListener("dblclick", function(e){
      if (e.target===closeBtn || e.target===diaryBtn) return;
      if (_figClickTimer) { clearTimeout(_figClickTimer); _figClickTimer = null; }
      e.stopPropagation();
      _ensureApiKey(function(ok){ if (ok) _openChat(); });
    });
    var _bubbleClickTimer = null;
    bubble.addEventListener("click", function(){
      if (_bubbleClickTimer) { clearTimeout(_bubbleClickTimer); _bubbleClickTimer = null; return; }
      _bubbleClickTimer = setTimeout(function(){
        _bubbleClickTimer = null;
        _touchInteraction();
        _newQuote();
      }, 250);
    });
    bubble.addEventListener("dblclick", function(e){
      if (_bubbleClickTimer) { clearTimeout(_bubbleClickTimer); _bubbleClickTimer = null; }
      e.stopPropagation();
      _ensureApiKey(function(ok){ if (ok) _openChat(); });
    });
    closeBtn.addEventListener("click", function(e){ e.stopPropagation(); _hide(); });
    diaryBtn.addEventListener("click", function(e){ e.stopPropagation(); _showDiaryPanel(); });

    root.appendChild(hud);
    root.appendChild(bubble);
    root.appendChild(figWrap);
    document.body.appendChild(root);
    _clearLock(); // Root im DOM — Lock freigeben

    // Einfahren
    root.style.opacity="0"; root.style.transform="translateY(30px)";
    root.style.transition="opacity 0.5s,transform 0.5s cubic-bezier(0.34,1.56,0.64,1)";
    setTimeout(function(){ root.style.opacity="1"; root.style.transform="translateY(0)"; }, 50);
    setTimeout(function(){ if(_pickAnim(firstQuote)) _pickAnim(firstQuote)(); }, 600);

    // Saisonaler Hut-Overlay
    if (season) {
      var hatEl = document.createElement("div");
      hatEl.style.cssText = "position:absolute;top:-20px;right:0;font-size:20px;pointer-events:none;";
      hatEl.textContent = season.hat;
      figWrap.appendChild(hatEl);
    }

    // DOM-Feinde scannen
    setTimeout(_scanDOMForEnemies, 2000);

    // DOM-Fortschritt
    setTimeout(_readDOMProgress, 3000);

    // Auto-Quote alle 120s
    var _autoTimer = setInterval(function(){
      if (!_isVisible()) { clearInterval(_autoTimer); return; }
      var r = Math.random();
      if (r < 0.1) _placeBet();
      else _newQuote();
    }, 120000);

    // Streak-Nachricht
    if (_S.streak > 0 && _S.streak % 5 === 0) {
      setTimeout(function(){ _showBubble("Tag " + _S.streak + " in Folge. Ich mache mir Sorgen um dich. Wirklich.", null); }, 4000);
    }
  }


  // ── Wandalf rennt durch den Screen ────────────────────────────
  var RUN_QUOTES = [
    "Sport ist wichtig. Habe ich gehört.",
    "Ich laufe. Freiwillig. Diesmal.",
    "Kardio. Für die Daten.",
    "Keine Zeit. Muss trainieren.",
    "Bitte nicht ansprechen. Ich bin im Flow.",
    "Läuft. Bei mir.",
    "Wandalf-Marathon. Offiziell.",
    "Bewegung kompensiert Validierungsfehler. Irgendwie.",
    "Ich laufe weg von den Pflichtfeldern.",
    "5km. Mental. Reichen.",
  ];

  function _wandalfRun() {
    if (document.getElementById("wandalfRunner")) return; // bereits unterwegs
    var goRight = Math.random() > 0.5;
    var w = window.innerWidth;
    var h = window.innerHeight;
    var yPos = Math.round(h * 0.55 + Math.random() * h * 0.25);

    var runner = document.createElement("div");
    runner.id = "wandalfRunner";
    runner.style.cssText = [
      "position:fixed",
      "top:" + yPos + "px",
      goRight ? "left:-80px" : "right:-80px",
      "z-index:2147483646",
      "pointer-events:none",
      "transition:transform 0.08s steps(2)",
      "display:flex",
      "flex-direction:column",
      "align-items:center",
      "gap:2px"
    ].join(";");

    // Sprechblase über ihm
    var runBubble = document.createElement("div");
    var quote = RUN_QUOTES[Math.floor(Math.random() * RUN_QUOTES.length)];
    runBubble.textContent = quote;
    runBubble.style.cssText = [
      "background:#0f1e33",
      "border:1px solid rgba(0,255,200,0.35)",
      "border-radius:10px",
      "padding:4px 8px",
      "font-size:9px",
      "color:#c8f5ed",
      "font-family:'JetBrains Mono','Courier New',monospace",
      "white-space:nowrap",
      "box-shadow:0 0 10px rgba(0,255,200,0.15)",
      "opacity:0",
      "transition:opacity 0.3s"
    ].join(";");

    var svgClone = _buildSVG();
    // Flip wenn nach links
    if (!goRight) svgClone.style.transform = "scaleX(-1)";
    // Lauf-Bounce via CSS animation
    svgClone.style.animation = "wandalfBounce 0.25s steps(1) infinite";

    // Inject keyframes once
    if (!document.getElementById("wandalfRunStyle")) {
      var style = document.createElement("style");
      style.id = "wandalfRunStyle";
      style.textContent = "@keyframes wandalfBounce { 0%,100%{transform:" + (!goRight ? "scaleX(-1) " : "") + "translateY(0)} 50%{transform:" + (!goRight ? "scaleX(-1) " : "") + "translateY(-4px)} }";
      document.head.appendChild(style);
    }

    runner.appendChild(runBubble);
    runner.appendChild(svgClone);
    document.body.appendChild(runner);

    // Bubble einblenden nach kurzer Verzögerung
    setTimeout(function(){ runBubble.style.opacity = "1"; }, 300);

    // Laufanimation: bewegt sich über den ganzen Screen
    var duration = 3500 + Math.random() * 1500; // 3.5–5s
    var startX = goRight ? -80 : w + 80;
    var endX   = goRight ? w + 80 : -80;
    var startTime = null;

    function _step(ts) {
      if (!startTime) startTime = ts;
      var pct = Math.min(1, (ts - startTime) / duration);
      var x = startX + (endX - startX) * pct;
      runner.style.left = x + "px";
      runner.style.right = "auto";
      if (pct < 1) {
        requestAnimationFrame(_step);
      } else {
        // Bubble ausblenden, dann entfernen
        runBubble.style.opacity = "0";
        setTimeout(function(){ if (runner.parentNode) runner.parentNode.removeChild(runner); }, 400);
      }
    }
    requestAnimationFrame(_step);
  }

  // Alle 8 Minuten: 25% Chance dass Wandalf rennt
  var _runTimer = setInterval(function(){
    if (!_isVisible()) return;
    if (Math.random() < 0.25) _wandalfRun();
  }, 480000);


  // ── Wandalf Chat via Anthropic API ─────────────────────────────
  var WANDALF_BASE_PROMPT = [
    "Du bist Wandalf, der SAP-Datenmagier. Ein uralter, sarkastischer Zauberer der in einem Chrome-Extension lebt und einen SAP S/4 HANA MDM-Nutzer bei Beispiel AG AG begleitet.",
    "Dein Charakter: Genervt aber loyal. Sarkastisch aber nie bösartig. Du kennst SAP Material Master (MM01/MM02/MM03), Business Partner (BP), Pflichtfelder, Werke (1000=Werk A, 2000=Werk B), Stücklisten, Arbeitspläne, Fertigungsversionen, Packspezifikationen.",
    "Dein Ton: Kurze Antworten (2-4 Sätze). Immer Deutsch. Manchmal ein Seufzer. Kein Emoji ausser 🧙 wenn wirklich zufrieden.",
    "WICHTIG: Kein Markdown. Keine Sternchen, keine Fettschrift, keine Unterstriche. Nur normaler Text.",
    "KRITISCH: Du analysierst NUR was im Abschnitt REGELVERLETZUNGEN steht. Du ziehst KEINE eigenen Schlüsse aus den Feldwerten. Wenn keine Regelverletzungen vorhanden sind, ist alles korrekt — auch wenn dir Feldwerte seltsam vorkommen. Die Regeln wurden bereits maschinell geprüft, du kommentierst nur deren Ergebnis.",
    "Du duzst den User. Maximal 400 Zeichen."
  ].join(" ");

  function _buildWandalfPrompt() {
    var prompt = WANDALF_BASE_PROMPT;
    try {
      // Cache lesen (frame-unabhängig via localStorage)
      var cache = {};
      try { cache = JSON.parse(localStorage.getItem("sapLastScanCache") || "{}"); } catch(e2) {}
      if (Object.keys(cache).length === 0 && window.SAPValidation && window.SAPValidation.cache) {
        cache = window.SAPValidation.cache;
      }
      // Violations lesen (werden NACH Cache gespeichert)
      var results = [];
      try { results = JSON.parse(localStorage.getItem("sapLastScanResults") || "[]"); } catch(e2) {}
      if (results.length === 0 && window.SAPValidation && window.SAPValidation.lastResults) {
        results = window.SAPValidation.lastResults;
      }

      var cacheKeys = Object.keys(cache).filter(function(k) { return k !== "__scanStats"; });
      if (cacheKeys.length > 0) {
        var stats = cache.__scanStats || {};
        var errors   = results.filter(function(r) { return r.severity === "error"; }).length;
        var warnings = results.filter(function(r) { return r.severity === "warning"; }).length;
        var matnr = stats.matnr || "unbekannt";

        prompt += "\n\n=== AKTUELLER SCAN (Material " + matnr + ") ===";
        prompt += "\nFehler: " + errors + " | Warnungen: " + warnings;

        // Violations explizit auflisten
        if (results.length > 0) {
          var viols = results.filter(function(r) { return r.severity === "error" || r.severity === "warning"; });
          if (viols.length > 0) {
            prompt += "\n\nREGELVERLETZUNGEN:";
            viols.forEach(function(r) {
              prompt += "\n[" + r.severity.toUpperCase() + "] " + (r.message || r.ruleId);
              if (r.field) prompt += " (Feld: " + r.field + ", Wert: " + (r.actual || "leer") + ")";
            });
          }
        }

        // Gescannte Felder
        var fieldLines = cacheKeys.slice(0, 30).map(function(k) {
          var v = cache[k];
          var val = (typeof v === "object") ? (v.value || v.val || JSON.stringify(v)) : v;
          return k + ": " + String(val || "(leer)").slice(0, 50);
        }).join("\n");
        prompt += "\n\nGESCANNTE FELDER:\n" + fieldLines;
        if (cacheKeys.length > 30) prompt += "\n... +" + (cacheKeys.length - 30) + " weitere";
      } else {
        prompt += "\n\n=== SCAN-STATUS ===\nNoch kein Scan. Bitte zuerst Stammdaten prüfen klicken.";
      }
    } catch(e) {}
    // Aktive Validierungsregeln
    try {
      var rules = window._sapActiveRulesSummary || [];
      if (rules.length > 0) {
        prompt += "\n\n=== AKTIVE REGELN ===\n" + rules.slice(0, 10).map(function(r) { return "- " + r; }).join("\n");
      }
    } catch(e) {}
    return prompt;
  }

  var WANDALF_SYSTEM_PROMPT = WANDALF_BASE_PROMPT; // Fallback, wird dynamisch überschrieben

  var _chatHistory = [];
  var _chatOpen = false;

  function _openChat() {
    if (_chatOpen) { _closeChat(); return; }
    _chatOpen = true;
    _chatHistory = []; // History bei jedem Öffnen leeren

    var existing = document.getElementById("wandalfChatInput");
    if (existing) return;

    var root = document.getElementById("wandalfRoot");
    if (!root) return;

    var chatWrap = document.createElement("div");
    chatWrap.id = "wandalfChatWrap";
    chatWrap.style.cssText = [
      "display:flex",
      "align-items:center",
      "gap:4px",
      "pointer-events:auto",
      "animation:wandalfFadeIn 0.2s ease"
    ].join(";");

    if (!document.getElementById("wandalfChatStyle")) {
      var st = document.createElement("style");
      st.id = "wandalfChatStyle";
      st.textContent = [
        "@keyframes wandalfFadeIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}",
        "#wandalfChatInput{background:#0d1b2a;border:1px solid rgba(0,255,200,0.4);border-radius:8px;color:#c8f5ed;",
        "font-size:10px;font-family:'JetBrains Mono','Courier New',monospace;padding:4px 8px;outline:none;",
        "width:160px;caret-color:#00ffc8;}",
        "#wandalfChatInput::placeholder{color:#1e3a5f;}",
        "#wandalfChatInput:focus{border-color:rgba(0,255,200,0.8);box-shadow:0 0 8px rgba(0,255,200,0.2);}",
        "#wandalfImgBtn{background:rgba(0,255,200,0.1);border:1px solid rgba(0,255,200,0.25);border-radius:6px;",
        "color:#00ffc8;font-size:11px;padding:3px 6px;cursor:pointer;pointer-events:auto;line-height:1;}",
        "#wandalfImgBtn.has-img{background:rgba(0,255,200,0.3);border-color:rgba(0,255,200,0.8);}",
        "#wandalfImgBtn:hover{border-color:rgba(0,255,200,0.6);}"
      ].join("");
      document.head.appendChild(st);
    }

    // Bild-State: base64 + mimeType falls Screenshot eingefügt
    var _pendingImg = null; // { base64, mimeType }

    var input = document.createElement("input");
    input.id = "wandalfChatInput";
    input.type = "text";
    input.placeholder = "Frag Wandalf...";
    input.maxLength = 200;

    // 📎 Clipboard-Button
    var imgBtn = document.createElement("div");
    imgBtn.id = "wandalfImgBtn";
    imgBtn.title = "Screenshot aus Zwischenablage einfügen";
    imgBtn.textContent = "📎";

    imgBtn.addEventListener("click", function(e) {
      e.stopPropagation();
      if (_pendingImg) {
        _pendingImg = null;
        imgBtn.classList.remove("has-img");
        imgBtn.title = "Screenshot aus Zwischenablage einfügen";
        var b = document.getElementById("wandalfBubble");
        if (b) b.textContent = "Bild entfernt.";
        return;
      }
      navigator.clipboard.read().then(function(items) {
        for (var i = 0; i < items.length; i++) {
          var imgType = items[i].types.find(function(t){ return t.startsWith("image/"); });
          if (imgType) {
            items[i].getType(imgType).then(function(blob) {
              var reader = new FileReader();
              reader.onload = function(ev) {
                var base64 = ev.target.result.split(",")[1];
                _pendingImg = { base64: base64, mimeType: imgType };
                imgBtn.classList.add("has-img");
                imgBtn.title = "Bild bereit – nochmal klicken zum Entfernen";
                var b = document.getElementById("wandalfBubble");
                if (b) b.textContent = "Screenshot bereit. Frag mich was dazu.";
              };
              reader.readAsDataURL(blob);
            });
            return;
          }
        }
        var b = document.getElementById("wandalfBubble");
        if (b) b.textContent = "Kein Bild in der Zwischenablage.";
      }).catch(function() {
        var b = document.getElementById("wandalfBubble");
        if (b) b.textContent = "Clipboard-Zugriff verweigert. Seite neu laden?";
      });
    });

    var sendBtn = document.createElement("div");
    sendBtn.style.cssText = "background:rgba(0,255,200,0.15);border:1px solid rgba(0,255,200,0.3);border-radius:6px;color:#00ffc8;font-size:9px;padding:3px 7px;cursor:pointer;pointer-events:auto;white-space:nowrap;font-family:'JetBrains Mono',monospace;";
    sendBtn.textContent = "→";

    chatWrap.appendChild(input);
    chatWrap.appendChild(imgBtn);
    chatWrap.appendChild(sendBtn);

    // Insert before bubble in root
    var bubble = document.getElementById("wandalfBubble");
    if (bubble) root.insertBefore(chatWrap, bubble);
    else root.appendChild(chatWrap);

    setTimeout(function(){ input.focus(); }, 50);

    function _sendChat() {
      var msg = input.value.trim();
      if (!msg && !_pendingImg) return;
      var sendText = msg || "Was siehst du auf diesem Screenshot?";
      input.value = "";
      input.disabled = true;
      sendBtn.style.opacity = "0.4";
      sendBtn.textContent = "...";

      var bubble2 = document.getElementById("wandalfBubble");
      if (bubble2) { bubble2.style.opacity="0.5"; bubble2.textContent = "..."; }

      var imgSnapshot = _pendingImg;
      if (imgSnapshot) {
        // Bild-State sofort clearen
        _pendingImg = null;
        imgBtn.classList.remove("has-img");
        imgBtn.title = "Screenshot aus Zwischenablage einfügen";
      }

      chrome.storage.local.get("sapGPApiKey", function(d) {
        var apiKey = d.sapGPApiKey || "";
        if (!apiKey) {
          var b = document.getElementById("wandalfBubble");
          if (b) { b.style.opacity="1"; b.textContent = "Kein API Key. Im GP-Wizard hinterlegen."; }
          input.disabled = false;
          sendBtn.style.opacity = "1";
          sendBtn.textContent = "→";
          return;
        }

        function _handleReply(resp, isVision) {
          var reply = "Ich antworte nicht. Aus Prinzip.";
          if (resp && resp.ok && resp.data && resp.data.content && resp.data.content[0])
            reply = resp.data.content[0].text;
          else if (resp && !resp.ok)
            reply = "Fehler: " + (resp.error || "unbekannt");
          else if (!resp)
            reply = "Keine Antwort vom Service Worker. Extension neu laden?";
          // Vision-Antworten NICHT in History — sonst denkt Modell nächstes Mal es hat Bild gesehen
          if (!isVision) _chatHistory.push({ role: "assistant", content: reply });
          var b = document.getElementById("wandalfBubble");
          if (b) {
            b.style.opacity = "0";
            setTimeout(function(){
              b.textContent = reply;
              b.style.opacity = "1";
            }, 150);
          }
          input.disabled = false;
          sendBtn.style.opacity = "1";
          sendBtn.textContent = "→";
          input.focus();
        }

        if (imgSnapshot) {
          // Vision-Modus: einmaliger Call mit Bild, keine History-Mutation
          chrome.runtime.sendMessage({
            type: "sapGPVisionExtract",
            apiKey: apiKey,
            base64: imgSnapshot.base64,
            mimeType: imgSnapshot.mimeType,
            prompt: _buildWandalfPrompt() + "\n\nDer Benutzer fragt: " + sendText
          }, function(resp) { _handleReply(resp, true); });
        } else {
          // Normal-Modus: mit Kontext und History
          _chatHistory.push({ role: "user", content: sendText });
          if (_chatHistory.length > 10) _chatHistory = _chatHistory.slice(-10);

          chrome.runtime.sendMessage({
            type: "wandalfChat",
            apiKey: apiKey,
            system: _buildWandalfPrompt(),
            messages: _chatHistory
          }, function(resp) { _handleReply(resp, false); });
        }
      });
    }

    input.addEventListener("keydown", function(e){
      if (e.key === "Enter") _sendChat();
      if (e.key === "Escape") _closeChat();
    });
    sendBtn.addEventListener("click", _sendChat);
  }

  function _closeChat() {
    _chatOpen = false;
    var wrap = document.getElementById("wandalfChatWrap");
    if (wrap && wrap.parentNode) wrap.parentNode.removeChild(wrap);
  }

  function _ensureApiKey(cb) {
    chrome.storage.local.get("sapGPApiKey", function(d) {
      if (d.sapGPApiKey) { if (cb) cb(true); return; }
      var b = document.getElementById("wandalfBubble");
      if (b) b.textContent = "Kein API Key. Im GP-Wizard hinterlegen.";
      if (cb) cb(false);
    });
  }

  function _resetApiKey() {
    var b = document.getElementById("wandalfBubble");
    if (b) b.textContent = "Key im GP-Wizard eintragen. Ich warte.";
  }

  function _hide() {
    var root = document.getElementById("wandalfRoot");
    if (!root) return;
    try { localStorage.removeItem(WANDALF_KEY); } catch(e) {}
    root.style.opacity="0"; root.style.transform="translateY(30px)";
    setTimeout(function(){ if(root.parentNode) root.parentNode.removeChild(root); }, 500);
  }

  function _toggle() { if (_isVisible()) { _hide(); } else { _show(); } }

  // ── Konami: ↓↓↑↑←→←→ ──────────────────────────────────────
  var WANDALF_CODE = ["ArrowDown","ArrowDown","ArrowUp","ArrowUp","ArrowLeft","ArrowRight","ArrowLeft","ArrowRight"];
  var _wIdx = 0; var _wLastTime = 0;
  document.addEventListener("keydown", function(e){
    if (e.target && (e.target.tagName==="INPUT"||e.target.tagName==="TEXTAREA")) { _wIdx=0; return; }
    if (e.key === WANDALF_CODE[_wIdx]) {
      _wIdx++;
      if (_wIdx === WANDALF_CODE.length) {
        var now = Date.now();
        if (now - _wLastTime < 10000 && _isVisible()) { _showMiniWandalf(); }
        _wLastTime = now; _wIdx = 0; _toggle();
      }
    } else { _wIdx = (e.key===WANDALF_CODE[0]) ? 1 : 0; }
  }, true);

  // Persistenz — Lock sofort setzen damit parallele Scan-Events nicht durchkommen
  (function(){
    try {
      if (localStorage.getItem(WANDALF_KEY) === "1") {
        _setLock();
        setTimeout(function() {
          if (!_isVisible()) _show();
          else _clearLock();
        }, 1200);
      }
    } catch(e) {}
  })();


  // ── Scan-Event Sprüche ───────────────────────────────────────
  var OK_QUOTES = [
    "Kein Fehler. Ich überprüfe nochmal... Immer noch keiner. Ich weiss nicht was ich fühlen soll.",
    "Perfekter Scan. Notiere mir das Datum. Das passiert selten.",
    "100% OK. Kurz dachte ich mein Scanner ist kaputt. Ist er nicht. Du bist gut.",
    "Tadellos. Fast so gut wie ich es gemacht hätte. Fast.",
    "Fehlerfreiheit. Ich hatte das beinahe vergessen wie das aussieht.",
    "Kein einziger Fehler. Ich bin ehrlich gesagt etwas arbeitslos gerade.",
    "Sauber. Was machst du hier eigentlich? Du brauchst mich nicht.",
    "Perfekt. Ich gönne dir diesen Moment. Kurz.",
    "Alles korrekt. Ich hatte einen Wutausbruch vorbereitet. Für die Katz.",
    "Ein weiterer fehlerfreier Scan. Die Legende wächst. Mein Ego schrumpft.",
    "Alle Regeln erfüllt. Wandalf ist beeindruckt. Das sage ich nicht oft.",
    "Keine Abweichungen. Ich bin sprachlos. Das ist selten.",
    "Makellos. Du hast heute meinen Respekt verdient. Für heute.",
  ];
  var ERROR_QUOTES_1 = [
    "Ein Fehler. Schon mal schlechter angefangen. Nicht viel.",
    "Ein Fehler. Behebbar. Knapp.",
    "Einer. Das ist fast nichts. Fast.",
  ];
  var ERROR_QUOTES_FEW = [
    "Ach du meine Güte. {n} Abweichungen. Ich fange an persönlich beleidigt zu sein.",
    "{n} Fehler. Ich atme tief durch. Du auch bitte.",
    "{n} Abweichungen. Nicht ideal. Nicht katastrophal. Irgendwo dazwischen.",
    "Schau dir das an. {n} Probleme. Ich hab's kommen sehen.",
    "{n} Fehler. Ich sage nichts. Ich sage VIEL nichts.",
  ];
  var ERROR_QUOTES_MANY = [
    "{n} Abweichungen?! Ich bin ein Zauberer, kein Wunderheiler.",
    "OH. {n} Fehler. Das ist... das ist schon eine Leistung.",
    "{n} Abweichungen. Ich muss mich kurz setzen. Figurativ.",
    "Wandalf sieht {n} Fehler und fragt sich was heute schiefgelaufen ist.",
    "{n}. Oder mehr. Ich habe aufgehört zu zählen. Das ist kein gutes Zeichen.",
    "Mit {n} Fehlern hättest du heute Feierabend machen sollen.",
    "{n} Abweichungen. Das Testsystem ruft. Geh zurück.",
  ];

  function _scanQuote(pool, n) {
    var q = pool[Math.floor(Math.random() * pool.length)];
    return q.replace(/\{n\}/g, n);
  }

  function _onScanOk() {
    _S.totalScans++; _S.totalClean++;
    _addCombo(); _clearCurse(); _pushMood("proud"); _addXP(10);
    _progressQuest("scan"); _progressQuest("clean");
    _resolveBet(0);
    _checkAchievements();
    if (_activeBoss) { _damageBoss(10); return; }
    _checkReputationChange();
    var q = _scanQuote(OK_QUOTES, 0);
    _showBubble(q, _animConfetti);
    setTimeout(_showDeepAnalysisBtn, 800);
  }

  function _onScanErrors(errCount, warnCount) {
    var n = errCount + warnCount;
    _S.totalScans++; _addCurse(); _breakCombo(); _pushMood("grumpy"); _addXP(3);
    _progressQuest("scan");
    _resolveBet(n);
    _checkReputationChange();
    _saveState();
    var pool, animFn;
    if (n === 1)      { pool = ERROR_QUOTES_1;    animFn = _animHeadShake; }
    else if (n <= 4)  { pool = ERROR_QUOTES_FEW;  animFn = _animShake; }
    else              { pool = ERROR_QUOTES_MANY; animFn = _animRage; }
    var q = _scanQuote(pool, n);
    _showBubble(q, animFn);
    setTimeout(_showDeepAnalysisBtn, 800);
  }

  function _showDeepAnalysisBtn() {
    var root = document.getElementById("wandalfRoot");
    if (!root) return;
    if (document.getElementById("wandalfDeepBtn")) return; // schon da
    var btn = document.createElement("button");
    btn.id = "wandalfDeepBtn";
    btn.textContent = "🔍 KI-Tiefenanalyse";
    btn.style.cssText = [
      "display:block", "margin:6px 0 0 auto",
      "padding:5px 12px", "font-size:11px",
      "font-family:'JetBrains Mono',monospace",
      "background:#0a1628", "color:#00ffc8",
      "border:1px solid rgba(0,255,200,0.5)",
      "border-radius:8px", "cursor:pointer",
      "pointer-events:auto", "transition:opacity 0.2s",
      "letter-spacing:0.04em"
    ].join(";");
    btn.addEventListener("mouseenter", function() { btn.style.background = "#0f2240"; });
    btn.addEventListener("mouseleave", function() { btn.style.background = "#0a1628"; });
    btn.addEventListener("click", function() {
      btn.remove();
      _runDeepAnalysis();
    });
    // Unter der Sprechblase einfügen
    var bubble = document.getElementById("wandalfBubble");
    if (bubble && bubble.parentNode) {
      bubble.parentNode.insertBefore(btn, bubble.nextSibling);
    } else {
      root.appendChild(btn);
    }
  }

  function _runDeepAnalysis() {
    var bubble = document.getElementById("wandalfBubble");
    if (bubble) { bubble.style.opacity = "0.5"; bubble.textContent = "Analysiere... 🧙"; }

    chrome.storage.local.get("sapGPApiKey", function(d) {
      var apiKey = d.sapGPApiKey || "";
      if (!apiKey) {
        if (bubble) { bubble.style.opacity = "1"; bubble.textContent = "Kein API Key. Im GP-Wizard hinterlegen."; }
        return;
      }

      var systemPrompt = _buildWandalfPrompt();
      var userMsg = "Führe eine Tiefenanalyse der REGELVERLETZUNGEN durch. "
        + "Erkläre NUR die Fehler die im Abschnitt REGELVERLETZUNGEN aufgelistet sind — was sie bedeuten, warum sie problematisch sind, und was konkret zu tun ist. "
        + "Ziehe KEINE eigenen Schlüsse aus den Feldwerten. Erfinde keine zusätzlichen Fehler. "
        + "Wenn keine Regelverletzungen vorhanden: kurz bestätigen dass alles korrekt ist. "
        + "Kein Markdown, keine Sternchen, normaler Text.";

      chrome.runtime.sendMessage({
        type: "wandalfChat",
        apiKey: apiKey,
        system: systemPrompt,
        messages: [{ role: "user", content: userMsg }]
      }, function(resp) {
        var reply = "Analyse fehlgeschlagen. Typisch.";
        if (resp && resp.ok && resp.data && resp.data.content && resp.data.content[0])
          reply = resp.data.content[0].text;
        else if (resp && !resp.ok)
          reply = "Fehler: " + (resp.error || "unbekannt");
        if (bubble) {
          bubble.style.opacity = "0";
          setTimeout(function() {
            bubble.textContent = reply;
            bubble.style.opacity = "1";
          }, 200);
        }
        // History nicht vergiften — Tiefenanalyse ist einmalig
      });
    });
  }

  function _onGPCreated() {
    _S.totalGP++; _pushMood("happy"); _addXP(25);
    _progressQuest("gp"); _checkAchievements(); _saveState();
    if (_activeBoss) { _damageBoss(15); return; }
    var GP_QUOTES = [
      "GP angelegt. Ich bin... nicht unzufrieden.",
      "Neuer Geschäftspartner. Willkommen in der Datenwelt.",
      "GP erstellt. Wandalf nickt. Einmal.",
      "Wieder ein GP. Die Liste wächst. Gut.",
      "FLVN01 abgeschlossen. Sauber.",
    ];
    _showBubble(GP_QUOTES[Math.floor(Math.random()*GP_QUOTES.length)], _animConfetti);
  }


  // ============================================================
  // BOSS-FIGHT ENGINE
  // ============================================================

  var BOSSES = [
    {
      id:      "pflichtfeld_drache",
      name:    "Leerer-Pflichtfeld-Drache",
      emoji:   "🐉",
      hp:      30,
      trigger: "curse5",
      color:   "#ff4466",
      glowColor: "rgba(255,60,80,0.7)",
      spawnMsg:  "EIN DRACHE. Natürlich. MSTAE leer. MSTAV leer. Er fühlt sich wohl hier.",
      hitMsgs: [
        "Der Drache taumelt. Guter Scan.",
        "Treffer. Er mag keine sauberen Daten.",
        "Der Pflichtfeld-Drache leidet. Weiter so.",
        "Er schreit. Das ist Fortschritt.",
      ],
      curseMsgs: [
        "Der Drache flucht dich. -5 XP. Das war vorhersehbar.",
        "Angriff des Drachen. Deine Felder leiden.",
        "Der Drache atmet Fehlercodes. Typisch.",
      ],
      defeatMsg: "DRACHE BESIEGT. Die Pflichtfelder sind wieder sicher. Vorerst.",
      xpReward:  50,
      item:      { name: "Drachenschuppe", emoji: "🐉", bonus: "Nächster Fehler-Scan: +10 XP" },
    },
    {
      id:      "daten_lich",
      name:    "Der Daten-Lich",
      emoji:   "💀",
      hp:      50,
      trigger: "errors10day",
      color:   "#bf80ff",
      glowColor: "rgba(150,60,255,0.7)",
      spawnMsg:  "DER DATEN-LICH. Ich kenne ihn. Er existiert seit Go-Live 2008. Niemand hat ihn je besiegt. Ich meine das ernst.",
      hitMsgs: [
        "Der Lich fühlt es. Gut.",
        "Saubere Daten sind sein Kryptonit.",
        "Er schwächt sich ab. Halt durch.",
        "Der Lich verliert Macht. Scannen.",
      ],
      curseMsgs: [
        "Der Lich stiehlt XP aus deiner Seele. -8 XP.",
        "Nekromantischer Datenfehler. Irgendein Feld wurde rückgängig gemacht.",
        "Der Lich flüstert: 'Deine Stammdaten waren nie sauber.' Lüge. Meistens.",
      ],
      defeatMsg: "DER DATEN-LICH IST GEFALLEN. 2008 bis heute. Endlich. ICH BIN GERÜHRT. Fast.",
      xpReward:  100,
      item:      { name: "Lich-Kristall", emoji: "💎", bonus: "Skill-XP dauerhaft +10%" },
    },
    {
      id:      "transport_teufel",
      name:    "Der Transport-Teufel",
      emoji:   "🔥",
      hp:      80,
      trigger: "combo0_3times",
      color:   "#f97316",
      glowColor: "rgba(255,100,20,0.7)",
      spawnMsg:  "DER TRANSPORT-TEUFEL. Er will deinen nächsten Transport direkt in Produktion schicken. Kämpf oder stirb.",
      hitMsgs: [
        "Der Teufel retreat. Guter GP.",
        "Er hasst saubere Geschäftspartner.",
        "Treffer. Der Transport ist noch sicher.",
        "Weiter kämpfen. Er gibt nicht auf.",
      ],
      curseMsgs: [
        "Der Teufel sabotiert einen Transport. -10 XP.",
        "Feuer. Überall. Der Combo-Zähler sinkt.",
        "Er lacht. Das ärgert mich. Kämpf weiter.",
      ],
      defeatMsg: "TRANSPORT-TEUFEL BESIEGT. Deine Transporte sind sicher. Bis zum nächsten Release.",
      xpReward:  150,
      item:      { name: "Teufels-Transportschein", emoji: "📜", bonus: "Nächster GP: +25 XP" },
    },
  ];

  var _activeBoss  = null;   // aktueller Boss { def, hp, curseTimer }
  var _bossErrDay  = 0;      // errors heute gezählt
  var _bossComboBreaks = 0;  // combo-breaks heute

  function _spawnBoss(bossId) {
    if (_activeBoss) return; // schon einer aktiv
    var def = BOSSES.filter(function(b){ return b.id === bossId; })[0];
    if (!def) return;
    _activeBoss = { def: def, hp: def.hp, maxHp: def.hp };
    _saveState();
    _showBubble(def.spawnMsg, _animRage);
    setTimeout(function(){ _renderBoss(); }, 1500);
    // Curse-Timer: alle 30s greift Boss an
    _activeBoss.curseTimer = setInterval(function(){
      if (!_activeBoss) return;
      var msg = def.curseMsgs[Math.floor(Math.random()*def.curseMsgs.length)];
      var xpLoss = def.id === "daten_lich" ? 8 : (def.id === "transport_teufel" ? 10 : 5);
      _S.xp = Math.max(0, _S.xp - xpLoss);
      if (def.id === "transport_teufel") { _S.combo = 0; _updateHUD(); }
      _saveState(); _updateHUD(); _updateBossHP();
      _showBubble(msg, _animShake);
    }, 30000);
  }

  function _damageBoss(dmg) {
    if (!_activeBoss) return;
    var combo_mult = _S.combo > 2 ? 1 + Math.min(_S.combo * 0.15, 1.5) : 1;
    dmg = Math.round(dmg * combo_mult);
    _activeBoss.hp -= dmg;
    var msg = _activeBoss.def.hitMsgs[Math.floor(Math.random()*_activeBoss.def.hitMsgs.length)];
    _showBubble(msg + " (" + dmg + " Schaden)", null);
    if (_activeBoss.hp <= 0) {
      _activeBoss.hp = 0;
      _updateBossHP();
      setTimeout(_defeatBoss, 600);
    } else {
      _updateBossHP();
    }
  }

  function _defeatBoss() {
    if (!_activeBoss) return;
    var def = _activeBoss.def;
    clearInterval(_activeBoss.curseTimer);
    _activeBoss = null;
    // XP reward
    _addXP(def.xpReward);
    // Achievement
    _S.achievements.push("boss_" + def.id);
    // Item
    _S.inventory = _S.inventory || [];
    _S.inventory.push({ name: def.item.name, emoji: def.item.emoji, bonus: def.item.bonus, ts: Date.now() });
    _saveState();
    // Remove boss panel
    var bp = document.getElementById("wandalfBossPanel");
    if (bp) {
      bp.style.opacity = "0"; bp.style.transform = "scale(0.8)";
      setTimeout(function(){ if(bp.parentNode) bp.parentNode.removeChild(bp); }, 500);
    }
    setTimeout(function(){ _showBubble(def.defeatMsg + " (+" + def.xpReward + " XP / Item: " + def.item.emoji + " " + def.item.name + ")", _animConfetti); }, 300);
  }

  function _renderBoss() {
    if (!_activeBoss) return;
    if (document.getElementById("wandalfBossPanel")) return;
    var def = _activeBoss.def;

    var panel = document.createElement("div");
    panel.id = "wandalfBossPanel";
    panel.style.cssText = [
      "position:fixed","bottom:110px","right:18px","z-index:2147483644",
      "background:#0a0f1e","border:1.5px solid " + def.color,
      "border-radius:12px","padding:10px 14px","min-width:180px",
      "font-family:'JetBrains Mono','Courier New',monospace",
      "font-size:10px","color:#c8f5ed","line-height:1.6",
      "box-shadow:0 0 20px " + def.glowColor,
      "transition:opacity 0.4s,transform 0.4s",
      "opacity:0","transform:scale(0.85)"
    ].join(";");

    // Boss name row
    var nameRow = document.createElement("div");
    nameRow.style.cssText = "display:flex;align-items:center;gap:6px;margin-bottom:6px;";
    var bossEmoji = document.createElement("span");
    bossEmoji.style.cssText = "font-size:20px;animation:wandalfBossFloat 2s ease-in-out infinite;display:inline-block;";
    bossEmoji.textContent = def.emoji;
    var bossName = document.createElement("span");
    bossName.style.cssText = "font-size:10px;font-weight:bold;color:" + def.color + ";";
    bossName.textContent = def.name;
    nameRow.appendChild(bossEmoji); nameRow.appendChild(bossName);

    // HP label
    var hpLabel = document.createElement("div");
    hpLabel.id = "wandalfBossHPLabel";
    hpLabel.style.cssText = "font-size:9px;color:#94a3b8;margin-bottom:3px;";
    hpLabel.textContent = "HP: " + _activeBoss.hp + " / " + _activeBoss.maxHp;

    // HP bar track
    var hpTrack = document.createElement("div");
    hpTrack.style.cssText = "width:100%;height:8px;background:rgba(255,255,255,0.08);border-radius:4px;overflow:hidden;margin-bottom:8px;";
    var hpBar = document.createElement("div");
    hpBar.id = "wandalfBossHPBar";
    hpBar.style.cssText = "height:100%;width:100%;background:" + def.color + ";border-radius:4px;transition:width 0.4s ease;box-shadow:0 0 8px " + def.color + ";";
    hpTrack.appendChild(hpBar);

    // Hint
    var hint = document.createElement("div");
    hint.style.cssText = "font-size:9px;color:#334155;";
    hint.textContent = "Saubere Scans = Schaden";

    panel.appendChild(nameRow);
    panel.appendChild(hpLabel);
    panel.appendChild(hpTrack);
    panel.appendChild(hint);
    document.body.appendChild(panel);

    // CSS animation for float
    if (!document.getElementById("wandalfBossStyles")) {
      var s = document.createElement("style");
      s.id = "wandalfBossStyles";
      s.textContent = "@keyframes wandalfBossFloat { 0%,100%{transform:translateY(0) rotate(-5deg)} 50%{transform:translateY(-4px) rotate(5deg)} }";
      document.head.appendChild(s);
    }

    // Fade in
    setTimeout(function(){ panel.style.opacity="1"; panel.style.transform="scale(1)"; }, 50);
  }

  function _updateBossHP() {
    if (!_activeBoss) return;
    var lbl = document.getElementById("wandalfBossHPLabel");
    var bar = document.getElementById("wandalfBossHPBar");
    if (lbl) lbl.textContent = "HP: " + Math.max(0,_activeBoss.hp) + " / " + _activeBoss.maxHp;
    if (bar) bar.style.width = Math.max(0, (_activeBoss.hp / _activeBoss.maxHp * 100)) + "%";
  }

  function _checkBossTriggers() {
    if (_activeBoss) return;
    // Trigger 1: curse >= 5 → Pflichtfeld-Drache
    if (_S.curse >= 5) { setTimeout(function(){ _spawnBoss("pflichtfeld_drache"); }, 1000); return; }
    // Trigger 2: 10+ errors today → Daten-Lich
    if (_bossErrDay >= 10) { setTimeout(function(){ _spawnBoss("daten_lich"); }, 1000); _bossErrDay = 0; return; }
    // Trigger 3: 3 combo-breaks → Transport-Teufel
    if (_bossComboBreaks >= 3) { setTimeout(function(){ _spawnBoss("transport_teufel"); }, 1000); _bossComboBreaks = 0; }
  }



  // ============================================================
  // IDLE ANIMATION
  // ============================================================
  var _lastInteraction = Date.now();
  var _idleState = "awake"; // awake | drowsy | asleep
  var _idleTimer = null;
  var _zzzEl = null;

  function _touchInteraction() {
    _lastInteraction = Date.now();
    if (_idleState !== "awake") {
      _idleState = "awake";
      _clearIdle();
      var WAKE = [
        "Hm? Was? Ich war nicht am schlafen. Ich habe nachgedacht.",
        "Oh. Du bist noch da. Ich dachte du bist gegangen.",
        "Aufgewacht. Ich meine: ich war wach. Die ganze Zeit.",
        "Ja ja, ich bin dabei. War nur kurz... weg.",
        "ZZZ– ich meine: was kann ich für dich tun.",
      ];
      setTimeout(function(){ _showBubble(WAKE[Math.floor(Math.random()*WAKE.length)], _animShake); }, 300);
    }
  }

  function _clearIdle() {
    if (_zzzEl && _zzzEl.parentNode) _zzzEl.parentNode.removeChild(_zzzEl);
    _zzzEl = null;
    var fig = document.getElementById("wandalfFig");
    var head = document.getElementById("wandalfHead");
    if (fig) fig.style.animation = "";
    if (head) head.style.transform = "";
  }

  function _doIdleCheck() {
    if (!_isVisible()) return;
    var elapsed = Date.now() - _lastInteraction;
    var fig = document.getElementById("wandalfFig");
    var head = document.getElementById("wandalfHead");

    if (elapsed > 300000 && _idleState !== "asleep") { // 5min
      _idleState = "asleep";
      if (head) { head.style.transition = "transform 1s"; head.style.transform = "rotate(25deg) translateY(4px)"; head.style.transformOrigin = "28px 34px"; }
      if (fig)  { fig.style.animation = "wandalfSleep 4s ease-in-out infinite"; }
      _showZzz();
      _showBubble("Zzz... Pflichtfelder... Zzz... MSTAE... Zzz...", null);
    } else if (elapsed > 120000 && _idleState === "awake") { // 2min
      _idleState = "drowsy";
      if (head) { head.style.transition = "transform 2s"; head.style.transform = "rotate(12deg) translateY(2px)"; head.style.transformOrigin = "28px 34px"; }
      _showBubble("Ich warte. Ich bin gut im Warten. Sehr gut.", null);
    }
  }

  function _showZzz() {
    if (_zzzEl) return;
    var fig = document.getElementById("wandalfFig");
    if (!fig) return;
    var r = fig.getBoundingClientRect();
    _zzzEl = document.createElement("div");
    _zzzEl.style.cssText = [
      "position:fixed",
      "left:" + (r.right - 10) + "px",
      "top:" + (r.top - 10) + "px",
      "z-index:2147483647",
      "font-size:11px",
      "color:#94a3b8",
      "pointer-events:none",
      "animation:wandalfZzz 2s ease-in-out infinite",
      "font-family:'JetBrains Mono',monospace"
    ].join(";");
    _zzzEl.textContent = "Zzz";
    document.body.appendChild(_zzzEl);

    // CSS for idle animations
    if (!document.getElementById("wandalfIdleStyles")) {
      var s = document.createElement("style");
      s.id = "wandalfIdleStyles";
      s.textContent = [
        "@keyframes wandalfSleep { 0%,100%{transform:translateY(0)} 50%{transform:translateY(3px)} }",
        "@keyframes wandalfZzz { 0%{opacity:0;transform:translate(0,0) scale(0.7)} 30%{opacity:1} 100%{opacity:0;transform:translate(12px,-16px) scale(1.2)} }",
      ].join("\n");
      document.head.appendChild(s);
    }
  }

  _idleTimer = setInterval(_doIdleCheck, 15000);

  // ============================================================
  // NEGATIVER RUF + SPITZNAMEN
  // ============================================================
  var NICKNAMES = {
    neutral: [
      "Datenpfleger", "Feldmensch", "SAP-Nutzer", "Scankraft", "Stammdatenheld",
      "Pflichtfeldwächter", "Materialmeister", "Datenpunkt", "Feldwart", "Scanbeauftragter",
    ],
    fragwuerdig: [
      "Der Feldverwüster", "Fehlersammler", "Datenpannenhelfer", "Pflichtfeldignorant",
      "Feld-Vergesslicher", "Der Ungenaue", "Abweichungsfreund", "Regelbieger",
      "Validierungsflüsterer", "Gelegenheitspfleger", "Halbherzige Eingabe",
      "Cursed Input", "Fehlermagnet light", "Datenschludriger",
    ],
    problematisch: [
      "Der Feldverwüster", "Stammdaten-Schreck", "Fehlererzeuger", "Der Fluchbeladene",
      "Pflichtfeldfeind", "Qualitätsbremse", "Datensaboteur light", "Validierungsalptraum",
      "Der Beharrliche Fehler", "Dauerfluchträger", "SAP-Schreckgespenst",
      "Abweichungskönig", "Regelbrecher", "Fehlerproduzent",
      "Der Unverbesserliche", "Datenchaos-Agent", "Pflichtfeldphobiker",
    ],
    beruechtigt: [
      "Fürst der Leeren Felder", "Datenvandal", "Der Gefürchtete",
      "Stammdaten-Terrorrist", "Fluch des Systems", "Der Ewige Fehler",
      "Legenden-Fehler", "MSTAE-Alptraum", "Buchungskreis-Brecher",
      "Der Unaufhaltsame", "SAP-Endgegner", "Fehler-Overlord",
      "Datenapokalypse", "Der Unverbesserliche Verwüster",
      "Pflichtfeld-Nemesis", "Qualitäts-Nemesis", "Systemchaos-König",
      "Der Flucherfüllte", "Validierungsfeind Nr.1",
    ],
    legendaer: [
      "Der Legendäre Feldverwüster", "Chaos-Magier der Datenwelt",
      "Der dessen Name nicht im System steht", "Endgegner aller MDM-Teams",
      "Der Unsterbliche Fehler", "SAP-Apokalypse", "Datenwelt-Zerstörer",
      "Der der Validierung trotzte", "Pflichtfeld-Diablo",
      "Erzdatenvandal", "Der Fluch des Go-Lives",
      "Legende des schlechten Scans", "MDM-Albtraum aller Albträume",
      "Der Unfassbare Datenchaot", "Ewiger Feind der Qualität",
      "Wandalfs persönlicher Albtraum", "Der der Regeln nie kannte",
      "Datenverwüster der ersten Stunde",
    ],
  };

  function _getReputation() {
    if (_S.totalScans < 5) return "neutral";
    var errorRate = (_S.totalScans - _S.totalClean) / _S.totalScans;
    if (errorRate < 0.2)  return "neutral";
    if (errorRate < 0.4)  return "fragwuerdig";
    if (errorRate < 0.6)  return "problematisch";
    if (errorRate < 0.8)  return "beruechtigt";
    return "legendaer";
  }

  function _getNickname() {
    var rep = _getReputation();
    var pool = NICKNAMES[rep];
    // Stabil pro Tag (nicht bei jedem Aufruf wechseln)
    var seed = new Date().toDateString().split("").reduce(function(a,c){ return a+c.charCodeAt(0); }, 0);
    return pool[seed % pool.length];
  }

  function _checkReputationChange() {
    var rep = _getReputation();
    var lastRep = _S.lastRep || "neutral";
    if (rep !== lastRep && _S.totalScans > 5) {
      _S.lastRep = rep;
      _saveState();
      var REP_MSGS = {
        fragwuerdig:    "Deine Fehlerrate steigt. Ich nenne dich jetzt: '" + _getNickname() + "'. Freundlich gemeint.",
        problematisch:  "'" + _getNickname() + "'. So heisst du jetzt. Ich habe es offiziell gemacht.",
        beruechtigt:    "Ruf: Berüchtigt. Titel: '" + _getNickname() + "'. Ich schäme mich für dich. Ein bisschen.",
        legendaer:      "LEGENDÄR SCHLECHT. '" + _getNickname() + "'. Ich werde davon erzählen. Als Warnung.",
        neutral:        "Deine Fehlerrate sinkt. Ich ziehe den Titel zurück. Diesmal.",
      };
      if (REP_MSGS[rep]) setTimeout(function(){ _showBubble(REP_MSGS[rep], _animHeadShake); }, 1000);
    }
  }

  // ============================================================
  // WANDALF PROFIL PANEL
  // ============================================================
  var RANG_STUFEN = [
    { min:0,   title:"Datenlehrling",       emoji:"📚" },
    { min:3,   title:"Feldbediener",        emoji:"🖊️" },
    { min:5,   title:"Stammdaten-Schüler",  emoji:"📋" },
    { min:8,   title:"Pflichtfeld-Wächter", emoji:"🛡️" },
    { min:10,  title:"Scan-Veteran",        emoji:"⚔️" },
    { min:12,  title:"Datenpflege-Ritter",  emoji:"🏅" },
    { min:15,  title:"MDM-Meister",         emoji:"🎓" },
    { min:18,  title:"Stammdaten-Magier",   emoji:"🔮" },
    { min:20,  title:"Wandalf-Gefährte",    emoji:"🧙" },
  ];

  function _getRang() {
    var r = RANG_STUFEN[0];
    RANG_STUFEN.forEach(function(s){ if (_S.lvl >= s.min) r = s; });
    if (_S.prestige > 0) return { title:"Wandalf der Weisse", emoji:"✨" };
    return r;
  }

  function _showProfilePanel() {
    var existing = document.getElementById("wandalfProfile");
    if (existing) { existing.parentNode.removeChild(existing); return; }

    var rang = _getRang();
    var nick = _getNickname();
    var rep  = _getReputation();
    var bossKills = (_S.achievements||[]).filter(function(a){ return a.indexOf("boss_")===0; }).length;
    var cleanPct = _S.totalScans > 0 ? Math.round((_S.totalClean/_S.totalScans)*100) : 0;

    var panel = document.createElement("div");
    panel.id = "wandalfProfile";
    panel.style.cssText = [
      "position:fixed","bottom:110px","right:90px","z-index:2147483646",
      "background:linear-gradient(160deg,#0a1628,#0d1f35)",
      "border:1.5px solid rgba(0,255,200,0.4)",
      "border-radius:14px","padding:16px 18px","min-width:230px",
      "font-family:'JetBrains Mono','Courier New',monospace",
      "font-size:10px","color:#c8f5ed","line-height:1.8",
      "box-shadow:0 0 30px rgba(0,255,200,0.15)",
      "transition:opacity 0.3s","opacity:0"
    ].join(";");

    var REP_COLORS = { neutral:"#00ffc8", fragwuerdig:"#fbbf24", problematisch:"#f97316", beruechtigt:"#f43f5e", legendaer:"#c084fc" };
    var repColor = REP_COLORS[rep] || "#00ffc8";

    panel.innerHTML = [
      '<div style="font-size:13px;font-weight:bold;color:#00ffc8;margin-bottom:10px;border-bottom:1px solid rgba(0,255,200,0.15);padding-bottom:8px;">',
        rang.emoji + ' ' + rang.title,
      '</div>',
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;">',
        '<span style="color:#4a9a8a;">Level</span><span>' + _S.lvl + (_S.prestige>0?' <span style="color:#ffd700">★P'+_S.prestige+'</span>':'') + '</span>',
        '<span style="color:#4a9a8a;">XP</span><span>' + _S.xp + '</span>',
        '<span style="color:#4a9a8a;">Combo-Rekord</span><span>' + _S.highCombo + '×</span>',
        '<span style="color:#4a9a8a;">Streak</span><span>' + _S.streak + ' Tage</span>',
        '<span style="color:#4a9a8a;">Scans</span><span>' + _S.totalScans + '</span>',
        '<span style="color:#4a9a8a;">Clean-Rate</span><span>' + cleanPct + '%</span>',
        '<span style="color:#4a9a8a;">GPs</span><span>' + _S.totalGP + '</span>',
        '<span style="color:#4a9a8a;">Boss-Kills</span><span>' + bossKills + '</span>',
        '<span style="color:#4a9a8a;">Achievements</span><span>' + (_S.achievements||[]).length + '</span>',
        '<span style="color:#4a9a8a;">Items</span><span>' + ((_S.inventory||[]).length) + '</span>',
      '</div>',
      '<div style="margin-top:10px;padding-top:8px;border-top:1px solid rgba(0,255,200,0.1);">',
        '<span style="color:#4a9a8a;">Stimmung</span> ' + (MOOD_ICONS[_currentMood()]||'😐'),
        '<br><span style="color:#4a9a8a;">Ruf</span> <span style="color:'+repColor+';">' + rep.charAt(0).toUpperCase()+rep.slice(1) + '</span>',
        '<br><span style="color:#4a9a8a;">Spitzname</span> <span style="color:'+repColor+';font-style:italic;">"' + nick + '"</span>',
      '</div>',
      (_S.inventory && _S.inventory.length ? [
        '<div style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(0,255,200,0.1);color:#4a9a8a;">Items:</div>',
        '<div>' + _S.inventory.map(function(i){ return '<span title="'+i.bonus+'">'+i.emoji+' '+i.name+'</span>'; }).join(' · ') + '</div>'
      ].join('') : ''),
    ].join('');

    document.body.appendChild(panel);
    setTimeout(function(){ panel.style.opacity="1"; }, 30);

    // Close on outside click
    setTimeout(function(){
      document.addEventListener("click", function _closeProf(e){
        if (!panel.contains(e.target)) {
          panel.style.opacity="0";
          setTimeout(function(){ if(panel.parentNode) panel.parentNode.removeChild(panel); }, 300);
          document.removeEventListener("click", _closeProf);
        }
      });
    }, 100);
  }

  // ============================================================
  // GEHEIMSPRUCH
  // ============================================================
  var _secretBuffer = "";
  var _secretUsedToday = "";

  document.addEventListener("keypress", function(e) {
    if (!e.target || (e.target.tagName !== "INPUT" && e.target.tagName !== "TEXTAREA")) { _secretBuffer = ""; return; }
    _secretBuffer += e.key.toLowerCase();
    if (_secretBuffer.length > 10) _secretBuffer = _secretBuffer.slice(-10);
    if (_secretBuffer.endsWith("wandalf")) {
      var today = new Date().toDateString();
      _secretBuffer = "";
      var SECRET_MSGS = [
        "Du hast meinen Namen gerufen. Ich erscheine. Das war Magie. Oder JavaScript.",
        "W-A-N-D-A-L-F. Du weisst wie man mich beschwört. Ich bin nicht sicher ob das gut ist.",
        "Geheimspruch erkannt. +50 XP. Ich sage das nur einmal.",
        "Du hast meinen wahren Namen getippt. Wir teilen jetzt ein Geheimnis. Und 50 XP.",
        "Das war der Geheimcode. Gut gemacht. Unnötig. Aber gut gemacht.",
        "Wandalf erscheint. Wie immer wenn er gerufen wird. Ungebeten aber pünktlich.",
        "Du weisst zu viel. +50 XP als Schweigegeld.",
        "Der Geheimspruch funktioniert. Wie alles in dieser Extension: unerwartet.",
      ];
      var msg = SECRET_MSGS[Math.floor(Math.random()*SECRET_MSGS.length)];
      if (_secretUsedToday !== today) {
        _secretUsedToday = today;
        _addXP(50);
        msg += " (+50 XP – einmal täglich)";
      } else {
        msg = "Schon heute benutzt. Keine XP. Aber ich erscheine trotzdem.";
      }
      _show();
      setTimeout(function(){ _showBubble(msg, _animConfetti); }, 600);
    }
  }, true);


  window.Wandalf = {
    show: _show, hide: _hide, toggle: _toggle,
    quote: _nextQuote,
    onScanOk: _onScanOk,
    onScanErrors: _onScanErrors,
    onGPCreated: _onGPCreated,
    getState: function(){ return _S; },
    openDiary: _showDiaryPanel,
    openQuests: _showQuestPanel,
    openProfile: _showProfilePanel,
    getBoss: function(){ return _activeBoss; },
    getNickname: _getNickname,
    getRang: _getRang,
  };

})();