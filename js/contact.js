$(document).ready(function () {
    const CONTACT_FORM_ENDPOINT = "https://hook.eu2.make.com/j1ducn9zd7aarqwm1jizbt898d2urrwd";
    const NEWSLETTER_ENDPOINT = "https://hook.eu2.make.com/y3rrgfgj8pwholbg2v8i3ldjdj3wg5e2";
    const PHONE_NUMBER_TYPES = ["MOBILE", "FIXED_LINE", "FIXED_LINE_OR_MOBILE"];
    const PHONE_UTILS_URL = "https://cdn.jsdelivr.net/npm/intl-tel-input@25.15.1/build/js/utils.js";

    const successMessage = "Thank you for your interest in Hanachal Residences. We've received your submission and our team will be in touch shortly.";
    const newsletterSuccessMessage = "Thank you for subscribing to HaNachal email newsletter";

    const ATTRIBUTION_KEYS = [
        "first_utm_source", "first_utm_medium", "first_utm_campaign", "first_utm_term", "first_utm_content", "first_utm_id",
        "first_campaign_code", "first_channel", "first_referrer", "first_landing_page", "first_touch_at",
        "last_utm_source", "last_utm_medium", "last_utm_campaign", "last_utm_term", "last_utm_content", "last_utm_id",
        "last_campaign_code", "last_channel", "last_referrer", "last_landing_page", "last_touch_at",
        "gclid", "gbraid", "wbraid", "fbclid", "ttclid", "msclkid",
        "lead_source"
    ];

    /* ---------- success popup ---------- */

    function ensureSuccessPopup() {
        if ($("#hanachalSuccessPopup").length) {
            return;
        }

        $("body").append(
            '<div id="hanachalSuccessPopup" class="hanachal-success-popup" role="dialog" aria-modal="true" aria-live="polite" style="position:fixed;inset:0;z-index:9999;display:none;align-items:center;justify-content:center;padding:24px;background:rgba(29,29,27,.78);">' +
                '<div class="hanachal-success-popup__panel" style="width:min(560px,100%);position:relative;padding:48px 38px 42px;text-align:center;color:#C7C3AC;background:#1d1d1b;border:1px solid #C7C3AC;border-radius:6px;">' +
                    '<button type="button" class="hanachal-success-popup__close" aria-label="Close success message" style="position:absolute;top:14px;right:18px;z-index:1;width:34px;height:34px;padding:0;border:0;border-radius:50%;color:#C7C3AC;background:transparent;font-size:2rem;line-height:1;cursor:pointer;">' +
                        '<svg class="hanachal-success-popup__close-icon" aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" focusable="false">' +
                            '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"></path>' +
                        '</svg>' +
                    '</button>' +
                    '<p class="hanachal-success-popup__eyebrow" style="margin:0 0 14px;color:#7D776F;font-size:.75rem;font-weight:300;text-transform:uppercase;letter-spacing:.09em;">Message received</p>' +
                    '<p class="hanachal-success-popup__message" style="max-width:430px;margin:0 auto;color:#C7C3AC;font-family:Chassi-M,serif;font-size:1.45rem;font-weight:300;line-height:1.35;"></p>' +
                '</div>' +
            '</div>'
        );

        $("#hanachalSuccessPopup").on("click", function (e) {
            if (e.target.id === "hanachalSuccessPopup") {
                hideSuccessPopup();
            }
        });

        $(".hanachal-success-popup__close").on("click", hideSuccessPopup);
    }

    function showSuccessPopup(message) {
        ensureSuccessPopup();
        $("#hanachalSuccessPopup .hanachal-success-popup__message").text(message);
        $("#hanachalSuccessPopup").addClass("is-visible").css("display", "flex");
    }

    function hideSuccessPopup() {
        $("#hanachalSuccessPopup").removeClass("is-visible").css("display", "none");
    }

    /* ---------- helpers ---------- */

    function isValidEmail(email) {
        return /^\S+@\S+\.\S+$/.test(email);
    }

    function showAlert(target, type, message) {
        $(target).html('<div class="alert alert-' + type + '">' + message + '</div>');
    }

    function showInlineError(target, message) {
        $(target).html('<span style="color:red; font-size: .875rem; font-weight: 100;">' + message + '</span>');
    }

    function getLoader() {
        const loaderEl = document.getElementById("loaderModal");

        if (!loaderEl || typeof bootstrap === "undefined") {
            return null;
        }

        return bootstrap.Modal.getOrCreateInstance(loaderEl);
    }

    function submitToMake(endpoint, data) {
        const payload = new URLSearchParams();

        Object.keys(data).forEach(function (key) {
            const value = data[key];
            payload.append(key, value === undefined || value === null ? "" : String(value));
        });

        return fetch(endpoint, {
            method: "POST",
            mode: "no-cors",
            body: payload
        });
    }

    function createLeadId() {
        try {
            if (window.crypto && typeof window.crypto.randomUUID === "function") {
                return window.crypto.randomUUID();
            }
        } catch (e) {
            /* fall through */
        }

        return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
            const r = Math.random() * 16 | 0;
            const v = c === "x" ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    function getDeviceType() {
        const ua = navigator.userAgent || "";

        if (/iPad|Tablet|PlayBook|Silk/i.test(ua) ||
            (/Android/i.test(ua) && !/Mobile/i.test(ua)) ||
            (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) {
            return "tablet";
        }

        if (/Mobi|Android|iPhone|iPod|Windows Phone/i.test(ua)) {
            return "mobile";
        }

        return "desktop";
    }

    function getAttribution() {
        let data = {};

        try {
            if (window.HanachalTracking && typeof window.HanachalTracking.getAttribution === "function") {
                data = window.HanachalTracking.getAttribution() || {};
            }
        } catch (e) {
            data = {};
        }

        const out = {};

        ATTRIBUTION_KEYS.forEach(function (key) {
            out[key] = data[key] ? String(data[key]) : "";
        });

        return out;
    }

    function getContext(leadId) {
        return {
            lead_id: leadId,
            page_url: window.location.href,
            page_title: document.title || "",
            device_type: getDeviceType(),
            browser_language: navigator.language || ""
        };
    }

    function pushLeadEvent(data) {
        try {
            window.dataLayer = window.dataLayer || [];
            window.dataLayer.push(data);
        } catch (e) {
            /* analytics must never break the form */
        }
    }

    /* ---------- international phone input ---------- */

    let iti = null;
    const phoneInput = document.getElementById("phone");

    function initPhoneInput() {
        if (!phoneInput) {
            return;
        }

        phoneInput.setAttribute("type", "tel");
        phoneInput.setAttribute("inputmode", "tel");
        phoneInput.setAttribute("autocomplete", "tel");
        phoneInput.setAttribute("placeholder", "Phone Number");

        phoneInput.setAttribute("maxlength", "25");

        // Digits only (plus the usual phone separators). Letters and other characters are removed as they are typed or pasted.
        // We don't use the library's strictMode, because it silently cuts long input (e.g. "972501234567") into a different, wrong number.
        phoneInput.addEventListener("input", function () {
            const cleaned = phoneInput.value.replace(/[^\d\s()+\-.]/g, "");

            if (cleaned !== phoneInput.value) {
                phoneInput.value = cleaned;
            }
        });

        if (typeof window.intlTelInput !== "function") {
            return;
        }

        try {
            iti = window.intlTelInput(phoneInput, {
                initialCountry: "il",
                countryOrder: ["il", "us", "gb", "fr", "ca"],
                separateDialCode: true,
                strictMode: false,
                validationNumberTypes: PHONE_NUMBER_TYPES, // accept mobile AND landline numbers (the default accepts mobile only)
                autoPlaceholder: "off",
                loadUtils: function () {
                    return import(PHONE_UTILS_URL);
                }
            });
        } catch (e) {
            iti = null;
        }
    }

    initPhoneInput();

    function waitForPhoneUtils() {
        if (!iti || !iti.promise) {
            return Promise.resolve();
        }

        return Promise.race([
            iti.promise.catch(function () {}),
            new Promise(function (resolve) { setTimeout(resolve, 4000); })
        ]);
    }

    function getUtils() {
        return window.intlTelInput && window.intlTelInput.utils ? window.intlTelInput.utils : null;
    }

    // Returns { valid, country_code, phone, full_phone, phone_country, phone_national_format, phone_verified }
    // phone_verified = "yes" when the number is in a range that is actually assigned in that country (Google
    // libphonenumber data); "no" means it has a valid mobile shape and was accepted, but is worth a quick check.
    function resolvePhone() {
        const raw = (phoneInput ? phoneInput.value : "").trim();
        const digits = raw.replace(/\D/g, "");
        const utils = getUtils();

        if (!digits) {
            return { valid: false, empty: true };
        }

        if (iti && utils) {
            // Accept a number when it is a real, assigned number in that country (precise check, mobile or landline),
            // or when it has exactly the right shape for a mobile number there. This blocks duplicated country codes,
            // missing/extra digits and letters, without rejecting a genuine new mobile range the data doesn't know yet.
            const isAcceptable = function (number, iso2) {
                return !!(utils.isValidNumber(number, iso2, PHONE_NUMBER_TYPES) ||
                    utils.isPossibleNumber(number, iso2, ["MOBILE"]));
            };
            const selectedIso2 = function () {
                return (iti.getSelectedCountryData() || {}).iso2;
            };

            let valid = isAcceptable(iti.getNumber(), selectedIso2());

            if (!valid) {
                const dialCode = (iti.getSelectedCountryData() || {}).dialCode || "";
                const candidates = [];

                // User typed the country code without "+", e.g. 972501234567
                if (raw.charAt(0) !== "+" && dialCode && digits.indexOf(dialCode) === 0) {
                    candidates.push("+" + digits);
                }

                // User typed country code + national leading 0, e.g. +972 050-123-4567
                if (dialCode && digits.indexOf(dialCode + "0") === 0) {
                    candidates.push("+" + dialCode + digits.substring(dialCode.length + 1));
                }

                for (let i = 0; i < candidates.length; i++) {
                    if (isAcceptable(candidates[i], selectedIso2())) {
                        iti.setNumber(candidates[i]);
                        valid = isAcceptable(iti.getNumber(), selectedIso2());

                        if (valid) {
                            break;
                        }
                    }
                }
            }

            if (!valid) {
                return { valid: false };
            }

            const e164 = iti.getNumber(utils.numberFormat.E164);
            const country = iti.getSelectedCountryData() || {};
            const dial = String(country.dialCode || "");

            if (!dial || e164.indexOf("+" + dial) !== 0) {
                return { valid: false };
            }

            return {
                valid: true,
                country_code: "+" + dial,
                phone: e164.substring(dial.length + 1),
                full_phone: e164,
                phone_country: String(country.iso2 || "").toUpperCase(),
                phone_national_format: iti.getNumber(utils.numberFormat.NATIONAL) || "",
                phone_verified: utils.isValidNumber(e164, country.iso2, PHONE_NUMBER_TYPES) ? "yes" : "no"
            };
        }

        // Fallback if the validation library could not load: basic sanity checks only.
        const fallbackCountry = iti ? (iti.getSelectedCountryData() || {}) : { dialCode: "972", iso2: "il" };
        const fallbackDial = String(fallbackCountry.dialCode || "972");
        let national = digits;

        if (raw.charAt(0) === "+" || national.indexOf(fallbackDial) === 0 && national.length > 10) {
            national = national.substring(fallbackDial.length);
        }

        national = national.replace(/^0+/, "");

        if (national.length < 6 || national.length > 13) {
            return { valid: false };
        }

        return {
            valid: true,
            country_code: "+" + fallbackDial,
            phone: national,
            full_phone: "+" + fallbackDial + national,
            phone_country: String(fallbackCountry.iso2 || "").toUpperCase(),
            phone_national_format: "",
            phone_verified: "no"
        };
    }

    /* ---------- newsletter name field (pages that don't have it in the HTML) ---------- */

    function ensureNewsletterNameField() {
        const newsletterEmail = $("#newsletterForm #email_id");

        if (!newsletterEmail.length || $("#newsletter_full_name").length) {
            return;
        }

        newsletterEmail.before(
            '<div class="mb-3">' +
                '<input type="text" id="newsletter_full_name" name="full_name" class="form-control" placeholder="Full Name" autocomplete="name" required>' +
                '<small class="text-danger error" id="newsletter_full_name_error"></small>' +
            '</div>'
        );
    }

    ensureNewsletterNameField();

    /* ---------- contact form ---------- */

    let contactSubmitting = false;

    $("#contact_form").submit(function (e) {
        e.preventDefault();

        if (contactSubmitting) {
            return false;
        }

        $(".error").html("");
        $("#responseMsg").html("");

        const first_name = $("#first_name").val().trim();
        const last_name = $("#last_name").val().trim();
        const email = $("#email").val().trim();
        const msg = $("#msg").val().trim();
        const news = $("#formCheckDefault").is(":checked") ? "Yes" : "No";

        contactSubmitting = true;

        waitForPhoneUtils().then(function () {
            let valid = true;
            const phoneResult = resolvePhone();

            if (first_name == "") {
                $("#first_name_error").html("First name is required");
                valid = false;
            }

            if (last_name == "") {
                $("#last_name_error").html("Last name is required");
                valid = false;
            }

            if (phoneResult.empty) {
                $("#phone_error").html("Phone number is required");
                valid = false;
            } else if (!phoneResult.valid) {
                $("#phone_error").html("Please enter a valid phone number");
                valid = false;
            }

            if (email == "") {
                $("#email_error").html("Email is required");
                valid = false;
            } else if (!isValidEmail(email)) {
                $("#email_error").html("Enter valid email address");
                valid = false;
            }

            if (!valid) {
                contactSubmitting = false;
                return;
            }

            const loader = getLoader();

            if (loader) {
                loader.show();
            }

            const contactSubmittedAt = new Date().toISOString();
            const leadId = createLeadId();
            const attribution = getAttribution();
            const context = getContext(leadId);

            const contactPayload = Object.assign({
                form_type: "contact_inquiry",
                first_name: first_name,
                last_name: last_name,
                country_code: phoneResult.country_code,
                phone: phoneResult.phone,
                full_phone: phoneResult.full_phone,
                email: email,
                message: msg,
                newsletter_preference: news,
                source_page: window.location.href,
                submitted_at: contactSubmittedAt,
                phone_country: phoneResult.phone_country,
                phone_national_format: phoneResult.phone_national_format,
                phone_verified: phoneResult.phone_verified
            }, context, attribution);

            submitToMake(CONTACT_FORM_ENDPOINT, contactPayload).then(function () {
                if (news == "Yes") {
                    submitToMake(NEWSLETTER_ENDPOINT, Object.assign({
                        form_type: "contact_newsletter_opt_in",
                        email: email,
                        first_name: first_name,
                        last_name: last_name,
                        country_code: phoneResult.country_code,
                        phone: phoneResult.phone,
                        full_phone: phoneResult.full_phone,
                        source_page: window.location.href,
                        submitted_at: contactSubmittedAt
                    }, context, attribution)).catch(function () {});
                }

                pushLeadEvent({
                    event: "generate_lead",
                    form_type: "contact_inquiry",
                    lead_id: leadId,
                    lead_source: attribution.lead_source,
                    last_channel: attribution.last_channel,
                    last_utm_source: attribution.last_utm_source,
                    last_utm_medium: attribution.last_utm_medium,
                    last_utm_campaign: attribution.last_utm_campaign,
                    last_campaign_code: attribution.last_campaign_code,
                    first_channel: attribution.first_channel,
                    first_utm_source: attribution.first_utm_source,
                    first_campaign_code: attribution.first_campaign_code,
                    gclid: attribution.gclid,
                    fbclid: attribution.fbclid,
                    user_data: {
                        email: email,
                        phone_number: phoneResult.full_phone,
                        first_name: first_name,
                        last_name: last_name
                    }
                });

                if (loader) {
                    loader.hide();
                }

                showSuccessPopup(successMessage);
                $("#contact_form")[0].reset();

                if (iti) {
                    iti.setNumber("");
                    iti.setCountry("il");
                }

                contactSubmitting = false;
            }).catch(function () {
                if (loader) {
                    loader.hide();
                }

                showAlert("#responseMsg", "danger", "Something went wrong. Please try again.");
                contactSubmitting = false;
            });
        });

        return false;
    });

    /* ---------- newsletter form ---------- */

    $("#newsletterForm").submit(function (e) {
        e.preventDefault();

        const full_name = $("#newsletter_full_name").val().trim();
        const email = $("#email_id").val().trim();
        $("#result").html("");
        $("#newsletter_full_name_error").html("");

        if (full_name == "") {
            $("#newsletter_full_name_error").html("Full name is required");
            return false;
        }

        if (email == "") {
            showInlineError("#result", "Email is required");
            return false;
        }

        if (!isValidEmail(email)) {
            showInlineError("#result", "Enter valid email address");
            return false;
        }

        const leadId = createLeadId();
        const attribution = getAttribution();

        submitToMake(NEWSLETTER_ENDPOINT, Object.assign({
            form_type: "newsletter_signup",
            full_name: full_name,
            email: email,
            source_page: window.location.href,
            submitted_at: new Date().toISOString()
        }, getContext(leadId), attribution)).then(function () {
            pushLeadEvent({
                event: "newsletter_signup",
                form_type: "newsletter_signup",
                lead_id: leadId,
                lead_source: attribution.lead_source,
                last_channel: attribution.last_channel,
                last_utm_source: attribution.last_utm_source,
                last_utm_medium: attribution.last_utm_medium,
                last_utm_campaign: attribution.last_utm_campaign,
                last_campaign_code: attribution.last_campaign_code,
                first_channel: attribution.first_channel,
                first_utm_source: attribution.first_utm_source,
                first_campaign_code: attribution.first_campaign_code,
                gclid: attribution.gclid,
                fbclid: attribution.fbclid,
                user_data: {
                    email: email
                }
            });

            $("#newsletterForm")[0].reset();
            showSuccessPopup(newsletterSuccessMessage);
        }).catch(function () {
            showInlineError("#result", "Something went wrong. Please try again.");
        });
    });
});
