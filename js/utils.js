window.Utils = (function () {
    "use strict";

    var ESC_MAP = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    };

    function sha256(ascii) {
        function rightRotate(value, amount) {
            return (value >>> amount) | (value << (32 - amount));
        }

        var maxWord = Math.pow(2, 32);
        var length = ascii.length;
        var asciiBitLength = length * 8;
        var words = [];
        var i;
        var j;
        var result = "";
        var hash = sha256.h = sha256.h || [];
        var k = sha256.k = sha256.k || [];
        var primeCounter = k.length;
        var isComposite = {};

        for (var candidate = 2; primeCounter < 64; candidate++) {
            if (!isComposite[candidate]) {
                for (i = 0; i < 313; i += candidate) {
                    isComposite[i] = candidate;
                }
                hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
                k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
            }
        }

        ascii += "\x80";
        while ((ascii.length % 64) - 56) {
            ascii += "\x00";
        }

        for (i = 0; i < ascii.length; i++) {
            j = ascii.charCodeAt(i);
            if (j >> 8) {
                return undefined;
            }
            words[i >> 2] |= j << (((3 - i) % 4) * 8);
        }
        words[words.length] = (asciiBitLength / maxWord) | 0;
        words[words.length] = asciiBitLength;

        for (j = 0; j < words.length;) {
            var w = words.slice(j, j += 16);
            var oldHash = hash.slice(0, 8);
            for (i = 0; i < 64; i++) {
                var w15 = w[i - 15];
                var w2 = w[i - 2];
                var a = hash[0];
                var e = hash[4];
                var temp1 = hash[7]
                    + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
                    + ((e & hash[5]) ^ (~e & hash[6]))
                    + k[i]
                    + (w[i] = (i < 16) ? w[i] : (
                        w[i - 16]
                        + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
                        + w[i - 7]
                        + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
                    ) | 0);
                var temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
                    + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
                hash = [(temp1 + temp2) | 0].concat(hash);
                hash[4] = (hash[4] + temp1) | 0;
            }
            for (i = 0; i < 8; i++) {
                hash[i] = (hash[i] + oldHash[i]) | 0;
            }
        }

        for (i = 0; i < 8; i++) {
            for (j = 3; j + 1; j--) {
                var b = (hash[i] >> (j * 8)) & 255;
                result += ((b < 16) ? 0 : "") + b.toString(16);
            }
        }
        return result;
    }

    function sanitizeForHash(value) {
        return String(value).replace(/[^\x20-\x7E]/g, "");
    }

    function hashPassword(password, salt) {
        return sha256(sanitizeForHash(salt) + ":" + sanitizeForHash(password));
    }

    function uid() {
        return "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 9);
    }

    function randomSalt() {
        return Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
    }

    function esc(value) {
        return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
            return ESC_MAP[char];
        });
    }

    function fmtDate(iso) {
        if (!iso) {
            return "";
        }
        var date = new Date(iso);
        if (isNaN(date.getTime())) {
            return "";
        }
        return date.toLocaleDateString("es-ES", {
            year: "numeric",
            month: "long",
            day: "numeric"
        });
    }

    function fmtDateTime(iso) {
        if (!iso) {
            return "";
        }
        var date = new Date(iso);
        if (isNaN(date.getTime())) {
            return "";
        }
        return date.toLocaleString("es-ES", {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function todayISO() {
        var now = new Date();
        var month = String(now.getMonth() + 1).padStart(2, "0");
        var day = String(now.getDate()).padStart(2, "0");
        return now.getFullYear() + "-" + month + "-" + day;
    }

    function $(selector, root) {
        return (root || document).querySelector(selector);
    }

    function $$(selector, root) {
        return Array.prototype.slice.call((root || document).querySelectorAll(selector));
    }

    function toast(message, type) {
        type = type || "info";
        var container = $("#toast-container");
        if (!container) {
            return;
        }
        var element = document.createElement("div");
        element.className = "toast toast-" + type;
        element.textContent = message;
        container.appendChild(element);
        setTimeout(function () {
            element.remove();
        }, 4000);
    }

    function readFileAsText(file) {
        return new Promise(function (resolve, reject) {
            var reader = new FileReader();
            reader.onload = function () {
                resolve(reader.result);
            };
            reader.onerror = function () {
                reject(reader.error);
            };
            reader.readAsText(file);
        });
    }

    function download(filename, text, mimeType) {
        var mime = mimeType || "text/plain";
        var blob = new Blob([text], { type: mime });
        var url = URL.createObjectURL(blob);
        var link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(function () {
            URL.revokeObjectURL(url);
        }, 1000);
    }

    return {
        sha256: sha256,
        hashPassword: hashPassword,
        uid: uid,
        randomSalt: randomSalt,
        esc: esc,
        fmtDate: fmtDate,
        fmtDateTime: fmtDateTime,
        todayISO: todayISO,
        $: $,
        $$: $$,
        toast: toast,
        readFileAsText: readFileAsText,
        download: download
    };
})();
