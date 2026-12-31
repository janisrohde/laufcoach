// Laden, während die App offen ist: Plan holen → Altes entfernen → Neues laden →
// mit getAppWorkouts() nachprüfen → dem Server melden.
import Toybox.Application;
import Toybox.Communications;
import Toybox.Lang;
import Toybox.PersistedContent;
import Toybox.System;
import Toybox.Timer;
import Toybox.WatchUi;

module Phase {
    const RUHE = 0;
    const PLAN = 1;
    const FIT = 2;
    const MELDEN = 3;
}

class Abgleich {
    var phase as Number = Phase.RUHE;
    var fehler as Number = 0;       // Code des letzten Fehlers, 0 = alles gut
    var nummer as Number = 0;       // „Lade nummer von gesamt“
    var gesamt as Number = 0;
    var altRest as String = "";     // Name eines Trainings, das sich nicht entfernen ließ

    private var _plan = null;
    private var _offen as Array = [];
    private var _fehl as Array = [];
    private var _vorher as Dictionary = {};   // IDs, die vor dem Laden da waren
    private var _nochmal as Boolean = false;
    private var _uhr as Timer.Timer;

    function initialize() {
        _uhr = new Timer.Timer();
        fehler = Kern.lies(Kern.S_FEHLER, 0);
    }

    function laeuft() as Boolean {
        return phase != Phase.RUHE;
    }

    function start() as Void {
        if (laeuft()) { return; }
        _nochmal = false;
        if (!System.getDeviceSettings().connectionAvailable) {
            ende(Communications.BLE_CONNECTION_UNAVAILABLE);
            return;
        }
        planHolen();
    }

    // App wird geschlossen
    function stopp() as Void {
        _uhr.stop();
        if (laeuft()) { Communications.cancelAllRequests(); }
        phase = Phase.RUHE;
        Kern.merke(Kern.S_VORN, 0);
    }

    private function schritt(neu as Number) as Void {
        phase = neu;
        Kern.merke(Kern.S_VORN, Kern.jetzt());
        _uhr.stop();
        _uhr.start(method(:onZuLangsam), 45000, false);
        WatchUi.requestUpdate();
    }

    // Auf manchen Uhren kommt nach einem FIT-Laden nie eine Antwort
    function onZuLangsam() as Void {
        if (!laeuft()) { return; }
        var war = phase;
        phase = Phase.RUHE;
        Communications.cancelAllRequests();
        // Das Melden darf fehlen: es wird beim nächsten Mal nachgeholt
        ende(war == Phase.MELDEN ? fehler : Kern.F_ZEIT);
    }

    // ---------- 1. Plan ----------
    private function planHolen() as Void {
        fehler = 0;
        _fehl = [];
        nummer = 0;
        gesamt = 0;
        schritt(Phase.PLAN);
        Kern.holePlan(method(:onPlan));
    }

    function onPlan(code as Number, data) as Void {
        if (phase != Phase.PLAN) { return; }
        if (code != 200 || !Kern.planGueltig(data)) {
            ende(code == 200 ? -400 : code);
            return;
        }
        _plan = data;
        Kern.merke(Kern.S_PLAN, data);
        Kern.merke(Kern.S_ZEIT, Kern.jetzt());
        aufraeumen();
        _offen = Kern.fehlende(data);
        gesamt = _offen.size();
        naechstes();
    }

    // ---------- 2. Altes weg ----------
    // getAppWorkouts() liefert nur, was DIESE App geladen hat. Garmin-Trainings bleiben unberührt.
    private function aufraeumen() as Void {
        var habe = Kern.lies(Kern.S_HABE, {});
        var hg = Kern.lies(Kern.S_HG, {});
        var da = {};        // Tage, die nachweislich auf der Uhr sind
        var weg = [];
        _vorher = {};
        altRest = "";

        var it = PersistedContent.getAppWorkouts();
        var w = it.next();
        while (w != null) {
            var id = w.getId();
            var tag = tagZuId(habe, id);
            var r = null;
            if (tag != null) {
                r = laufAm(tag);
                if (r != null && !r["h"].equals(habe[tag]["h"])) { r = null; }  // geändert
            } else {
                r = ausHintergrund(hg, da, habe, w.getName());
                if (r != null) {
                    habe[r["d"]] = { "h" => r["h"], "id" => id, "n" => r["n"], "a" => 0 };
                    Kern.merke(Kern.S_HG_OK, true);
                }
            }
            if (r != null && !da.hasKey(r["d"])) {
                da[r["d"]] = true;
                _vorher[id] = true;
            } else {
                weg.add(w);
            }
            w = it.next();
        }

        for (var i = 0; i < weg.size(); i++) {
            var name = weg[i].getName();
            var wegId = weg[i].getId();
            try {
                weg[i].remove();
            } catch (e) {
                altRest = name;
                _vorher[wegId] = true;
            }
        }

        // Im Hintergrund „empfangen“, aber nie angekommen: Hintergrund-Laden taugt nicht
        var tage = hg.keys();
        for (var k = 0; k < tage.size(); k++) {
            var t = tage[k];
            var lauf = laufAm(t);
            if (lauf != null && lauf["h"].equals(hg[t]) && !da.hasKey(t) && habe[t] == null) {
                Kern.merke(Kern.S_VERSUCHE, Kern.SPERRE);
                Kern.merke(Kern.S_HG_OK, false);
            }
        }
        Kern.merke(Kern.S_HG, {});

        // Einträge ohne echtes Training vergessen (z. B. von Hand gelöscht)
        var alle = habe.keys();
        for (var j = 0; j < alle.size(); j++) {
            if (!da.hasKey(alle[j])) { habe.remove(alle[j]); }
        }
        Kern.merke(Kern.S_HABE, habe);
    }

    private function tagZuId(habe as Dictionary, id) {
        var tage = habe.keys();
        for (var i = 0; i < tage.size(); i++) {
            if (habe[tage[i]]["id"] == id) { return tage[i]; }
        }
        return null;
    }

    private function laufAm(tag) {
        var runs = _plan["runs"];
        for (var i = 0; i < runs.size(); i++) {
            if (runs[i]["d"].equals(tag)) { return runs[i]; }
        }
        return null;
    }

    // Unbekanntes Training: Hat es der Hintergrund-Dienst geladen?
    private function ausHintergrund(hg as Dictionary, da as Dictionary, habe as Dictionary, name) {
        var runs = _plan["runs"];
        for (var i = 0; i < runs.size(); i++) {
            var r = runs[i];
            if (r["h"].equals(hg[r["d"]]) && !da.hasKey(r["d"]) && nameGleich(name, r["n"])) { return r; }
        }
        return null;
    }

    // Die Uhr darf Namen kürzen. „Do 7.1.“ (7 Zeichen) reicht zum Erkennen des Tages.
    private function nameGleich(a, b) as Boolean {
        if (a == null || b == null) { return false; }
        if (a.equals(b)) { return true; }
        return a.length() >= 7 && b.find(a) == 0;
    }

    // ---------- 3. Neues laden ----------
    private function naechstes() as Void {
        if (_offen.size() == 0) {
            melden();
            return;
        }
        nummer++;
        schritt(Phase.FIT);
        try {
            Kern.holeFit(_offen[0]["d"], method(:onFit));
        } catch (e) {
            fehler = Kern.F_NICHT_ERLAUBT;
            _fehl.add(_offen[0]["d"]);
            _offen = [];
            melden();
        }
    }

    function onFit(code as Number, data) as Void {
        if (phase != Phase.FIT || _offen.size() == 0) { return; }
        var r = _offen[0];
        _offen = _offen.slice(1, null);

        // Code 200 heißt NICHT, dass die Uhr die Datei angenommen hat. Es zählt nur die Liste der Uhr.
        var id = code == 200 ? neuAufDerUhr(r, data) : null;
        if (id != null) {
            var habe = Kern.lies(Kern.S_HABE, {});
            habe[r["d"]] = { "h" => r["h"], "id" => id, "n" => r["n"], "a" => 0 };
            Kern.merke(Kern.S_HABE, habe);
            _vorher[id] = true;
        } else {
            fehler = code == 200 ? Kern.F_ABGELEHNT : code;
            if (Kern.istNetzFehler(code)) {
                _offen = [];                 // Verbindung weg: Rest beim nächsten Mal
            } else {
                _fehl.add(r["d"]);
                if (code == Communications.STORAGE_FULL) { _offen = []; }
            }
        }
        naechstes();
    }

    // Sucht das neue Training in getAppWorkouts(). Gibt die ID zurück oder null.
    private function neuAufDerUhr(r as Dictionary, data) {
        var geliefert = null;
        if (data instanceof PersistedContent.Iterator) {
            var erstes = data.next();
            if (erstes != null) { geliefert = erstes.getId(); }
        }
        var it = PersistedContent.getAppWorkouts();
        var w = it.next();
        while (w != null) {
            var id = w.getId();
            if (!_vorher.hasKey(id) && (id == geliefert || nameGleich(w.getName(), r["n"]))) { return id; }
            w = it.next();
        }
        return null;
    }

    // ---------- 4. Melden ----------
    private function melden() as Void {
        // Letzte Prüfung: Was liegt jetzt wirklich auf der Uhr?
        var ids = {};
        var it = PersistedContent.getAppWorkouts();
        var w = it.next();
        while (w != null) {
            ids[w.getId()] = true;
            w = it.next();
        }
        var habe = Kern.lies(Kern.S_HABE, {});
        var ok = [];
        var tage = habe.keys();
        for (var i = 0; i < tage.size(); i++) {
            var e = habe[tage[i]];
            if (!ids.hasKey(e["id"])) {
                habe.remove(tage[i]);
                _fehl.add(tage[i]);
                fehler = Kern.F_ABGELEHNT;
            } else if (e["a"] != 1) {
                ok.add(tage[i]);
            }
        }
        Kern.merke(Kern.S_HABE, habe);

        if (ok.size() == 0 && _fehl.size() == 0) {
            ende(fehler);
            return;
        }
        schritt(Phase.MELDEN);
        Kern.melde(_plan["v"], ok, _fehl, "app", fehler == 0 ? "" : "code " + fehler, method(:onGemeldet));
    }

    function onGemeldet(code as Number, data) as Void {
        if (phase != Phase.MELDEN) { return; }
        if (code == 200 && data instanceof Lang.Dictionary) {
            if (data["ok"] == true) {
                var habe = Kern.lies(Kern.S_HABE, {});
                var tage = habe.keys();
                for (var i = 0; i < tage.size(); i++) { habe[tage[i]]["a"] = 1; }
                Kern.merke(Kern.S_HABE, habe);
            } else if (!_nochmal) {
                // Plan hat sich während des Ladens geändert: genau einmal von vorn
                _nochmal = true;
                planHolen();
                return;
            }
        }
        ende(fehler);
    }

    private function ende(code as Number) as Void {
        _uhr.stop();
        phase = Phase.RUHE;
        fehler = code;
        Kern.merke(Kern.S_FEHLER, code);
        Kern.merke(Kern.S_VORN, 0);
        WatchUi.requestUpdate();
    }
}
