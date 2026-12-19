window.__dsmModLoaded = window.__dsmModLoaded || {};
if (window.__dsmModLoaded["40_double_tap_buy.js"]) return;
window.__dsmModLoaded["40_double_tap_buy.js"] = true;

(function() {
    const stage = document.getElementById('stage');
    if (!stage) return;

    // डबल-टैप/क्लिक हैंडलर
    function handleDblClick(e) {
        // केवल तभी काम करे जब क्लिक सीधे स्टेज या चार्ट कंटेनर पर हो
        const isChartArea = e.target.id === 'stage' || e.target.closest('#lwChart') || e.target.tagName === 'CANVAS';
        if (!isChartArea) return;

        const tqtBar = document.getElementById('topQuickTradeBar');
        const tqtBtn = document.getElementById('tqtToggleBtn');

        // यदि क्विक ट्रेड बार बंद है (ऊंचाई 0 या डिस्प्ले नन), तो उसे खोलें
        const isHidden = !tqtBar || tqtBar.offsetHeight === 0 || window.getComputedStyle(tqtBar).display === 'none';

        if (isHidden) {
            if (typeof toggleTopQuickTrade === 'function') {
                toggleTopQuickTrade();
            } else if (tqtBtn) {
                tqtBtn.click();
            }
            
            // हिंदी फीडबैक (वैकल्पिक)
            if (window.dsmSpeakHindi) {
                window.dsmSpeakHindi("बाय सेल पट्टी खोली गई");
            }
        }
    }

    // इवेंट जोड़ें
    stage.addEventListener('dblclick', handleDblClick);

    // क्लीनअप फंक्शन
    window.__dsmAiCleanups = window.__dsmAiCleanups || {};
    window.__dsmAiCleanups["40_double_tap_buy.js"] = function() {
        if (stage) stage.removeEventListener('dblclick', handleDblClick);
        window.__dsmModLoaded["40_double_tap_buy.js"] = false;
        console.log("Double-tap feature removed.");
    };
})();