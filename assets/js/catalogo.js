const grade = document.querySelector("#grade-pecas");
const chips = document.querySelector("#chips-categorias");
const campoBusca = document.querySelector("#busca");
const mensagem = document.querySelector("#mensagem");
const tituloCatalogo = document.querySelector("#titulo-catalogo");
const secaoCategorias = document.querySelector("#categorias");
const gradeCategorias = document.querySelector("#grade-categorias");
const botaoMenu = document.querySelector(".menu-toggle");
const menuLinks = document.querySelector("#menu-links");

let pecas = [];
let categoriasComPecas = [];
let categoriaAtual = "todas";

// ===== BUSCAR DADOS NO SUPABASE =====
async function carregarCatalogo() {
    const [resCategorias, resPecas] = await Promise.all([
        db.from("categorias").select("*").order("nome"),
        db.from("pecas")
            .select("*, categorias(nome)")
            .gt("quantidade", 0)
            .order("criado_em", { ascending: false })
    ]);

    if (resCategorias.error || resPecas.error) {
        mensagem.textContent = "Não foi possível carregar o catálogo. Tente novamente mais tarde.";
        return;
    }

    pecas = resPecas.data;

    // Só as categorias que têm peças disponíveis
    categoriasComPecas = resCategorias.data.filter((c) => pecas.some((p) => p.categoria_id === c.id));

    renderizarChips();
    renderizarMenuCategorias();
    renderizarCardsCategorias();
    renderizarPecas();
}

// ===== ESCOLHER UMA CATEGORIA (usado pelo menu, pelos cards e pelos botões) =====
function selecionarCategoria(id) {
    categoriaAtual = String(id);

    chips.querySelectorAll(".chip").forEach((chip) => {
        chip.classList.toggle("ativo", chip.dataset.categoria === categoriaAtual);
    });

    const categoria = categoriasComPecas.find((c) => String(c.id) === categoriaAtual);
    tituloCatalogo.textContent = categoria ? categoria.nome : "Todas as peças";

    renderizarPecas();
}

// ===== BOTÕES DE CATEGORIA (acima das peças) =====
function renderizarChips() {
    chips.innerHTML =
        `<button class="chip ativo" data-categoria="todas">Todas</button>` +
        categoriasComPecas
            .map((c) => `<button class="chip" data-categoria="${c.id}">${escaparHTML(c.nome)}</button>`)
            .join("");
}

chips.addEventListener("click", (evento) => {
    const chip = evento.target.closest(".chip");
    if (chip) selecionarCategoria(chip.dataset.categoria);
});

// ===== CATEGORIAS NO MENU =====
function renderizarMenuCategorias() {
    const itens = categoriasComPecas
        .map((c) => `<li><a href="#catalogo" data-categoria="${c.id}">${escaparHTML(c.nome)}</a></li>`)
        .join("");

    document.querySelector("#menu-sobre").insertAdjacentHTML("beforebegin", itens);
}

// ===== CARDS DE CATEGORIA (com a foto de uma peça) =====
function renderizarCardsCategorias() {
    if (categoriasComPecas.length === 0) return;

    gradeCategorias.innerHTML = categoriasComPecas
        .map((c) => {
            const pecasDaCategoria = pecas.filter((p) => p.categoria_id === c.id);
            const comFoto = pecasDaCategoria.find((p) => p.foto_url);
            const total = pecasDaCategoria.length;

            return `
            <a href="#catalogo" class="card-categoria" data-categoria="${c.id}">
                ${comFoto
                    ? `<img src="${comFoto.foto_url}" alt="" loading="lazy">`
                    : `<div class="sem-foto"></div>`}
                <div class="card-categoria-info">
                    <span>${escaparHTML(c.nome)}</span>
                    <small>${total} ${total === 1 ? "peça" : "peças"}</small>
                </div>
            </a>`;
        })
        .join("");

    secaoCategorias.hidden = false;
}

gradeCategorias.addEventListener("click", (evento) => {
    const card = evento.target.closest("[data-categoria]");
    if (card) selecionarCategoria(card.dataset.categoria);
});

campoBusca.addEventListener("input", renderizarPecas);

// ===== MOSTRAR AS PEÇAS =====
function renderizarPecas() {
    const termo = campoBusca.value.trim().toLowerCase();

    const filtradas = pecas.filter((p) => {
        const naCategoria = categoriaAtual === "todas" || String(p.categoria_id) === categoriaAtual;
        const naBusca = p.nome.toLowerCase().includes(termo);
        return naCategoria && naBusca;
    });

    if (filtradas.length === 0) {
        grade.innerHTML = "";
        mensagem.textContent = "Nenhuma peça encontrada.";
        mensagem.hidden = false;
        return;
    }

    mensagem.hidden = true;

    grade.innerHTML = filtradas
        .map((p) => {
            const texto = `Olá! Tenho interesse na peça: ${p.nome} (${formatarPreco(p.preco)})`;
            const link = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;

            return `
            <article class="card-peca">
                ${fotoHTML(p)}
                <div class="card-info">
                    <span class="categoria">${escaparHTML(p.categorias?.nome ?? "Sem categoria")}</span>
                    <h3>${escaparHTML(p.nome)}</h3>
                    ${p.descricao ? `<p class="descricao">${escaparHTML(p.descricao)}</p>` : ""}
                    <span class="preco">${formatarPreco(p.preco)}</span>
                    <a href="${link}" class="botao" target="_blank" rel="noopener">Tenho interesse</a>
                </div>
            </article>`;
        })
        .join("");
}

// ===== BOTÕES GERAIS DO WHATSAPP =====
const linkWhatsappGeral =
    `https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Olá! Vim pelo catálogo e gostaria de mais informações.")}`;

document.querySelector("#whatsapp-geral").href = linkWhatsappGeral;
document.querySelector("#whatsapp-contato").href = linkWhatsappGeral;

// ===== MENU =====
botaoMenu.addEventListener("click", () => {
    menuLinks.classList.toggle("aberto");
    botaoMenu.setAttribute("aria-expanded", menuLinks.classList.contains("aberto"));
});

menuLinks.addEventListener("click", (evento) => {
    const link = evento.target.closest("a");
    if (!link) return;

    // Se o link é de uma categoria, filtra o catálogo
    if (link.dataset.categoria) selecionarCategoria(link.dataset.categoria);

    // Fecha o menu do celular depois de escolher
    menuLinks.classList.remove("aberto");
    botaoMenu.setAttribute("aria-expanded", false);
});

// ===== ANO AUTOMÁTICO NO RODAPÉ =====
document.querySelector("#ano").textContent = new Date().getFullYear();

carregarCatalogo();
