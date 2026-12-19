window.__dsmModLoaded = window.__dsmModLoaded || {};
if (window.__dsmModLoaded["41_emergency_dismiss_fix.js"]) return;
window.__dsmModLoaded["41_emergency_dismiss_fix.js"] = true;

(function() {
    const styleId = "dsm-fix-dismiss-style";
    if (!document.getElementById(styleId)) {
        const style = document.createElement("style");
        style.id = styleId;
        style.textContent = `
            .dsm-force-hidden { display: none !important; visibility: hidden !important; opacity: 0 !important; pointer-events: none !important; }
        `;
        document.head.appendChild(style);
    }

    function dsmEmergencyDismiss() {
        const targets = [
            "dsmautospBankNotif",
            "optChainBackdrop",
            "optChainPanel",
            "splashLogoImg",
            "v113AiBuilderPanel",
            "v89NotifPanel",
            "brokerPanel",
            "autoTradePanel",
            "calcPanel",
            "newsPanel"
        ];
        targets.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.classList.add("dsm-force-hidden");
                // Also try direct style if class fails
                el.style.setProperty("display", "none", "important");
            }
        });
        console.log("DSM: Emergency Dismiss Triggered via Double Tap");
    }

    // Desktop Double Click
    window.addEventListener("dblclick", dsmEmergencyDismiss);

    // Mobile Double Tap Logic
    let lastTap = 0;
    function handleTouch(e) {
        const now = new Date().getTime();
        const timesince = now - lastTap;
        if ((timesince < 350) && (timesince > 0)) {
            dsmEmergencyDismiss();
        }
        lastTap = now;
    }
    window.addEventListener("touchstart", handleTouch, { passive: true });

    window.__dsmAiCleanups = window.__dsmAiCleanups || {};
    window.__dsmAiCleanups["41_emergency_dismiss_fix.js"] = function() {
        window.removeEventListener("dblclick", dsmEmergencyDismiss);
        window.removeEventListener("touchstart", handleTouch);
        const style = document.getElementById(styleId);
        if (style) style.remove();
        window.__dsmModLoaded["41_emergency_dismiss_fix.js"] = false;
    };
})();