(function () {
    "use strict";

    const HOSTER_DOMAINS = [
        "mega.nz",
        "1fichier.com",
        "mp4upload.com",
        "transfer.it"
    ];

    const LINK_SELECTOR = ".btn.btn-sm.btn-soft.justify-between";
    const AUTO_OPEN_KEY = "jd_reopen_download_modal";
    const AUTO_OPEN_PREFIX = "JD_AUTO:";
    const AUTO_OPEN_TTL_MS = 15000;

    let actualizando = false;
    let observer = null;
    let intentosAutoAbrir = 0;
    let ultimoClickAutoAbrir = 0;

    function esHosterSoportado(url) {
        return HOSTER_DOMAINS.some(dominio => url.includes(dominio));
    }

    function setAutoOpenFlag() {
        const payload = JSON.stringify({ open: 1, ts: Date.now() });
        try { sessionStorage.setItem(AUTO_OPEN_KEY, payload); } catch {}
        try { window.name = AUTO_OPEN_PREFIX + payload; } catch {}
    }

    function hasAutoOpenFlag() {
        const candidatos = [];
        try {
            const raw = sessionStorage.getItem(AUTO_OPEN_KEY);
            if (raw) candidatos.push(JSON.parse(raw));
        } catch {}
        try {
            if (typeof window.name === "string" && window.name.startsWith(AUTO_OPEN_PREFIX)) {
                candidatos.push(JSON.parse(window.name.slice(AUTO_OPEN_PREFIX.length)));
            }
        } catch {}

        const vigente = candidatos.find(
            item => item && item.open === 1 && (Date.now() - item.ts) < AUTO_OPEN_TTL_MS
        );

        if (!vigente && candidatos.length > 0) {
            clearAutoOpenFlag();
            return false;
        }
        return Boolean(vigente);
    }

    function clearAutoOpenFlag() {
        try { sessionStorage.removeItem(AUTO_OPEN_KEY); } catch {}
        try {
            if (typeof window.name === "string" && window.name.startsWith(AUTO_OPEN_PREFIX)) {
                window.name = "";
            }
        } catch {}
    }

    function obtenerPartesRuta() {
        const partes = window.location.pathname
            .split("/")
            .filter(Boolean);

        const ultimo = partes[partes.length - 1] || "";
        const episodioNum = /^\d+$/.test(ultimo) ? Number(ultimo) : null;
        const basePath = episodioNum !== null
            ? "/" + partes.slice(0, -1).join("/")
            : "/" + partes.join("/");

        return { partes, episodioNum, basePath };
    }

    function obtenerDatosEpisodio() {
        const enlacesSerie = [
            ...document.querySelectorAll('a[href^="/media/"]')
        ];

        const enlaceSerie = enlacesSerie.find(a => {
            const txt = a.textContent.trim();
            return txt &&
                !/^\d+$/.test(txt) &&
                !/^anterior$/i.test(txt) &&
                !/^siguiente$/i.test(txt);
        });

        const nombreAnime = enlaceSerie
            ? enlaceSerie.textContent.trim()
            : "";

        const { episodioNum } = obtenerPartesRuta();
        const episodio = episodioNum !== null ? String(episodioNum) : "";

        if (!nombreAnime) {
            return "";
        }

        return episodio
            ? `${nombreAnime} - ${episodio}`
            : nombreAnime;
    }

    function obtenerEnlacesDescarga() {
        const porClase = [...document.querySelectorAll(LINK_SELECTOR)];
        const filtradosPorClase = porClase.filter(el => {
            const href = el.dataset.jdOriginalHref || el.href || "";
            return esHosterSoportado(href);
        });

        if (filtradosPorClase.length > 0) {
            return filtradosPorClase;
        }

        return [...document.querySelectorAll("a[href]")].filter(a => {
            if (a.dataset.jdNav) return false;
            const href = a.dataset.jdOriginalHref || a.href || "";
            return esHosterSoportado(href);
        });
    }

    function buscarEnlaceNavegacion(direccion) {
        const { episodioNum, basePath } = obtenerPartesRuta();
        const objetivo = direccion === "prev" ? -1 : 1;

        const candidatos = [...document.querySelectorAll("a[href]")].filter(a => {
            const href = a.getAttribute("href") || "";
            if (!href.includes("/media/") && !/\/\d+\/?$/.test(href)) return false;
            if (a.dataset.jdNav) return false;

            const txt = a.textContent.trim().toLowerCase();
            const aria = (a.getAttribute("aria-label") || "").toLowerCase();

            if (direccion === "prev") {
                return txt.includes("anterior") || txt.includes("prev") || aria.includes("anterior") || aria.includes("prev");
            }
            return txt.includes("siguiente") || txt.includes("next") || aria.includes("siguiente") || aria.includes("next");
        });

        if (candidatos.length > 0) {
            return candidatos[0].href;
        }

        if (episodioNum !== null) {
            const siguienteNum = episodioNum + objetivo;
            if (siguienteNum >= 1) {
                return `${window.location.origin}${basePath}/${siguienteNum}`;
            }
        }

        return null;
    }

    function encontrarContenedorModal() {
        const modales = [...document.querySelectorAll('[role="dialog"], .modal, [class*="modal"]')];
        const modalActivo = modales.find(el => {
            const rect = el.getBoundingClientRect();
            const visible = rect.width > 200 && rect.height > 150;
            const tieneDescargas = el.querySelector(
                `${LINK_SELECTOR}, a[href*="mega.nz"], a[href*="1fichier.com"], a[href*="mp4upload.com"], a[href*="transfer.it"]`
            );
            return visible && tieneDescargas;
        });

        if (modalActivo) return modalActivo;

        const textoModal = [...document.querySelectorAll("div, section")].find(el => {
            const txt = el.textContent || "";
            return txt.includes("Descargar Episodio") &&
                txt.includes("Servidores de Descarga") &&
                el.querySelector(`${LINK_SELECTOR}, a[href*="mega.nz"], a[href*="1fichier.com"]`);
        });

        return textoModal || null;
    }

    function buscarBotonAbrirModal() {
        const exactos = [...document.querySelectorAll('button[aria-label="Descargar"], [role="button"][aria-label="Descargar"]')];
        const visibleExacto = exactos.find(el => {
            if (el.disabled) return false;
            const rect = el.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
        });
        if (visibleExacto) return visibleExacto;

        const candidatos = [...document.querySelectorAll("button, [role='button'], a")];
        return candidatos.find(el => {
            if (el.dataset.jdNav || el.classList.contains("jd-send-btn") || el.disabled) return false;
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) return false;

            const aria = (el.getAttribute("aria-label") || "").trim().toLowerCase();
            const title = (el.getAttribute("title") || "").trim().toLowerCase();
            const texto = (el.textContent || "").trim().toLowerCase();
            return aria.includes("descargar") || title.includes("descargar") || texto === "descargar";
        }) || null;
    }

    function intentarReabrirModal() {
        if (!hasAutoOpenFlag()) return;

        if (encontrarContenedorModal()) {
            clearAutoOpenFlag();
            intentosAutoAbrir = 0;
            return;
        }

        const ahora = Date.now();
        if (ahora - ultimoClickAutoAbrir < 700) return;

        const trigger = buscarBotonAbrirModal();
        if (trigger) {
            ultimoClickAutoAbrir = ahora;
            intentosAutoAbrir += 1;
            trigger.click();
        }

        if (intentosAutoAbrir >= 8) {
            clearAutoOpenFlag();
            intentosAutoAbrir = 0;
        }
    }

    function limpiarParametroJdName(urlStr) {
        try {
            const urlObj = new URL(urlStr);
            urlObj.searchParams.delete("jd_name");

            if (urlObj.hash && urlObj.hash.includes("jd_name=")) {
                urlObj.hash = urlObj.hash.replace(/([&?]|)jd_name=[^&]*/g, "");
            }

            return urlObj.toString();
        } catch {
            return urlStr;
        }
    }

    function modificarEnlaces() {
        const titulo = obtenerDatosEpisodio();
        if (!titulo) return;

        const enlaces = obtenerEnlacesDescarga();

        enlaces.forEach(enlace => {
            const rawHref = enlace.dataset.jdOriginalHref || enlace.href;
            if (!rawHref || !esHosterSoportado(rawHref)) {
                return;
            }

            const baseLimpia = limpiarParametroJdName(rawHref);
            enlace.dataset.jdOriginalHref = baseLimpia;

            try {
                const urlObj = new URL(baseLimpia);
                let nuevaUrl;

                if (baseLimpia.includes("mega.nz")) {
                    const sep = urlObj.hash.includes("?") ? "&" : "";
                    nuevaUrl =
                        urlObj.origin +
                        urlObj.pathname +
                        urlObj.hash +
                        sep +
                        "jd_name=" +
                        encodeURIComponent(titulo);
                } else {
                    const sep = urlObj.search ? "&" : "?";
                    nuevaUrl =
                        urlObj.origin +
                        urlObj.pathname +
                        urlObj.search +
                        sep +
                        "jd_name=" +
                        encodeURIComponent(titulo);
                }

                if (enlace.href !== nuevaUrl) {
                    enlace.href = nuevaUrl;
                }
            } catch (err) {
                console.error("[AnimeAV1 JD]", err);
            }
        });
    }

    function agregarBotonesJD() {
        const titulo = obtenerDatosEpisodio();
        if (!titulo) return;

        const enlaces = obtenerEnlacesDescarga();

        enlaces.forEach(enlace => {
            const url = enlace.dataset.jdOriginalHref || enlace.href;
            if (!url || !esHosterSoportado(url)) {
                return;
            }

            let btn = enlace.nextElementSibling;
            if (!btn || !btn.classList || !btn.classList.contains("jd-send-btn")) {
                btn = document.createElement("button");
                btn.type = "button";
                btn.className = "jd-send-btn";
                btn.textContent = "📥 JD";
                btn.style.cssText =
                    "margin-left:8px;" +
                    "padding:2px 8px;" +
                    "background:#2563eb;" +
                    "color:#fff;" +
                    "border:none;" +
                    "border-radius:4px;" +
                    "cursor:pointer;" +
                    "font-size:12px;" +
                    "font-weight:bold;";

                btn.addEventListener("click", function (e) {
                    e.preventDefault();
                    e.stopPropagation();

                    const tituloActual = obtenerDatosEpisodio() || titulo;
                    const enlaceActual = enlace.href;

                    if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.sendMessage) {
                        try {
                            chrome.runtime.sendMessage({
                                accion: "enviarJD",
                                url: enlaceActual,
                                titulo: tituloActual
                            });
                        } catch (err) {
                            console.error("[AnimeAV1 JD]", err);
                        }
                    }
                });

                if (enlace.parentNode) {
                    enlace.parentNode.insertBefore(btn, enlace.nextSibling);
                }
            }

            btn.title = `Enviar "${titulo}" a JDownloader`;
        });
    }

    function crearBotonNav(texto, direccion, onClick) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.jdNav = direccion;
        btn.textContent = texto;
        btn.style.cssText =
            "padding:8px 14px;" +
            "border-radius:8px;" +
            "border:1px solid rgba(148,163,184,0.35);" +
            "background:rgba(30,41,59,0.9);" +
            "color:#f8fafc;" +
            "font-size:13px;" +
            "font-weight:600;" +
            "cursor:pointer;" +
            "white-space:nowrap;";

        btn.addEventListener("mouseenter", () => {
            if (!btn.disabled) btn.style.background = "rgba(37,99,235,0.85)";
        });
        btn.addEventListener("mouseleave", () => {
            if (!btn.disabled) btn.style.background = "rgba(30,41,59,0.9)";
        });

        btn.addEventListener("click", e => {
            e.preventDefault();
            e.stopPropagation();
            onClick();
        });

        return btn;
    }

    function navegarEpisodio(direccion) {
        const destino = buscarEnlaceNavegacion(direccion);
        if (!destino) return;

        setAutoOpenFlag();
        window.location.href = destino;
    }

    function insertarBarraNavegacionModal() {
        const modal = encontrarContenedorModal();
        if (!modal) return;

        const titulo = obtenerDatosEpisodio() || document.title.replace(/\s*-\s*Descargas.*$/i, "").trim();
        let barra = modal.querySelector("#jd-episode-nav-bar");

        if (!barra) {
            barra = document.createElement("div");
            barra.id = "jd-episode-nav-bar";
            barra.style.cssText =
                "display:flex;" +
                "align-items:center;" +
                "justify-content:space-between;" +
                "gap:12px;" +
                "padding:10px 14px;" +
                "margin:10px 0 14px 0;" +
                "border-radius:10px;" +
                "border:1px solid rgba(59,130,246,0.55);" +
                "background:rgba(15,23,42,0.85);";

            const btnPrev = crearBotonNav("< Anterior", "prev", () => navegarEpisodio("prev"));
            const label = document.createElement("div");
            label.className = "jd-episode-title";
            label.style.cssText =
                "flex:1;" +
                "text-align:center;" +
                "color:#f1f5f9;" +
                "font-size:14px;" +
                "font-weight:700;" +
                "overflow:hidden;" +
                "text-overflow:ellipsis;" +
                "white-space:nowrap;";

            const btnNext = crearBotonNav("Siguiente >", "next", () => navegarEpisodio("next"));

            barra.appendChild(btnPrev);
            barra.appendChild(label);
            barra.appendChild(btnNext);

            const ancla = modal.querySelector('[class*="header"], h2, h3') || modal.firstElementChild;
            if (ancla && ancla.parentNode) {
                ancla.insertAdjacentElement("afterend", barra);
            } else {
                modal.prepend(barra);
            }
        }

        const label = barra.querySelector(".jd-episode-title");
        if (label && titulo && label.textContent !== titulo) {
            label.textContent = titulo;
        }

        const prevUrl = buscarEnlaceNavegacion("prev");
        const nextUrl = buscarEnlaceNavegacion("next");

        const btnPrev = barra.querySelector('[data-jd-nav="prev"]');
        const btnNext = barra.querySelector('[data-jd-nav="next"]');

        if (btnPrev) {
            btnPrev.disabled = !prevUrl;
            btnPrev.style.opacity = prevUrl ? "1" : "0.4";
            btnPrev.style.cursor = prevUrl ? "pointer" : "not-allowed";
        }
        if (btnNext) {
            btnNext.disabled = !nextUrl;
            btnNext.style.opacity = nextUrl ? "1" : "0.4";
            btnNext.style.cursor = nextUrl ? "pointer" : "not-allowed";
        }
    }

    function actualizar() {
        if (actualizando) return;
        actualizando = true;

        try {
            if (observer) observer.disconnect();
            intentarReabrirModal();
            modificarEnlaces();
            agregarBotonesJD();
            insertarBarraNavegacionModal();
        } finally {
            if (observer && document.body) {
                observer.observe(document.body, { childList: true, subtree: true });
            }
            actualizando = false;
        }
    }

    actualizar();

    if (document.body) {
        observer = new MutationObserver(() => {
            actualizar();
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }

    setInterval(actualizar, 1500);
})();