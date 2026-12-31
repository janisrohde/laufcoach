import Toybox.Application;
import Toybox.Background;
import Toybox.Lang;
import Toybox.System;
import Toybox.Time;
import Toybox.WatchUi;

// Muss auch im Hintergrund da sein. Darum hier nichts anlegen, was nur die App braucht.
(:background)
class LaufcoachApp extends Application.AppBase {
    function initialize() {
        AppBase.initialize();
    }

    function getServiceDelegate() as [System.ServiceDelegate] {
        return [new Dienst()];
    }

    // Wird nur beim echten Öffnen aufgerufen, nie im Hintergrund
    (:typecheck(disableBackgroundCheck))
    function getInitialView() as [WatchUi.Views] or [WatchUi.Views, WatchUi.InputDelegates] {
        dienstAnmelden();
        var abgleich = new Abgleich();
        var ansicht = new Ansicht(abgleich);
        return [ansicht, new Tasten(ansicht, abgleich)];
    }

    (:typecheck(disableBackgroundCheck))
    private function dienstAnmelden() as Void {
        var soll = Kern.INTERVALL_MIN * 60;
        var ist = Background.getTemporalEventRegisteredTime();
        if (ist instanceof Time.Duration && ist.value() == soll) { return; }
        try {
            Background.registerForTemporalEvent(new Time.Duration(soll));
        } catch (e) {
            System.println("Hintergrund-Dienst nicht angemeldet");
        }
    }
}
