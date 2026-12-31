// Hintergrund-Dienst: läuft alle 30 min, höchstens 30 s, 32 KB.
// 1. Plan (JSON) prüfen. 2. FIT-Laden VERSUCHEN. 3. Geht das nicht: einmal fragen „Jetzt laden?“.
//
// Garmin sagt nirgends, ob eine FIT-Datei im Hintergrund erlaubt ist. PersistedContent ist es
// laut Doku NICHT. Ein solcher Fehler lässt sich nicht mit try/catch fangen. Darum der Zähler
// S_VERSUCHE: er steigt VOR dem Laden und sinkt erst nach der Antwort. Stürzt der Dienst ab,
// bleibt er oben, und nach 2 Abstürzen wird nur noch JSON geprüft.
import Toybox.Activity;
import Toybox.Application;
import Toybox.Background;
import Toybox.Lang;
import Toybox.System;
import Toybox.Time;

(:background)
class Dienst extends System.ServiceDelegate {
    private var _start as Number = 0;
    private var _plan = null;
    private var _offen as Array = [];
    private var _geladen as String = "";
    private var _anzahl as Number = 0;

    function initialize() {
        ServiceDelegate.initialize();
    }

    function onTemporalEvent() as Void {
        _start = System.getTimer();
        // Ist die App offen, lädt sie selbst
        var seit = Kern.jetzt() - Kern.lies(Kern.S_VORN, 0);
        if (seit >= 0 && seit < 120) {
            Background.exit(null);
            return;
        }
        Kern.holePlan(method(:onPlan));
    }

    function onPlan(code as Number, data) as Void {
        if (code != 200 || !Kern.planGueltig(data)) {
            Kern.merke(Kern.S_FEHLER, code == 200 ? -400 : code);
            Background.exit(null);
            return;
        }
        _plan = data;
        Kern.merke(Kern.S_PLAN, data);
        Kern.merke(Kern.S_ZEIT, Kern.jetzt());
        Kern.merke(Kern.S_FEHLER, 0);
        // Alte Vermerke wegwerfen, damit der Speicher nicht wächst
        var alt = Kern.lies(Kern.S_HG, {});
        var neu = {};
        for (var i = 0; i < data["runs"].size(); i++) {
            var r = data["runs"][i];
            if (r["h"].equals(alt[r["d"]])) { neu[r["d"]] = r["h"]; }
        }
        Kern.merke(Kern.S_HG, neu);
        _offen = Kern.fehlende(data);
        weiter();
    }

    private function weiter() as Void {
        var n = Kern.lies(Kern.S_VERSUCHE, 0);
        // Hat es schon einmal nachweislich geklappt, mehr Geduld
        var grenze = Kern.lies(Kern.S_HG_OK, false) ? 6 : 2;
        if (_offen.size() == 0 || n >= grenze || _anzahl >= 3 || System.getTimer() - _start > 15000) {
            abschluss();
            return;
        }
        Kern.merke(Kern.S_VERSUCHE, n + 1);
        _anzahl++;
        try {
            Kern.holeFit(_offen[0]["d"], method(:onFit));
        } catch (e) {
            // z. B. SymbolNotAllowedException: Uhr erlaubt FIT hier nicht
            Kern.merke(Kern.S_VERSUCHE, Kern.SPERRE);
            abschluss();
        }
    }

    // data ist bei Erfolg ein PersistedContent.Iterator. Nicht anfassen, nur auf null prüfen.
    function onFit(code as Number, data) as Void {
        var r = _offen[0];
        if (code == 200 && data != null) {
            Kern.merke(Kern.S_VERSUCHE, 0);
            var hg = Kern.lies(Kern.S_HG, {});
            hg[r["d"]] = r["h"];
            Kern.merke(Kern.S_HG, hg);
            _geladen = _geladen + " " + r["d"];
            _offen = _offen.slice(1, null);
            weiter();
            return;
        }
        if (Kern.istNetzFehler(code) || code >= 400) {
            // Kein Netz oder Server-Fehler sagt nichts über FIT: Versuch zurücknehmen
            Kern.merke(Kern.S_VERSUCHE, Kern.lies(Kern.S_VERSUCHE, 1) - 1);
        }
        abschluss();
    }

    private function abschluss() as Void {
        fragen();
        if (_geladen.length() > 0) {
            // Ehrlich bleiben: im Hintergrund nicht nachprüfbar, darum NICHT als ok melden
            Kern.melde(_plan["v"], [], [], "bg", "bg ungeprueft:" + _geladen, method(:onGemeldet));
            return;
        }
        Background.exit(null);
    }

    function onGemeldet(code as Number, data) as Void {
        Background.exit(null);
    }

    // Höchstens einmal je Änderung fragen, nur 7–21 Uhr, nie während einer Aktivität,
    // und nur, wenn es heute oder morgen betrifft.
    private function fragen() as Void {
        var std = System.getClockTime().hour;
        if (std < 7 || std >= 21) { return; }
        var info = Activity.getActivityInfo();
        if (info != null && info.timerState != null && info.timerState != Activity.TIMER_STATE_OFF) { return; }

        var heute = Kern.tagAb(0);
        var morgen = Kern.tagAb(1);
        var was = "";
        for (var i = 0; i < _offen.size(); i++) {
            var t = Kern.tagZahl(_offen[i]["d"]);
            if (t == heute || t == morgen) { was = was + _offen[i]["d"] + _offen[i]["h"]; }
        }
        // Lauf abgesagt oder verschoben, das alte Training liegt aber noch auf der Uhr
        var habe = Kern.lies(Kern.S_HABE, {});
        var tage = habe.keys();
        for (var k = 0; k < tage.size(); k++) {
            var z = Kern.tagZahl(tage[k]);
            if ((z == heute || z == morgen) && !imPlan(tage[k])) { was = was + "-" + tage[k]; }
        }
        // Solange nicht bewiesen ist, dass Hintergrund-Laden wirklich speichert: in der App nachprüfen lassen
        if (!Kern.lies(Kern.S_HG_OK, false)) {
            var tageHg = Kern.lies(Kern.S_HG, {}).keys();
            for (var j = 0; j < tageHg.size(); j++) {
                var x = Kern.tagZahl(tageHg[j]);
                if (was.length() == 0 && (x == heute || x == morgen || _geladen.length() > 0)) { was = "pruefen " + tageHg[j]; }
            }
        }

        if (was.length() == 0 || was.equals(Kern.lies(Kern.S_WECK, ""))) { return; }
        Kern.merke(Kern.S_WECK, was);
        Background.requestApplicationWake("Training neu. Jetzt laden?");
    }

    private function imPlan(tag) as Boolean {
        var runs = _plan["runs"];
        for (var i = 0; i < runs.size(); i++) {
            if (runs[i]["d"].equals(tag)) { return true; }
        }
        return false;
    }
}
