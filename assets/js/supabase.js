// ===== CONFIGURAÇÃO =====
const SUPABASE_URL = "https://rnkmfhfmnenxdkmouaqc.supabase.co";
const SUPABASE_CHAVE = "sb_publishable_bGPy-A2NP5fXJ_vPH-c4zA_SjVWBQlJ";
const WHATSAPP = "5535984672433"; // 55 + DDD + número da sua mãe, tudo junto

const db = supabase.createClient(SUPABASE_URL, SUPABASE_CHAVE);

// ===== FUNÇÕES USADAS PELAS DUAS PÁGINAS =====
function formatarPreco(valor) {
    return Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function escaparHTML(texto) {
    return String(texto ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function fotoHTML(peca) {
    if (peca.foto_url) {
        return `<img src="${peca.foto_url}" alt="${escaparHTML(peca.nome)}" loading="lazy">`;
    }
    return `<div class="sem-foto">Sem foto</div>`;
}
