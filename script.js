/* =========================================================
   Solo Frenos Automotrices — script.js
   Menú móvil + carrusel de servicios
   ========================================================= */

(function () {
  "use strict";

  /* ---------- Menú móvil ---------- */
  const btnMenu = document.querySelector(".menu-btn");
  const nav = document.getElementById("nav-principal");

  if (btnMenu && nav) {
    const cerrar = () => {
      btnMenu.setAttribute("aria-expanded", "false");
      btnMenu.setAttribute("aria-label", "Abrir menú");
      nav.classList.remove("abierta");
    };

    btnMenu.addEventListener("click", () => {
      const abierta = btnMenu.getAttribute("aria-expanded") === "true";
      if (abierta) {
        cerrar();
      } else {
        btnMenu.setAttribute("aria-expanded", "true");
        btnMenu.setAttribute("aria-label", "Cerrar menú");
        nav.classList.add("abierta");
      }
    });

    nav.addEventListener("click", (e) => {
      if (e.target.closest("a")) cerrar();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") cerrar();
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 820) cerrar();
    });
  }

  /* ---------- Carrusel de servicios ---------- */
  const pista = document.getElementById("pista");
  const carrusel = document.querySelector(".carrusel");
  if (!pista || !carrusel) return;

  const flechas = carrusel.querySelectorAll(".flecha");
  const puntos = carrusel.querySelectorAll(".punto");
  const total = puntos.length;

  const reducido = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reloj = null;
  let usuarioDecidio = false;
  let actual = 0;

  const tarjeta = () => pista.querySelector(".tarjeta");
  const paso = () => {
    const t = tarjeta();
    if (!t) return pista.clientWidth;
    const gap = parseFloat(getComputedStyle(pista).columnGap) || 0;
    return t.getBoundingClientRect().width + gap;
  };

  const rangoScroll = () => Math.max(0, pista.scrollWidth - pista.clientWidth);
  const indice = () => Math.round(pista.scrollLeft / paso());

  /* Última posición alcanzable: solo tiene sentido marcar los puntos
     a los que el carrusel realmente puede llegar. */
  const ultimoIndice = () => {
    const p = paso();
    if (!p) return 0;
    return Math.max(0, Math.min(total - 1, Math.round(rangoScroll() / p)));
  };

  const sincronizar = () => {
    const max = ultimoIndice();
    let i = Math.min(max, Math.max(0, indice()));
    if (pista.scrollLeft >= rangoScroll() - 2) i = max;

    puntos.forEach((p, k) => {
      const activo = k === i;
      p.classList.toggle("activo", activo);
      p.parentElement.hidden = k > max;
      if (activo) p.setAttribute("aria-current", "true");
      else p.removeAttribute("aria-current");
    });

    flechas.forEach((f) => {
      f.disabled = f.dataset.dir === "-1" ? i === 0 : i === max;
    });

    actual = i;
    return i;
  };

  const moverA = (i) => {
    const max = ultimoIndice();
    const destino = Math.max(0, Math.min(max, i));
    pista.scrollTo({
      left: destino * paso(),
      behavior: reducido.matches ? "auto" : "smooth"
    });
  };

  /* Flechas y puntos */
  flechas.forEach((f) => {
    f.addEventListener("click", () => {
      usuarioDecidio = true;
      detener();
      moverA(actual + Number(f.dataset.dir));
    });
  });

  puntos.forEach((p) => {
    p.addEventListener("click", () => {
      usuarioDecidio = true;
      detener();
      moverA(Number(p.dataset.idx));
    });
  });

  /* Sincroniza puntos al hacer scroll (manual o arrastre) */
  let pedido = null;
  pista.addEventListener("scroll", () => {
    if (pedido) return;
    pedido = requestAnimationFrame(() => {
      sincronizar();
      pedido = null;
    });
  }, { passive: true });

  /* Cualquier interacción del usuario detiene el avance automático */
  pista.addEventListener("pointerdown", () => {
    usuarioDecidio = true;
    detener();
  }, { passive: true });

  /* ---------- Avance automático ---------- */
  const arrancar = () => {
    if (reducido.matches || usuarioDecidio || reloj) return;
    reloj = setInterval(() => {
      moverA(actual >= ultimoIndice() ? 0 : actual + 1);
    }, 6000);
  };

  function detener() {
    if (reloj) {
      clearInterval(reloj);
      reloj = null;
    }
  }

  const alEntrar = () => { if (!usuarioDecidio) arrancar(); };
  const alSalir = () => detener();

  carrusel.addEventListener("pointerenter", alSalir);
  carrusel.addEventListener("pointerleave", alEntrar);
  carrusel.addEventListener("focusin", alSalir);
  carrusel.addEventListener("focusout", alEntrar);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) detener();
    else alEntrar();
  });

  const alCambiar = () => {
    if (reducido.matches) detener();
    else alEntrar();
  };
  if (typeof reducido.addEventListener === "function") {
    reducido.addEventListener("change", alCambiar);
  }

  /* Arranque: solo si el carrusel está visible */
  if ("IntersectionObserver" in window) {
    const obs = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (e.isIntersecting) {
          arrancar();
          obs.disconnect();
        }
      });
    }, { threshold: 0.35 });
    obs.observe(carrusel);
  } else {
    arrancar();
  }

  window.addEventListener("resize", sincronizar, { passive: true });
  sincronizar();
})();
