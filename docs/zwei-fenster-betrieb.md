# Zwei-Fenster-Betrieb

Im Schichtmenü steht „Zwei-Fenster-Betrieb“ als Umschalter. Der Klick öffnet das zweite Fenster direkt, damit Browser den Aufruf als Benutzeraktion erkennen. Bei blockiertem Fenster bleibt die aktuelle Ansicht stehen und zeigt einen Hinweis.

- Hauptfenster: Einsätze links über die volle Höhe, Telefon und Funk rechts übereinander. Das Schichtmenü und die Disposition bleiben hier erreichbar.
- Zweites Fenster: Karte über zwei Drittel, Fahrzeugliste über ein Drittel der Breite.
- Die Hauptseite verwaltet Schicht, Spieluhr, Funk und Serververbindung. Das zweite Fenster verwendet dieselben Live-Daten und sendet Bedienaktionen an das Hauptfenster. Es reserviert keinen weiteren Spielplatz.
- Beim Ausschalten, manuellen Schließen des zweiten Fensters oder Schichtende wird die Ein-Fenster-Ansicht wiederhergestellt. Beim Wiedereinsetzen der Karte wird ihre Größe neu berechnet.
- Vor Freigabe Browser und Electron getrennt prüfen. Dazu gehören Kartenauswahl, Fahrzeugdetails, Karten-Pins, Fokus nach Funkannahme, Schichtende und erneutes Öffnen des Fensters.
