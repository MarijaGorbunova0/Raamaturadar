// PÄEVA RAAMAT (Open Library kõrgeima hinnanguga raamatud)

// Kõrgeima hinnanguga ilukirjanduse raamatute nimekiri muutub harva,
// seega on päeva raamat kõigil kasutajatel sama
const NIMEKIRJA_URL =
  "https://openlibrary.org/search.json?" +
  new URLSearchParams({
    q: "subject:fiction",
    sort: "rating",
    fields: "key,title,author_name,first_publish_year,cover_i",
    limit: "100",
  });
const KAANE_URL = "https://covers.openlibrary.org/b/id/";
const KOHATAIDE_KAAS = "assets/book-cover-placeholder.svg";
const SALVESTUSE_VOTI = "raamaturadar-paeva-raamat";

document.addEventListener("DOMContentLoaded", () => {
  const kaas = document.getElementById("paeva-raamat-kaas");
  const pealkiri = document.getElementById("paeva-raamat-pealkiri");
  const autor = document.getElementById("paeva-raamat-autor");
  const aasta = document.getElementById("paeva-raamat-aasta");
  const link = document.getElementById("paeva-raamat-link");

  if (!kaas || !pealkiri || !autor || !aasta || !link) return;

  laePaevaRaamat();

  async function laePaevaRaamat() {
    const tana = tananeKuupaev();

    // Sama päeva jooksul kuvatakse brauseris salvestatud raamatut,
    // et see ei muutuks iga lehe avamisel
    const salvestatud = loeSalvestatud();
    if (salvestatud && salvestatud.kuupaev === tana) {
      naitaRaamatut(salvestatud.raamat);
      return;
    }

    try {
      const vastus = await fetch(NIMEKIRJA_URL);
      if (!vastus.ok) throw new Error(`API viga: ${vastus.status}`);

      const andmed = await vastus.json();

      // Ainult kaanepildi, autori ja pealkirjaga raamatud
      const sobivad = (andmed.docs || []).filter(
        (teos) =>
          teos.key && teos.title && teos.cover_i && teos.author_name,
      );

      if (sobivad.length === 0) {
        naitaTeadet();
        return;
      }

      // Kuupäevast arvutatud järjekorranumber, et raamat vahetuks iga päev
      const teos = sobivad[paevaNumber(tana) % sobivad.length];
      const raamat = {
        id: teos.key.replace("/works/", ""),
        pealkiri: teos.title,
        autor: [...new Set(teos.author_name)].slice(0, 2).join(", "),
        aasta: teos.first_publish_year || "",
        kaaneId: teos.cover_i,
      };

      salvesta({ kuupaev: tana, raamat });
      naitaRaamatut(raamat);
    } catch (viga) {
      console.error(viga);
      naitaTeadet();
    }
  }

  // KUVAMINE

  function naitaRaamatut(raamat) {
    pealkiri.textContent = raamat.pealkiri;
    autor.textContent = raamat.autor;
    aasta.textContent = raamat.aasta;

    kaas.addEventListener("error", () => {
      kaas.src = KOHATAIDE_KAAS;
      kaas.alt = "Raamatu kaanepilt puudub";
    });
    kaas.src = `${KAANE_URL}${raamat.kaaneId}-M.jpg`;
    kaas.alt = `Raamatu „${raamat.pealkiri}“ kaanepilt`;

    link.href = `raamatu-vaade.html?${new URLSearchParams({ id: raamat.id })}`;
  }

  function naitaTeadet() {
    pealkiri.textContent = "Päeva raamatut ei õnnestunud laadida.";
    autor.textContent = "Avasta raamatuid ise!";
    aasta.textContent = "";
    link.href = "avasta.html";
  }

  // ABIFUNKTSIOONID

  function tananeKuupaev() {
    const kuupaev = new Date();
    const kuu = String(kuupaev.getMonth() + 1).padStart(2, "0");
    const paev = String(kuupaev.getDate()).padStart(2, "0");
    return `${kuupaev.getFullYear()}-${kuu}-${paev}`;
  }

  function paevaNumber(kuupaev) {
    return Math.floor(Date.parse(`${kuupaev}T00:00:00Z`) / 86400000);
  }

  function loeSalvestatud() {
    try {
      return JSON.parse(localStorage.getItem(SALVESTUSE_VOTI));
    } catch {
      return null;
    }
  }

  function salvesta(andmed) {
    try {
      localStorage.setItem(SALVESTUSE_VOTI, JSON.stringify(andmed));
    } catch {
      // Salvestamine pole kohustuslik, raamat kuvatakse ka ilma selleta
    }
  }
});
