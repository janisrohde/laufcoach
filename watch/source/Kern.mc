// Gemeinsamer Teil für App UND Hintergrund-Dienst. Muss klein bleiben: Hintergrund hat 32 KB.
// WICHTIG: Hier NIE Toybox.PersistedContent, WatchUi, Timer oder Attention benutzen.
// Die gibt es im Hintergrund der FR55 nicht, der Dienst würde abstürzen.
import Toybox.Application;
import Toybox.Communications;
import Toybox.Lang;
import Toybox.System;
import Toybox.Time;

(:background)
module Kern {
    const INTERVALL_MIN = 30;

    // Schlüssel im Uhr-Speicher (Application.Storage)
    const S_PLAN = "plan";       // letzter Plan vom Server
    const S_HABE = "habe";       // {"2027-01-07" => {"h","id","n","a"}}: mit getAppWorkouts() geprüft; a=1: gemeldet
    const S_HG = "hg";           // {"2027-01-07" => "h"}: im Hintergrund empfangen, NOCH NICHT geprüft
    const S_VERSUCHE = "hgn";    // offene FIT-Versuche im Hintergrund (Absturz-Zähler), SPERRE = aus
    const S_HG_OK = "hgok";      // true: ein Hintergrund-Lauf wurde in der App wirklich gefunden
    const S_ZEIT = "zeit";       // letzte erfolgreiche Prüfung (Unix-Sekunden)
    const S_FEHLER = "fehler";   // letzter Fehler-Code, 0 = keiner
    const S_WECK = "weck";       // wofür schon gefragt wurde
    const S_VORN = "vorn";       // App ist gerade offen und lädt selbst (Unix-Sekunden)

    const SPERRE = 99;

    // Eigene Fehler-Codes (Garmin: negativ bis -1007, HTTP: ab 100)
    const F_ZEIT = -9001;
    const F_ABGELEHNT = -9002;
    const F_NICHT_ERLAUBT = -9003;

    function lies(key as String, ersatz) {
        var v = Application.Storage.getValue(key);
        return v == null ? ersatz : v;
    }

    function merke(key as String, wert) as Void {
        try {
            Application.Storage.setValue(key, wert);
        } catch (e) {
            System.println("Speichern fehlgeschlagen: " + key);
        }
    }

    function jetzt() as Number {
        return Time.now().value();
    }

    // "2027-01-07" -> 20270107 (zum Vergleichen), 0 bei Unsinn
    function tagZahl(d) as Number {
        if (!(d instanceof Lang.String) || d.length() != 10) { return 0; }
        var n = (d.substring(0, 4) + d.substring(5, 7) + d.substring(8, 10)).toNumber();
        return n == null ? 0 : n;
    }

    // Heute (0), morgen (1) ... als Zahl
    function tagAb(plus as Number) as Number {
        var i = Time.Gregorian.info(Time.now().add(new Time.Duration(plus * 86400)), Time.FORMAT_SHORT);
        return i.year * 10000 + i.month * 100 + i.day;
    }

    // Nur ein vollständiger Plan darf etwas auf der Uhr ändern
    function planGueltig(p) as Boolean {
        if (!(p instanceof Lang.Dictionary)) { return false; }
        if (!(p["v"] instanceof Lang.String) || !(p["today"] instanceof Lang.Dictionary) || !(p["runs"] instanceof Lang.Array)) { return false; }
        var runs = p["runs"];
        for (var i = 0; i < runs.size(); i++) {
            var r = runs[i];
            if (!(r instanceof Lang.Dictionary) || tagZahl(r["d"]) == 0 || !(r["n"] instanceof Lang.String) || !(r["h"] instanceof Lang.String)) { return false; }
        }
        return true;
    }

    // Läufe, die weder geprüft auf der Uhr noch im Hintergrund empfangen sind
    function fehlende(plan) as Array {
        var habe = lies(S_HABE, {});
        var hg = lies(S_HG, {});
        var runs = plan["runs"];
        var aus = [];
        for (var i = 0; i < runs.size(); i++) {
            var r = runs[i];
            var e = habe[r["d"]];
            if (e != null && r["h"].equals(e["h"])) { continue; }
            if (r["h"].equals(hg[r["d"]])) { continue; }
            aus.add(r);
        }
        return aus;
    }

    // Kein Handy / kein Netz: liegt nicht an der FIT-Datei
    function istNetzFehler(code as Number) as Boolean {
        return (code <= -1 && code >= -5) || (code <= -101 && code >= -104) || code == -300 || code == -1003 || code == -1004;
    }

    function kopf() as Dictionary {
        return { "Authorization" => "Bearer " + Geheim.SCHLUESSEL };
    }

    function holePlan(antwort as Method) as Void {
        Communications.makeWebRequest(Geheim.SERVER + "/watch/plan", null, {
            :method => Communications.HTTP_REQUEST_METHOD_GET,
            :headers => kopf(),
            :responseType => Communications.HTTP_RESPONSE_CONTENT_TYPE_JSON
        }, antwort);
    }

    // Kein Content-Type mitschicken: das macht FIT-Anfragen auf echten Uhren kaputt (Hinweis im TrainAsONE-Code)
    function holeFit(tag as String, antwort as Method) as Void {
        Communications.makeWebRequest(Geheim.SERVER + "/watch/workout/" + tag + ".fit", null, {
            :method => Communications.HTTP_REQUEST_METHOD_GET,
            :headers => kopf(),
            :responseType => Communications.HTTP_RESPONSE_CONTENT_TYPE_FIT
        }, antwort);
    }

    function melde(v as String, ok as Array, fail as Array, quelle as String, fehler as String, antwort as Method) as Void {
        var h = kopf();
        h["Content-Type"] = Communications.REQUEST_CONTENT_TYPE_JSON;
        Communications.makeWebRequest(Geheim.SERVER + "/watch/ack", {
            "v" => v, "ok" => ok, "fail" => fail, "src" => quelle, "err" => fehler
        }, {
            :method => Communications.HTTP_REQUEST_METHOD_POST,
            :headers => h,
            :responseType => Communications.HTTP_RESPONSE_CONTENT_TYPE_JSON
        }, antwort);
    }
}
