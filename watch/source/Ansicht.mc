import Toybox.Graphics;
import Toybox.Lang;
import Toybox.System;
import Toybox.Time;
import Toybox.WatchUi;

// 4 Seiten: Heute · Nächste Läufe · So startest du · Status
class Ansicht extends WatchUi.View {
    const SEITEN = 4;
    var seite as Number = 0;
    private var _ab as Abgleich;
    private var _erst as Boolean = true;

    function initialize(abgleich as Abgleich) {
        View.initialize();
        _ab = abgleich;
    }

    function onShow() as Void {
        if (_erst) {
            _erst = false;
            _ab.start();
        }
    }

    function blaettern(schritt as Number) as Void {
        seite = (seite + schritt + SEITEN) % SEITEN;
        WatchUi.requestUpdate();
    }

    function onUpdate(dc as Graphics.Dc) as Void {
        dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_BLACK);
        dc.clear();
        var plan = Kern.lies(Kern.S_PLAN, null);
        if (seite == 0) { heute(dc, plan); }
        else if (seite == 1) { laeufe(dc, plan); }
        else if (seite == 2) { hilfe(dc); }
        else { status(dc); }
        punkte(dc);
    }

    // Text mittig, passt sich in Breite x Höhe ein
    private function text(dc as Graphics.Dc, y as Number, schrift, s as String, farbe, breite as Number, hoehe as Number) as Void {
        dc.setColor(farbe, Graphics.COLOR_TRANSPARENT);
        var t = Graphics.fitTextToArea(s, schrift, breite, hoehe, true);
        dc.drawText(dc.getWidth() / 2, y, schrift, t == null ? s : t, Graphics.TEXT_JUSTIFY_CENTER);
    }

    // Kleine Punkte links: auf welcher Seite bin ich?
    private function punkte(dc as Graphics.Dc) as Void {
        var y0 = dc.getHeight() / 2 - (SEITEN - 1) * 6;
        for (var i = 0; i < SEITEN; i++) {
            dc.setColor(i == seite ? Graphics.COLOR_WHITE : Graphics.COLOR_BLUE, Graphics.COLOR_TRANSPARENT);
            if (i == seite) { dc.fillCircle(8, y0 + i * 12, 4); } else { dc.drawCircle(8, y0 + i * 12, 2); }
        }
    }

    private function heute(dc as Graphics.Dc, plan) as Void {
        text(dc, 14, Graphics.FONT_XTINY, Texte.hol(Rez.Strings.Heute), Graphics.COLOR_YELLOW, 110, 24);
        var art = "";
        var titel = "";
        if (!Kern.planGueltig(plan)) {
            titel = Texte.hol(Rez.Strings.NochKeinPlan);
        } else {
            var h = plan["today"];
            if (Kern.tagZahl(h["d"]) == Kern.tagAb(0)) {
                art = h["t"] == null ? "" : h["t"].toString();
                titel = h["n"] == null ? "" : h["n"].toString();
                if (plan["msg"] != null) { titel = titel + "\n" + plan["msg"].toString(); }
                if (titel.equals(art)) { titel = ""; }
            } else {
                // Alter Plan (Handy war weg): steht heute trotzdem ein Lauf drin?
                titel = Texte.hol(Rez.Strings.PlanAlt);
                var runs = plan["runs"];
                for (var i = 0; i < runs.size(); i++) {
                    if (Kern.tagZahl(runs[i]["d"]) == Kern.tagAb(0)) { titel = runs[i]["n"]; }
                }
            }
        }
        text(dc, 38, Graphics.FONT_MEDIUM, art, Graphics.COLOR_WHITE, 160, 36);
        // Große Schrift nur, wenn alles hineinpasst
        var schrift = Graphics.fitTextToArea(titel, Graphics.FONT_SMALL, 176, 62, false) == null ? Graphics.FONT_XTINY : Graphics.FONT_SMALL;
        text(dc, 76, schrift, titel, Graphics.COLOR_WHITE, 176, 68);
        text(dc, 146, Graphics.FONT_TINY, statusKurz(plan), statusFarbe(), 150, 28);
    }

    private function statusFarbe() {
        if (_ab.laeuft()) { return Graphics.COLOR_YELLOW; }
        return _ab.fehler == 0 ? Graphics.COLOR_GREEN : Graphics.COLOR_RED;
    }

    private function statusKurz(plan) as String {
        if (_ab.phase == Phase.PLAN) { return Texte.hol(Rez.Strings.Pruefe); }
        if (_ab.phase == Phase.FIT) { return Texte.hol(Rez.Strings.Lade) + " " + _ab.nummer + "/" + _ab.gesamt; }
        if (_ab.phase == Phase.MELDEN) { return Texte.hol(Rez.Strings.Melde); }
        if (_ab.fehler != 0) { return Texte.hol(Texte.fehler(_ab.fehler)[0]); }
        if (!Kern.planGueltig(plan)) { return ""; }
        var alle = plan["runs"].size();
        if (alle == 0) { return Texte.hol(Rez.Strings.KeineLaeufe); }
        if (bereit(plan) < alle) { return Texte.hol(Rez.Strings.NichtAlle); }
        return "" + alle + " " + Texte.hol(alle == 1 ? Rez.Strings.LaufBereit : Rez.Strings.LaeufeBereit);
    }

    private function aufUhr(r, habe) as Boolean {
        var e = habe[r["d"]];
        return e != null && r["h"].equals(e["h"]);
    }

    private function bereit(plan) as Number {
        var habe = Kern.lies(Kern.S_HABE, {});
        var n = 0;
        for (var i = 0; i < plan["runs"].size(); i++) {
            if (aufUhr(plan["runs"][i], habe)) { n++; }
        }
        return n;
    }

    private function laeufe(dc as Graphics.Dc, plan) as Void {
        text(dc, 14, Graphics.FONT_XTINY, Texte.hol(Rez.Strings.TitelLaeufe), Graphics.COLOR_YELLOW, 120, 24);
        if (!Kern.planGueltig(plan) || plan["runs"].size() == 0) {
            text(dc, 90, Graphics.FONT_SMALL, Texte.hol(Rez.Strings.KeinLauf), Graphics.COLOR_WHITE, 170, 30);
            return;
        }
        var habe = Kern.lies(Kern.S_HABE, {});
        var y = 46;
        for (var i = 0; i < plan["runs"].size() && i < 5; i++) {
            var r = plan["runs"][i];
            // Voll grün = geprüft auf der Uhr, leer rot = fehlt
            if (aufUhr(r, habe)) {
                dc.setColor(Graphics.COLOR_GREEN, Graphics.COLOR_TRANSPARENT);
                dc.fillCircle(32, y + 13, 5);
            } else {
                dc.setColor(Graphics.COLOR_RED, Graphics.COLOR_TRANSPARENT);
                dc.drawCircle(32, y + 13, 5);
            }
            dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
            var t = Graphics.fitTextToArea(r["n"], Graphics.FONT_XTINY, 145, 26, true);
            dc.drawText(44, y, Graphics.FONT_XTINY, t == null ? r["n"] : t, Graphics.TEXT_JUSTIFY_LEFT);
            y += 27;
        }
    }

    private function hilfe(dc as Graphics.Dc) as Void {
        text(dc, 14, Graphics.FONT_XTINY, Texte.hol(Rez.Strings.TitelHilfe), Graphics.COLOR_YELLOW, 120, 24);
        text(dc, 50, Graphics.FONT_XTINY, Texte.hol(Rez.Strings.HilfeText), Graphics.COLOR_WHITE, 176, 120);
    }

    private function status(dc as Graphics.Dc) as Void {
        text(dc, 14, Graphics.FONT_XTINY, Texte.hol(Rez.Strings.TitelStatus), Graphics.COLOR_YELLOW, 110, 24);
        var lang = Texte.hol(Rez.Strings.AllesOk);
        if (_ab.fehler != 0) { lang = Texte.hol(Texte.fehler(_ab.fehler)[1]) + " (" + _ab.fehler + ")"; }
        else if (_ab.altRest.length() > 0) { lang = Texte.hol(Rez.Strings.LAlt) + " " + _ab.altRest; }
        text(dc, 40, Graphics.FONT_XTINY, lang, Graphics.COLOR_WHITE, 174, 92);

        var zeit = Kern.lies(Kern.S_ZEIT, 0);
        var wann = Texte.hol(Rez.Strings.NieGeprueft);
        if (zeit > 0) {
            var i = Time.Gregorian.info(new Time.Moment(zeit), Time.FORMAT_SHORT);
            wann = Texte.hol(Rez.Strings.Zuletzt) + " " + i.day + "." + i.month + ". " + i.hour + ":" + i.min.format("%02d");
        }
        text(dc, 134, Graphics.FONT_XTINY, wann, Graphics.COLOR_WHITE, 160, 24);

        var hg = Rez.Strings.HgOffen;
        if (Kern.lies(Kern.S_HG_OK, false)) { hg = Rez.Strings.HgGeht; }
        else if (Kern.lies(Kern.S_VERSUCHE, 0) >= 2) { hg = Rez.Strings.HgNein; }
        else if (Kern.lies(Kern.S_HG, {}).size() > 0) { hg = Rez.Strings.HgUngeprueft; }
        text(dc, 158, Graphics.FONT_XTINY, Texte.hol(hg), Graphics.COLOR_WHITE, 140, 24);
    }
}

class Tasten extends WatchUi.BehaviorDelegate {
    private var _an as Ansicht;
    private var _ab as Abgleich;

    function initialize(ansicht as Ansicht, abgleich as Abgleich) {
        BehaviorDelegate.initialize();
        _an = ansicht;
        _ab = abgleich;
    }

    // START: neu laden
    function onSelect() as Boolean {
        _an.seite = 0;
        _ab.start();
        WatchUi.requestUpdate();
        return true;
    }

    function onNextPage() as Boolean {
        _an.blaettern(1);
        return true;
    }

    function onPreviousPage() as Boolean {
        _an.blaettern(-1);
        return true;
    }

    // UP lange drücken auf der Status-Seite: Automatik-Test neu starten
    function onMenu() as Boolean {
        if (_an.seite == 3) {
            Kern.merke(Kern.S_VERSUCHE, 0);
            Kern.merke(Kern.S_HG_OK, false);
            Kern.merke(Kern.S_WECK, "");
            WatchUi.requestUpdate();
        }
        return true;
    }

    // BACK: sauber beenden
    function onBack() as Boolean {
        _ab.stopp();
        return false;
    }
}
