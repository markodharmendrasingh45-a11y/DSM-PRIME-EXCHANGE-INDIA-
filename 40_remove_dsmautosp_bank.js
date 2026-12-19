window.__dsmModLoaded = window.__dsmModLoaded || {};
if (window.__dsmModLoaded["40_remove_dsmautosp_bank.js"]) return;
window.__dsmModLoaded["40_remove_dsmautosp_bank.js"] = true;

(function() {
    const styleId = 'dsm-hide-bank-css';
    let style = document.getElementById(styleId);
    if (!style) {
        style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
            #dsmautospBankNotif, 
            #dsmBankDrawer, 
            #dsmBankBackdrop, 
            #dsmBankPullHandle, 
            #dsmReplayBankDrawer, 
            #dsmReplayBankBackdrop, 
            #dsmReplayBankPullHandle, 
            #rbnkTab_dsmautobot {
                display: none !important;
                visibility: hidden !important;
                pointer-events: none !important;
                opacity: 0 !important;
            }
        `;
        document.head.appendChild(style);
    }

    // बैंक खोलने वाले फंक्शन को ओवरराइड करना ताकि वे काम न करें
    window.openDsmBankDrawer = function() { console.log('Bank is disabled'); return false; };
    window.openReplayBankDrawer = function() { console.log('Replay Bank is disabled'); return false; };

    // क्लीनअप फंक्शन
    window.__dsmAiCleanups = window.__dsmAiCleanups || {};
    window.__dsmAiCleanups["40_remove_dsmautosp_bank.js"] = function() {
        const el = document.getElementById(styleId);
        if (el) el.remove();
        window.__dsmModLoaded["40_remove_dsmautosp_bank.js"] = false;
        console.log("DSMAUTOSP Bank removal module cleaned up.");
    };
})();