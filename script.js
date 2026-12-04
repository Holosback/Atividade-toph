const $ = (seletor, base = document) => base.querySelector(seletor);
const $$ = (seletor, base = document) => [...base.querySelectorAll(seletor)];


/* Aparecer ao rolar */

const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        entrada.target.classList.add("visivel");
        observador.unobserve(entrada.target);
    });
}, { threshold: 0.12 });

$$("section, .secao-extra, .sentido-sismico, footer").forEach((elemento) => {
    elemento.classList.add("revelar");
    observador.observe(elemento);
});


/* Barra de progresso e botão de voltar ao topo */

const barraProgresso = $("#barra-progresso");
const botaoTopo = $("#voltar-topo");

function aoRolar() {
    const altura = document.documentElement.scrollHeight - window.innerHeight;
    const progresso = altura > 0 ? (window.scrollY / altura) * 100 : 0;

    barraProgresso.style.width = `${progresso}%`;
    botaoTopo.classList.toggle("visivel", window.scrollY > 350);
}

window.addEventListener("scroll", aoRolar, { passive: true });
window.addEventListener("resize", aoRolar);
aoRolar();

botaoTopo.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
});


/* Menu: fecha ao escolher uma seção no celular */

const menu = $("#menuToph");

$$(".menu-toph .nav-link").forEach((link) => {
    link.addEventListener("click", () => {
        if (menu.classList.contains("show")) {
            bootstrap.Collapse.getOrCreateInstance(menu).hide();
        }
    });
});


/* Linha do tempo */

const itensTempo = $$(".timeline-item");

itensTempo.forEach((item) => {
    const botao = $(".timeline-cabecalho", item);
    botao.setAttribute("aria-expanded", "false");

    botao.addEventListener("click", () => {
        const abrir = !item.classList.contains("ativo");

        itensTempo.forEach((outro) => {
            const aberto = outro === item && abrir;
            outro.classList.toggle("ativo", aberto);
            $(".timeline-cabecalho", outro).setAttribute("aria-expanded", aberto);
        });
    });
});

$$(".timeline-detalhes img").forEach((imagem) => {
    const semImagem = () => imagem.parentElement.classList.add("sem-imagem");

    imagem.addEventListener("error", semImagem);
    if (imagem.complete && imagem.naturalWidth === 0) semImagem();
});


/* Aparições: busca, filtro e modal */

const campoBusca = $("#busca-aparicoes");
const filtroCategoria = $("#filtro-aparicoes");
const contagem = $("#contagem-aparicoes");
const grupos = $$(".grupo-aparicoes");

function filtrarAparicoes() {
    const termo = campoBusca.value.trim().toLocaleLowerCase("pt-BR");
    let total = 0;

    grupos.forEach((grupo) => {
        const categoriaCerta = filtroCategoria.value === "todas"
            || filtroCategoria.value === grupo.dataset.categoria;
        let visiveis = 0;

        $$(".card", grupo).forEach((card) => {
            const texto = card.textContent.toLocaleLowerCase("pt-BR");
            const mostrar = categoriaCerta && texto.includes(termo);

            card.hidden = !mostrar;
            if (mostrar) visiveis++;
        });

        grupo.hidden = visiveis === 0;
        total += visiveis;
    });

    contagem.textContent = `${total} ${total === 1 ? "aparição encontrada" : "aparições encontradas"}`;
}

campoBusca.addEventListener("input", filtrarAparicoes);
filtroCategoria.addEventListener("change", filtrarAparicoes);
filtrarAparicoes();

const modal = new bootstrap.Modal($("#modalCard"));

$$(".toph-app .card").forEach((card) => {
    card.tabIndex = 0;
    card.setAttribute("role", "button");

    function abrirModal() {
        const titulo = $("h3", card).textContent.trim();
        const descricao = $("p", card).textContent.trim();
        const serie = $("h2", card.closest(".grupo-aparicoes")).textContent.trim();

        $("#modalTitulo").textContent = titulo;
        $("#modalDescricao").textContent = `${serie} — ${descricao}`;
        $("#modalImagem").src = $("img", card).src;
        $("#modalImagem").alt = titulo;

        modal.show();
    }

    card.addEventListener("click", abrirModal);
    card.addEventListener("keydown", (evento) => {
        if (evento.key === "Enter" || evento.key === " ") {
            evento.preventDefault();
            abrirModal();
        }
    });
});


/* Quiz */

const quiz = $("#quiz-toph");
const resultadoQuiz = $("#resultado-quiz");
const gabarito = { q1: "b", q2: "c", q3: "a", q4: "a", q5: "b" };

quiz.addEventListener("submit", (evento) => {
    evento.preventDefault();

    let acertos = 0;
    let respondidas = 0;

    for (const [pergunta, certa] of Object.entries(gabarito)) {
        const marcada = $(`input[name="${pergunta}"]:checked`, quiz);
        if (!marcada) continue;

        respondidas++;
        if (marcada.value === certa) acertos++;
    }

    if (respondidas < 5) {
        resultadoQuiz.classList.remove("resultado-visivel");
        resultadoQuiz.textContent = `Faltam ${5 - respondidas} pergunta(s). Responda todas para descobrir sua pontuação!`;
        return;
    }

    let mensagem = "Continue explorando o site e tente novamente. Toph acredita no seu potencial!";

    if (acertos === 5) {
        mensagem = "Sensacional! Você tem o Sentido Sísmico da própria Toph!";
    } else if (acertos >= 3) {
        mensagem = "Muito bem! Você conhece bastante sobre a maior dobradora de terra!";
    }

    resultadoQuiz.classList.add("resultado-visivel");
    resultadoQuiz.innerHTML = `
        <strong>Você acertou ${acertos} de 5 perguntas!</strong>
        <p>${mensagem}</p>
        <img src="https://i.pinimg.com/736x/18/9c/b8/189cb889397755ed3ea0be6cdf211020.jpg" alt="Toph Beifong">
    `;
});

quiz.addEventListener("reset", () => {
    resultadoQuiz.textContent = "";
    resultadoQuiz.classList.remove("resultado-visivel");
});


/* Sentido sísmico */

const botaoSismico = $("#ativar-sismico");
const botaoSom = $("#som-sismico");
const botaoVibracao = $("#vibracao-sismica");
const camadaSismica = $("#efeito-sismico");

const DURACAO_MODO = 12000;
const INTERVALO_ONDAS = 1100;
const DURACAO_ONDA = 2300;

const suportaVibracao = "vibrate" in navigator;

let sismicoAtivo = false;
let somLigado = true;
let vibracaoLigada = true;
let intervaloOndas = null;
let temporizadorModo = null;
let contextoAudio = null;

const temporizadoresBrilho = new Set();

const seletoresDetectaveis = [
    "header",
    "nav",
    ".sentido-sismico",
    "section h2",
    ".timeline-card",
    ".card",
    ".ul-flex li",
    ".giff-container",
    "footer"
].join(",");

function pegarAudio() {
    if (!contextoAudio) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        contextoAudio = new AudioContext();
    }

    if (contextoAudio.state === "suspended") contextoAudio.resume();
    return contextoAudio;
}

function tocarBatida(forca) {
    if (!somLigado) return;

    const contexto = pegarAudio();
    const agora = contexto.currentTime;
    const oscilador = contexto.createOscillator();
    const volume = contexto.createGain();

    oscilador.type = "sine";
    oscilador.frequency.setValueAtTime(95, agora);
    oscilador.frequency.exponentialRampToValueAtTime(38, agora + 0.32);

    volume.gain.setValueAtTime(0.0001, agora);
    volume.gain.exponentialRampToValueAtTime(0.22 * forca, agora + 0.025);
    volume.gain.exponentialRampToValueAtTime(0.0001, agora + 0.48);

    oscilador.connect(volume);
    volume.connect(contexto.destination);
    oscilador.start(agora);
    oscilador.stop(agora + 0.5);
}

// um impacto forte seguido de tremores cada vez mais fracos e mais espaçados
function vibrar(forca) {
    if (!suportaVibracao || !vibracaoLigada) return;

    const padrao = [];
    let pulso = 90 * forca;
    let pausa = 40;

    while (pulso > 10) {
        padrao.push(Math.round(pulso), Math.round(pausa));
        pulso *= 0.6;
        pausa *= 1.5;
    }

    padrao.pop();
    navigator.vibrate(padrao);
}

function destacar(elemento, atraso) {
    const inicio = setTimeout(() => {
        if (!sismicoAtivo) return;

        elemento.classList.add("elemento-detectado");
        temporizadoresBrilho.add(setTimeout(() => {
            elemento.classList.remove("elemento-detectado");
        }, 750));
    }, atraso);

    temporizadoresBrilho.add(inicio);
}

function criarOnda(x = window.innerWidth / 2, y = window.innerHeight / 2, toque = false) {
    const onda = document.createElement("div");
    onda.className = "onda-sismica";
    onda.style.left = `${x}px`;
    onda.style.top = `${y}px`;
    onda.style.animationDuration = `${DURACAO_ONDA}ms`;

    const distanciaMaxima = Math.max(
        Math.hypot(x, y),
        Math.hypot(window.innerWidth - x, y),
        Math.hypot(x, window.innerHeight - y),
        Math.hypot(window.innerWidth - x, window.innerHeight - y)
    );

    onda.style.setProperty("--escala-final", distanciaMaxima / 45);
    camadaSismica.appendChild(onda);
    onda.addEventListener("animationend", () => onda.remove());

    const forca = toque ? 1.2 : 0.75;
    tocarBatida(forca);
    vibrar(forca);

    $$(seletoresDetectaveis).forEach((elemento) => {
        const area = elemento.getBoundingClientRect();
        if (!area.width || !area.height) return;

        const distancia = Math.hypot(area.left + area.width / 2 - x, area.top + area.height / 2 - y);
        destacar(elemento, (distancia / distanciaMaxima) * DURACAO_ONDA);
    });
}

function desativarSismico() {
    sismicoAtivo = false;

    clearInterval(intervaloOndas);
    clearTimeout(temporizadorModo);
    temporizadoresBrilho.forEach(clearTimeout);
    temporizadoresBrilho.clear();

    document.body.classList.remove("modo-sismico");
    $$(".elemento-detectado").forEach((elemento) => elemento.classList.remove("elemento-detectado"));
    camadaSismica.replaceChildren();

    botaoSismico.classList.remove("ativo");
    botaoSismico.textContent = "Ativar Sentido Sísmico";
    botaoSismico.setAttribute("aria-pressed", "false");

    if (suportaVibracao) navigator.vibrate(0);
}

function ativarSismico() {
    if (sismicoAtivo) {
        desativarSismico();
        return;
    }

    sismicoAtivo = true;
    pegarAudio();

    document.body.classList.add("modo-sismico");
    botaoSismico.classList.add("ativo");
    botaoSismico.textContent = "Desativar Sentido Sísmico";
    botaoSismico.setAttribute("aria-pressed", "true");

    criarOnda();

    intervaloOndas = setInterval(() => {
        criarOnda(Math.random() * window.innerWidth, Math.random() * window.innerHeight);
    }, INTERVALO_ONDAS);

    temporizadorModo = setTimeout(desativarSismico, DURACAO_MODO);
}

botaoSismico.addEventListener("click", ativarSismico);

botaoSom.addEventListener("click", () => {
    somLigado = !somLigado;
    botaoSom.textContent = somLigado ? "🔊 Som ligado" : "🔇 Som desligado";
    botaoSom.setAttribute("aria-pressed", somLigado);
});

if (suportaVibracao) {
    botaoVibracao.hidden = false;

    botaoVibracao.addEventListener("click", () => {
        vibracaoLigada = !vibracaoLigada;
        botaoVibracao.textContent = vibracaoLigada ? "📳 Vibração ligada" : "📴 Vibração desligada";
        botaoVibracao.setAttribute("aria-pressed", vibracaoLigada);

        if (vibracaoLigada) vibrar(1);
        else navigator.vibrate(0);
    });
}

document.addEventListener("click", (evento) => {
    if (!sismicoAtivo || evento.target.closest(".controles-sismicos")) return;
    criarOnda(evento.clientX, evento.clientY, true);
});


$("#ano-atual").textContent = new Date().getFullYear();