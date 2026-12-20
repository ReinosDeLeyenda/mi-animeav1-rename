(function () {
    "use strict";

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

        const partes = window.location.pathname
            .split("/")
            .filter(Boolean);

        const ultimo = partes[partes.length - 1] || "";

        const episodio = /^\d+$/.test(ultimo)
            ? ultimo
            : "";

        if (!nombreAnime) {
            return "";
        }

        return episodio
            ? `${nombreAnime} - ${episodio}`
            : nombreAnime;
    }

    function modificarEnlaces() {
        const titulo = obtenerDatosEpisodio();

        if (!titulo) return;

        const enlaces = document.querySelectorAll(
            '.btn.btn-sm.btn-soft.justify-between'
        );

        enlaces.forEach(enlace => {
            const url = enlace.href;

            if (
                !url.includes("mega.nz") &&
                !url.includes("1fichier.com") &&
                !url.includes("mp4upload.com") &&
                !url.includes("transfer.it")
            ) {
                return;
            }

            if (url.includes("jd_name=")) {
                return;
            }

            try {
                const urlObj = new URL(url);

                let nuevaUrl;

                if (url.includes("mega.nz")) {
                    nuevaUrl =
                        urlObj.origin +
                        urlObj.pathname +
                        urlObj.hash +
                        "jd_name=" +
                        encodeURIComponent(titulo);
                } else {
                    nuevaUrl =
                        urlObj.origin +
                        urlObj.pathname +
                        urlObj.search +
                        (urlObj.search ? "&" : "?") +
                        "jd_name=" +
                        encodeURIComponent(titulo);
                }

                enlace.href = nuevaUrl;

            } catch (err) {
                console.error(err);
            }
        });
    }

    function agregarBotonesJD() {
        const titulo = obtenerDatosEpisodio();

        if (!titulo) return;

        const enlaces = document.querySelectorAll(
            '.btn.btn-sm.btn-soft.justify-between'
        );

        enlaces.forEach(enlace => {

            if (enlace.dataset.jdBoton) {
                return;
            }

            const url = enlace.href;

            if (
                !url.includes("mega.nz") &&
                !url.includes("1fichier.com") &&
                !url.includes("mp4upload.com") &&
                !url.includes("transfer.it")
            ) {
                return;
            }

            enlace.dataset.jdBoton = "1";

            const btn = document.createElement("button");

            btn.type = "button";
            btn.textContent = "📥 JD";
            btn.title = `Enviar "${titulo}" a JDownloader`;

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

                chrome.runtime.sendMessage({
                    accion: "enviarJD",
                    url: enlace.href,
                    titulo: titulo
                });
            });

            enlace.parentNode.insertBefore(
                btn,
                enlace.nextSibling
            );
        });
    }

    function actualizar() {
        modificarEnlaces();
        agregarBotonesJD();
    }

    actualizar();
    setInterval(actualizar, 1000);
})();