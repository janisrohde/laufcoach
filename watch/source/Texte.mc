import Toybox.Lang;
import Toybox.WatchUi;

// Fehler-Code → [kurz für das Startbild, lang für die Status-Seite]
module Texte {
    function hol(id) as String {
        return WatchUi.loadResource(id) as String;
    }

    function fehler(code as Number) as Array {
        if (code == 401 || code == 403) { return [Rez.Strings.KSchluessel, Rez.Strings.LSchluessel]; }
        if (code == Kern.F_ZEIT) { return [Rez.Strings.KZeit, Rez.Strings.LZeit]; }
        if (code == Kern.F_ABGELEHNT || code == Kern.F_NICHT_ERLAUBT || code == -1002) { return [Rez.Strings.KAbgelehnt, Rez.Strings.LAbgelehnt]; }
        if (code == -1000) { return [Rez.Strings.KVoll, Rez.Strings.LVoll]; }
        if (code == -104 || (code <= -1 && code >= -5) || (code <= -101 && code >= -103)) { return [Rez.Strings.KHandy, Rez.Strings.LHandy]; }
        if (code == -300 || code == -1003 || code == -1004) { return [Rez.Strings.KNetz, Rez.Strings.LNetz]; }
        if (code >= 400 || (code <= -400 && code >= -403)) { return [Rez.Strings.KServer, Rez.Strings.LServer]; }
        return [Rez.Strings.KUnbekannt, Rez.Strings.LUnbekannt];
    }
}
