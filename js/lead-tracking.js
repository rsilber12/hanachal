/*!
 * HaNachal Residences — lead source tracking (first touch / last touch attribution)
 * Loaded on every page, in <head>, before any other script.
 * Exposes window.HanachalTracking.getAttribution() for form payloads.
 */
(function (window, document) {
    "use strict";

    var STORAGE_KEY = "hn_attr";
    var TTL_DAYS = 90;
    var TTL_MS = TTL_DAYS * 24 * 60 * 60 * 1000;
    var SITE_DOMAIN = "hanachalresidences.com";

    var UTM_PARAMS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id"];
    var CAMPAIGN_CODE_PARAM = "c"; // short campaign links, e.g. /?c=101
    var CLICK_ID_PARAMS = ["gclid", "gbraid", "wbraid", "fbclid", "ttclid", "msclkid", "li_fat_id"];
    var ALL_PARAMS = UTM_PARAMS.concat([CAMPAIGN_CODE_PARAM], CLICK_ID_PARAMS);

    var SEARCH_ENGINES = ["google.", "bing.", "yahoo.", "duckduckgo.", "baidu.", "yandex.", "ecosia."];
    var SOCIAL_SITES = ["facebook.", "fb.", "instagram.", "linkedin.", "lnkd.in", "t.co", "twitter.", "x.com",
        "tiktok.", "youtube.", "youtu.be", "whatsapp.", "wa.me", "pinterest.", "snapchat.", "threads.net", "reddit."];
    var SOCIAL_SOURCES = ["facebook", "fb", "instagram", "ig", "meta", "linkedin", "twitter", "x", "tiktok",
        "youtube", "whatsapp", "pinterest", "snapchat", "threads", "reddit"];
    var SEARCH_SOURCES = ["google", "bing", "yahoo", "duckduckgo", "baidu", "yandex", "microsoft"];

    /* ---------- helpers ---------- */

    function now() {
        return Date.now();
    }

    function lower(value) {
        return String(value || "").toLowerCase();
    }

    function containsAny(haystack, needles) {
        haystack = lower(haystack);
        for (var i = 0; i < needles.length; i++) {
            if (haystack.indexOf(needles[i]) !== -1) {
                return true;
            }
        }
        return false;
    }

    function inList(value, list) {
        return list.indexOf(lower(value)) !== -1;
    }

    function getQueryParams() {
        var result = {};
        var search = window.location.search;

        if (!search || search.length < 2) {
            return result;
        }

        var pairs = search.substring(1).split("&");

        for (var i = 0; i < pairs.length; i++) {
            if (!pairs[i]) {
                continue;
            }

            var parts = pairs[i].split("=");
            var key = safeDecode(parts[0]).toLowerCase();
            var value = safeDecode(parts.slice(1).join("=")).replace(/\+/g, " ").trim();

            if (ALL_PARAMS.indexOf(key) !== -1 && value) {
                result[key] = value.substring(0, 300);
            }
        }

        return result;
    }

    function safeDecode(value) {
        try {
            return decodeURIComponent(value || "");
        } catch (e) {
            return value || "";
        }
    }

    function getHostname(url) {
        try {
            return new URL(url).hostname.toLowerCase();
        } catch (e) {
            return "";
        }
    }

    function isOwnHost(hostname) {
        hostname = lower(hostname);
        return hostname === SITE_DOMAIN ||
            hostname === "www." + SITE_DOMAIN ||
            hostname.slice(-(SITE_DOMAIN.length + 1)) === "." + SITE_DOMAIN ||
            hostname === lower(window.location.hostname);
    }

    function getExternalReferrer() {
        var referrer = document.referrer || "";

        if (!referrer) {
            return "";
        }

        var host = getHostname(referrer);

        if (!host || isOwnHost(host)) {
            return "";
        }

        return referrer.substring(0, 500);
    }

    /* ---------- channel ---------- */

    function deriveChannel(params, referrer) {
        var medium = lower(params.utm_medium);
        var source = lower(params.utm_source);
        var paidMedium = /(^|[^a-z])(cpc|ppc|paid|ads?|cpm|display|paidsocial|paid_social|paid-social)([^a-z]|$)/.test(medium) ||
            medium === "cpc" || medium === "ppc";

        if (params.gclid || params.gbraid || params.wbraid) {
            return "google_ads";
        }

        if (params.fbclid) {
            return paidMedium ? "meta_paid" : "meta";
        }

        if (params.ttclid) {
            return "tiktok_ads";
        }

        if (params.msclkid) {
            return "microsoft_ads";
        }

        if (medium) {
            if (paidMedium && (inList(source, SOCIAL_SOURCES) || /social/.test(medium))) {
                return "paid_social";
            }

            if (paidMedium && inList(source, SEARCH_SOURCES)) {
                return "paid_search";
            }

            if (/e-?mail|newsletter/.test(medium)) {
                return "email";
            }

            if (/sms|text/.test(medium)) {
                return "sms";
            }

            return medium;
        }

        if (source) {
            return source;
        }

        if (referrer) {
            var host = getHostname(referrer);

            if (containsAny(host, SEARCH_ENGINES)) {
                return "organic_search";
            }

            if (containsAny(host, SOCIAL_SITES)) {
                return "organic_social";
            }

            return "referral";
        }

        return "direct";
    }

    /* ---------- storage (localStorage + cookie fallback) ---------- */

    function readCookie(name) {
        try {
            var match = document.cookie.match(new RegExp("(?:^|;\\s*)" + name + "=([^;]*)"));
            return match ? decodeURIComponent(match[1]) : null;
        } catch (e) {
            return null;
        }
    }

    function writeCookie(name, value) {
        try {
            var host = lower(window.location.hostname);
            var domainPart = "";

            if (host === SITE_DOMAIN || host.slice(-(SITE_DOMAIN.length + 1)) === "." + SITE_DOMAIN) {
                domainPart = "; domain=." + SITE_DOMAIN;
            }

            var expires = new Date(now() + TTL_MS).toUTCString();
            var secure = window.location.protocol === "https:" ? "; Secure" : "";

            document.cookie = name + "=" + encodeURIComponent(value) +
                "; expires=" + expires + "; path=/" + domainPart + "; SameSite=Lax" + secure;
        } catch (e) {
            /* ignore */
        }
    }

    function parseStore(raw) {
        if (!raw) {
            return null;
        }

        try {
            var data = JSON.parse(raw);
            return data && typeof data === "object" ? data : null;
        } catch (e) {
            return null;
        }
    }

    function loadStore() {
        var data = null;

        try {
            data = parseStore(window.localStorage.getItem(STORAGE_KEY));
        } catch (e) {
            data = null;
        }

        if (!data) {
            data = parseStore(readCookie(STORAGE_KEY));
        }

        return data || {};
    }

    function saveStore(data) {
        var raw = JSON.stringify(data);

        try {
            window.localStorage.setItem(STORAGE_KEY, raw);
        } catch (e) {
            /* ignore */
        }

        writeCookie(STORAGE_KEY, raw);
    }

    function isFresh(touch) {
        return !!(touch && touch.expires_at && touch.expires_at > now());
    }

    /* ---------- capture ---------- */

    function buildTouch(params, referrer) {
        var touch = {
            referrer: referrer,
            landing_page: window.location.href.substring(0, 1000),
            timestamp: new Date().toISOString(),
            expires_at: now() + TTL_MS,
            channel: deriveChannel(params, referrer)
        };

        for (var i = 0; i < ALL_PARAMS.length; i++) {
            if (params[ALL_PARAMS[i]]) {
                touch[ALL_PARAMS[i]] = params[ALL_PARAMS[i]];
            }
        }

        return touch;
    }

    function capture() {
        var params = getQueryParams();
        var referrer = getExternalReferrer();
        var hasCampaign = Object.keys(params).length > 0;
        var isAttributableVisit = hasCampaign || !!referrer;
        var store = loadStore();
        var changed = false;
        var touch = buildTouch(params, referrer);

        if (!isFresh(store.first_touch)) {
            store.first_touch = touch;
            changed = true;
        }

        if (isAttributableVisit || !isFresh(store.last_touch)) {
            store.last_touch = touch;
            changed = true;
        }

        // Keep the latest known value of each click ID, even if a later visit had none.
        if (!store.click_ids || !store.click_ids.expires_at || store.click_ids.expires_at < now()) {
            store.click_ids = {};
        }

        for (var i = 0; i < CLICK_ID_PARAMS.length; i++) {
            var key = CLICK_ID_PARAMS[i];

            if (params[key]) {
                store.click_ids[key] = params[key];
                store.click_ids.expires_at = now() + TTL_MS;
                changed = true;
            }
        }

        if (changed) {
            saveStore(store);
        }

        return store;
    }

    /* ---------- public API ---------- */

    function value(obj, key) {
        return obj && obj[key] ? String(obj[key]) : "";
    }

    function getAttribution() {
        var store = loadStore();
        var first = isFresh(store.first_touch) ? store.first_touch : {};
        var last = isFresh(store.last_touch) ? store.last_touch : first;
        var ids = store.click_ids || {};
        var out = {};

        var prefixes = [["first_", first], ["last_", last]];

        for (var p = 0; p < prefixes.length; p++) {
            var prefix = prefixes[p][0];
            var touch = prefixes[p][1];

            for (var i = 0; i < UTM_PARAMS.length; i++) {
                out[prefix + UTM_PARAMS[i]] = value(touch, UTM_PARAMS[i]);
            }

            out[prefix + "campaign_code"] = value(touch, CAMPAIGN_CODE_PARAM);
            out[prefix + "channel"] = value(touch, "channel");
            out[prefix + "referrer"] = value(touch, "referrer");
            out[prefix + "landing_page"] = value(touch, "landing_page");
            out[prefix + "touch_at"] = value(touch, "timestamp");
        }

        for (var j = 0; j < CLICK_ID_PARAMS.length; j++) {
            var id = CLICK_ID_PARAMS[j];
            out[id] = value(ids, id) || value(last, id) || value(first, id);
        }

        var summaryParts = [];

        if (out.last_utm_source) summaryParts.push(out.last_utm_source);
        if (out.last_utm_medium) summaryParts.push(out.last_utm_medium);
        if (out.last_utm_campaign) summaryParts.push(out.last_utm_campaign);

        if (summaryParts.length) {
            out.lead_source = summaryParts.join(" / ");
        } else if (out.last_campaign_code) {
            out.lead_source = "campaign code " + out.last_campaign_code;
        } else {
            out.lead_source = out.last_channel;
        }

        return out;
    }

    try {
        capture();
    } catch (e) {
        /* tracking must never break the page */
    }

    window.HanachalTracking = {
        getAttribution: getAttribution
    };
})(window, document);
