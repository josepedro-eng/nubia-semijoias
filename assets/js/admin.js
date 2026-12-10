// ===== ELEMENTOS DA PÁGINA =====
const telaLogin = document.querySelector("#tela-login");
const painel = document.querySelector("#painel");
const formLogin = document.querySelector("#form-login");
const loginErro = document.querySelector("#login-erro");

const listaPecas = document.querySelector("#lista-pecas");
const mensagem = document.querySelector("#mensagem");
const campoBusca = document.querySelector("#busca");
const filtroCategoria = document.querySelector("#filtro-categoria");

const modal = document.querySelector("#modal-peca");
const formPeca = document.querySelector("#form-peca");
const tituloModal = document.querySelector("#titulo-modal");
const campoFoto = document.querySelector("#campo-foto");
const previewFoto = document.querySelector("#preview-foto");
const textoFoto = document.querySelector("#texto-foto");
const campoNome = document.querySelector("#campo-nome");
const campoCategoria = document.querySelector("#campo-categoria");
const campoPreco = document.querySelector("#campo-preco");
const campoQuantidade = document.querySelector("#campo-quantidade");
const campoDescricao = document.querySelector("#campo-descricao");
const botaoSalvar = document.querySelector("#botao-salvar");

const formCategoria = document.querySelector("#form-categoria");
const novaCategoria = document.querySelector("#nova-categoria");
const listaCategorias = document.querySelector("#lista-categorias");

const ESTOQUE_BAIXO = 2;

let pecas = [];
let categorias = [];
let pecaEditando = null;
let fotoSelecionada = null;

// ===== LOGIN =====
async function iniciar() {
    const { data } = await db.auth.getSession();
    if (data.session) mostrarPainel();
}

formLogin.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    loginErro.textContent = "";

    const { error } = await db.auth.signInWithPassword({
        email: document.querySelector("#login-email").value.trim(),
        password: document.querySelector("#login-senha").value
    });

    if (error) {
        loginErro.textContent = "E-mail ou senha incorretos.";
        return;
    }

    mostrarPainel();
});

document.querySelector("#botao-sair").addEventListener("click", async () => {
    await db.auth.signOut();
    location.reload();
});

async function mostrarPainel() {
    telaLogin.hidden = true;
    painel.hidden = false;
    await carregarCategorias();
    await carregarPecas();
}

// ===== CARREGAR DADOS =====
async function carregarCategorias() {
    const { data, error } = await db.from("categorias").select("*").order("nome");
    if (error) return mostrarErro(error);

    categorias = data;
    const opcoes = categorias
        .map((c) => `<option value="${c.id}">${escaparHTML(c.nome)}</option>`)
        .join("");

    const filtroAtual = filtroCategoria.value;
    filtroCategoria.innerHTML = `<option value="todas">Todas as categorias</option>` + opcoes;
    filtroCategoria.value = filtroAtual;
    if (!filtroCategoria.value) filtroCategoria.value = "todas";

    campoCategoria.innerHTML = `<option value="">Sem categoria</option>` + opcoes;

    listaCategorias.innerHTML = categorias
        .map((c) => `
            <li>
                <span>${escaparHTML(c.nome)}</span>
                <button type="button" class="botao-perigo" data-id="${c.id}">Excluir</button>
            </li>`)
        .join("");
}

async function carregarPecas() {
    const { data, error } = await db.from("pecas").select("*, categorias(nome)").order("nome");
    if (error) return mostrarErro(error);

    pecas = data;
    renderizarPecas();
    atualizarResumo();
}

// ===== LISTA DE PEÇAS =====
campoBusca.addEventListener("input", renderizarPecas);
filtroCategoria.addEventListener("change", renderizarPecas);

function renderizarPecas() {
    const termo = campoBusca.value.trim().toLowerCase();
    const categoria = filtroCategoria.value;

    const filtradas = pecas.filter((p) => {
        const naCategoria = categoria === "todas" || String(p.categoria_id) === categoria;
        const naBusca = p.nome.toLowerCase().includes(termo);
        return naCategoria && naBusca;
    });

    if (filtradas.length === 0) {
        listaPecas.innerHTML = "";
        mensagem.textContent = pecas.length === 0
            ? "Nenhuma peça cadastrada ainda. Toque em \"+ Nova peça\" para começar."
            : "Nenhuma peça encontrada.";
        mensagem.hidden = false;
        return;
    }

    mensagem.hidden = true;

    listaPecas.innerHTML = filtradas
        .map((p) => {
            let etiqueta = "";
            if (p.quantidade === 0) {
                etiqueta = `<span class="etiqueta etiqueta-esgotada">Esgotada</span>`;
            } else if (p.quantidade <= ESTOQUE_BAIXO) {
                etiqueta = `<span class="etiqueta etiqueta-baixo">Estoque baixo</span>`;
            }

            return `
            <article class="card-peca ${p.quantidade === 0 ? "esgotada" : ""}">
                ${fotoHTML(p)}
                <div class="card-info">
                    <span class="categoria">${escaparHTML(p.categorias?.nome ?? "Sem categoria")}</span>
                    <h3>${escaparHTML(p.nome)}</h3>
                    <span class="preco">${formatarPreco(p.preco)}</span>
                    ${etiqueta}
                    <div class="controle-qtd">
                        <button type="button" data-acao="menos" data-id="${p.id}" aria-label="Diminuir quantidade">−</button>
                        <span>${p.quantidade}</span>
                        <button type="button" data-acao="mais" data-id="${p.id}" aria-label="Aumentar quantidade">+</button>
                    </div>
                    <div class="card-acoes">
                        <button type="button" class="botao-secundario" data-acao="editar" data-id="${p.id}">Editar</button>
                        <button type="button" class="botao-perigo" data-acao="excluir" data-id="${p.id}">Excluir</button>
                    </div>
                </div>
            </article>`;
        })
        .join("");
}

listaPecas.addEventListener("click", (evento) => {
    const botao = evento.target.closest("button[data-acao]");
    if (!botao) return;

    const peca = pecas.find((p) => p.id === Number(botao.dataset.id));

    switch (botao.dataset.acao) {
        case "mais": alterarQuantidade(peca, 1); break;
        case "menos": alterarQuantidade(peca, -1); break;
        case "editar": abrirModal(peca); break;
        case "excluir": excluirPeca(peca); break;
    }
});

async function alterarQuantidade(peca, mudanca) {
    const novaQuantidade = Math.max(0, peca.quantidade + mudanca);
    if (novaQuantidade === peca.quantidade) return;

    const { error } = await db.from("pecas").update({ quantidade: novaQuantidade }).eq("id", peca.id);
    if (error) return mostrarErro(error);

    peca.quantidade = novaQuantidade;
    renderizarPecas();
    atualizarResumo();
}

async function excluirPeca(peca) {
    if (!confirm(`Excluir "${peca.nome}"? Essa ação não pode ser desfeita.`)) return;

    const { error } = await db.from("pecas").delete().eq("id", peca.id);
    if (error) return mostrarErro(error);

    if (peca.foto_caminho) {
        await db.storage.from("fotos").remove([peca.foto_caminho]);
    }

    await carregarPecas();
}

function atualizarResumo() {
    const totalPecas = pecas.reduce((soma, p) => soma + p.quantidade, 0);
    const valorEstoque = pecas.reduce((soma, p) => soma + p.preco * p.quantidade, 0);
    const esgotadas = pecas.filter((p) => p.quantidade === 0).length;

    document.querySelector("#resumo-modelos").textContent = pecas.length;
    document.querySelector("#resumo-pecas").textContent = totalPecas;
    document.querySelector("#resumo-valor").textContent = formatarPreco(valorEstoque);
    document.querySelector("#resumo-esgotadas").textContent = esgotadas;
}

// ===== FORMULÁRIO (NOVA / EDITAR) =====
document.querySelector("#botao-nova").addEventListener("click", () => abrirModal());
document.querySelector("#botao-cancelar").addEventListener("click", () => modal.close());

function abrirModal(peca = null) {
    pecaEditando = peca;
    fotoSelecionada = null;
    formPeca.reset();

    if (peca) {
        tituloModal.textContent = "Editar peça";
        campoNome.value = peca.nome;
        campoCategoria.value = peca.categoria_id ?? "";
        campoPreco.value = peca.preco;
        campoQuantidade.value = peca.quantidade;
        campoDescricao.value = peca.descricao ?? "";
        mostrarPreview(peca.foto_url);
    } else {
        tituloModal.textContent = "Nova peça";
        campoQuantidade.value = 1;
        mostrarPreview(null);
    }

    modal.showModal();
}

function mostrarPreview(url) {
    previewFoto.hidden = !url;
    if (url) previewFoto.src = url;
    textoFoto.textContent = url ? "Toque para trocar a foto" : "Toque para tirar ou escolher uma foto";
}

campoFoto.addEventListener("change", () => {
    const arquivo = campoFoto.files[0];
    if (!arquivo) return;

    fotoSelecionada = arquivo;
    mostrarPreview(URL.createObjectURL(arquivo));
});

formPeca.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    botaoSalvar.disabled = true;
    botaoSalvar.textContent = "Salvando...";

    try {
        const dados = {
            nome: campoNome.value.trim(),
            categoria_id: campoCategoria.value ? Number(campoCategoria.value) : null,
            preco: Number(campoPreco.value),
            quantidade: parseInt(campoQuantidade.value, 10),
            descricao: campoDescricao.value.trim() || null
        };

        const fotoAntiga = pecaEditando?.foto_caminho;

        if (fotoSelecionada) {
            const foto = await enviarFoto(fotoSelecionada);
            dados.foto_url = foto.url;
            dados.foto_caminho = foto.caminho;
        }

        const { error } = pecaEditando
            ? await db.from("pecas").update(dados).eq("id", pecaEditando.id)
            : await db.from("pecas").insert(dados);

        if (error) throw error;

        if (fotoSelecionada && fotoAntiga) {
            await db.storage.from("fotos").remove([fotoAntiga]);
        }

        modal.close();
        await carregarPecas();
    } catch (erro) {
        mostrarErro(erro);
    } finally {
        botaoSalvar.disabled = false;
        botaoSalvar.textContent = "Salvar";
    }
});

// ===== FOTOS =====
async function enviarFoto(arquivo) {
    const imagem = await comprimirImagem(arquivo);
    const caminho = `pecas/${Date.now()}.jpg`;

    const { error } = await db.storage
        .from("fotos")
        .upload(caminho, imagem, { contentType: "image/jpeg" });

    if (error) throw error;

    const { data } = db.storage.from("fotos").getPublicUrl(caminho);
    return { url: data.publicUrl, caminho };
}

function carregarImagem(arquivo) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = URL.createObjectURL(arquivo);
    });
}

async function comprimirImagem(arquivo, tamanhoMaximo = 1000, qualidade = 0.75) {
    const img = await carregarImagem(arquivo);
    const escala = Math.min(1, tamanhoMaximo / Math.max(img.width, img.height));

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * escala);
    canvas.height = Math.round(img.height * escala);
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);

    return new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => (blob ? resolve(blob) : reject(new Error("Não foi possível processar a foto."))),
            "image/jpeg",
            qualidade
        );
    });
}

// ===== CATEGORIAS =====
formCategoria.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const nome = novaCategoria.value.trim();
    if (!nome) return;

    const { error } = await db.from("categorias").insert({ nome });
    if (error) {
        alert(error.code === "23505" ? "Essa categoria já existe." : "Erro ao salvar a categoria.");
        return;
    }

    formCategoria.reset();
    await carregarCategorias();
});

listaCategorias.addEventListener("click", async (evento) => {
    const botao = evento.target.closest("button[data-id]");
    if (!botao) return;

    const categoria = categorias.find((c) => c.id === Number(botao.dataset.id));
    if (!confirm(`Excluir a categoria "${categoria.nome}"? As peças dela vão ficar sem categoria.`)) return;

    const { error } = await db.from("categorias").delete().eq("id", categoria.id);
    if (error) return mostrarErro(error);

    await carregarCategorias();
    await carregarPecas();
});

// ===== ERROS =====
function mostrarErro(erro) {
    console.error(erro);
    alert("Algo deu errado: " + (erro.message || erro));
}

iniciar();