
const $ = (seletor, elemento = document) => elemento.querySelector(seletor);
const $$ = (seletor, elemento = document) => [...elemento.querySelectorAll(seletor)];

function limitarPorFrame(funcao) {
    let aguardando = false;

    return () => {
        if (aguardando) return;
        aguardando = true;

        requestAnimationFrame(() => {
            aguardando = false;
            funcao();
        });
    };
}

const elementosEntrada = $$("section, .secao-extra, .sentido-sismico, footer");

if ("IntersectionObserver" in window) {
    const observador = new IntersectionObserver((entradas) => {
        entradas.forEach((entrada) => {
            if (entrada.isIntersecting) {
                entrada.target.classList.add("visivel");
                observador.unobserve(entrada.target);
            }
        });
    }, { threshold: 0.12 });

    elementosEntrada.forEach((elemento) => {
        elemento.classList.add("revelar");
        observador.observe(elemento);
    });
} else {
    elementosEntrada.forEach((elemento) => elemento.classList.add("visivel"));
}

const barraProgresso = $("#barra-progresso");

function atualizarProgresso() {
    if (!barraProgresso) return;

    const altura = document.documentElement.scrollHeight - window.innerHeight;
    const progresso = altura > 0 ? (window.scrollY / altura) * 100 : 0;

    barraProgresso.style.width = `${progresso}%`;
}

window.addEventListener("scroll", limitarPorFrame(atualizarProgresso), { passive: true });
window.addEventListener("resize", atualizarProgresso);
atualizarProgresso();

const botaoTopo = $("#voltar-topo");

if (botaoTopo) {
    function atualizarBotaoTopo() {
        botaoTopo.classList.toggle("visivel", window.scrollY > 350);
    }

    window.addEventListener("scroll", limitarPorFrame(atualizarBotaoTopo), { passive: true });
    atualizarBotaoTopo();

    botaoTopo.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
    });
}

const cards = $$(".toph-app .card");
const modalElemento = $("#modalCard");

if (modalElemento && window.bootstrap?.Modal) {
    const modal = bootstrap.Modal.getOrCreateInstance(modalElemento);

    cards.forEach((card) => {
        card.tabIndex = 0;
        card.setAttribute("role", "button");
        card.setAttribute("aria-label", "Abrir detalhes");

        function abrirCard() {
            const titulo = $("h3", card)?.textContent.trim() || "";
            const descricao = $("p", card)?.textContent.trim() || "";
            const imagem = $("img", card);
            const grupo = card.closest(".grupo-aparicoes");
            const tituloGrupo = $("h2", grupo)?.textContent.trim() || "";

            $("#modalTitulo").textContent = titulo;
            $("#modalDescricao").textContent = `${tituloGrupo} — ${descricao}`;

            const imagemModal = $("#modalImagem");
            imagemModal.src = imagem?.src || "";
            imagemModal.alt = titulo;

            modal.show();
        }

        card.addEventListener("click", abrirCard);

        card.addEventListener("keydown", (evento) => {
            if (evento.key === "Enter" || evento.key === " ") {
                evento.preventDefault();
                abrirCard();
            }
        });
    });
}

const itensTempo = $$(".timeline-item");

itensTempo.forEach((item) => {
    const botao = $(".timeline-cabecalho", item);
    const conteudo = $(".timeline-conteudo", item);

    if (!botao || !conteudo) return;

    botao.setAttribute("aria-expanded", "false");

    botao.addEventListener("click", () => {
        const vaiAbrir = !item.classList.contains("ativo");

        itensTempo.forEach((outroItem) => {
            outroItem.classList.remove("ativo");

            const outroBotao = $(".timeline-cabecalho", outroItem);
            if (outroBotao) outroBotao.setAttribute("aria-expanded", "false");
        });

        if (vaiAbrir) {
            item.classList.add("ativo");
            botao.setAttribute("aria-expanded", "true");
        }
    });
});

const buscaAparicoes = $("#busca-aparicoes");
const filtroAparicoes = $("#filtro-aparicoes");
const gruposAparicoes = $$(".grupo-aparicoes");
const contagemAparicoes = $("#contagem-aparicoes");

function filtrarAparicoes() {
    if (!gruposAparicoes.length) return;

    const termo = buscaAparicoes?.value.trim().toLocaleLowerCase("pt-BR") || "";
    const categoria = filtroAparicoes?.value || "todas";
    let total = 0;

    gruposAparicoes.forEach((grupo) => {
        const categoriaGrupo = grupo.dataset.categoria || "todas";
        const correspondeCategoria = categoria === "todas" || categoria === categoriaGrupo;
        let cardsVisiveis = 0;

        $$(".card", grupo).forEach((card) => {
            const texto = card.textContent.toLocaleLowerCase("pt-BR");
            const correspondeTexto = texto.includes(termo);
            const visivel = correspondeCategoria && correspondeTexto;

            card.hidden = !visivel;
            if (visivel) cardsVisiveis++;
        });

        grupo.hidden = cardsVisiveis === 0;
        total += cardsVisiveis;
    });

    if (contagemAparicoes) {
        contagemAparicoes.textContent = `${total} ${total === 1 ? "aparição encontrada" : "aparições encontradas"}`;
    }
}

buscaAparicoes?.addEventListener("input", filtrarAparicoes);
filtroAparicoes?.addEventListener("change", filtrarAparicoes);
filtrarAparicoes();

const quiz = $("#quiz-toph");
const resultadoQuiz = $("#resultado-quiz");

if (quiz && resultadoQuiz) {
    const respostas = {
        q1: "b",
        q2: "c",
        q3: "a",
        q4: "a",
        q5: "b"
    };

    quiz.addEventListener("submit", (evento) => {
        evento.preventDefault();

        let pontos = 0;
        let respondidas = 0;

        Object.entries(respostas).forEach(([pergunta, resposta]) => {
            const marcada = $(`input[name="${pergunta}"]:checked`, quiz);

            if (marcada) {
                respondidas++;
                if (marcada.value === resposta) pontos++;
            }
        });

        if (respondidas < 5) {
            resultadoQuiz.classList.remove("resultado-visivel");
            resultadoQuiz.textContent = `Faltam ${5 - respondidas} pergunta(s). Responda todas para descobrir sua pontuação!`;
            return;
        }

        let mensagem = "";

        if (pontos === 5) {
            mensagem = "Sensacional! Você tem o Sentido Sísmico da própria Toph!";
        } else if (pontos >= 3) {
            mensagem = "Muito bem! Você conhece bastante sobre a maior dobradora de terra!";
        } else {
            mensagem = "Continue explorando o site e tente novamente. Toph acredita no seu potencial!";
        }

        resultadoQuiz.classList.add("resultado-visivel");
        resultadoQuiz.innerHTML = `
            <strong>Você acertou ${pontos} de 5 perguntas!</strong>
            <p>${mensagem}</p>
            <img src="https://i.pinimg.com/736x/18/9c/b8/189cb889397755ed3ea0be6cdf211020.jpg" alt="Toph Beifong">
        `;
    });

    quiz.addEventListener("reset", () => {
        resultadoQuiz.textContent = "";
        resultadoQuiz.classList.remove("resultado-visivel");
    });
}

const botaoSismico = $("#ativar-sismico");
const botaoSom = $("#som-sismico");
const camadaSismica = $("#efeito-sismico");

let modoSismicoAtivo = false;
let somLigado = true;
let intervaloOndas = null;
let temporizadorModo = null;
let audioContexto = null;

const DURACAO_MODO = 12000;
const INTERVALO_ONDAS = 1100;
const DURACAO_ONDA = 2300;

function iniciarAudio() {
    if (!audioContexto) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return null;
        audioContexto = new AudioContext();
    }

    if (audioContexto.state === "suspended") {
        audioContexto.resume();
    }

    return audioContexto;
}

function tocarBatida(intensidade = 1) {
    if (!somLigado) return;

    const contexto = iniciarAudio();
    if (!contexto) return;

    const agora = contexto.currentTime;
    const oscilador = contexto.createOscillator();
    const volume = contexto.createGain();

    oscilador.type = "sine";
    oscilador.frequency.setValueAtTime(95, agora);
    oscilador.frequency.exponentialRampToValueAtTime(38, agora + 0.32);

    volume.gain.setValueAtTime(0.0001, agora);
    volume.gain.exponentialRampToValueAtTime(0.22 * intensidade, agora + 0.025);
    volume.gain.exponentialRampToValueAtTime(0.0001, agora + 0.48);

    oscilador.connect(volume);
    volume.connect(contexto.destination);

    oscilador.start(agora);
    oscilador.stop(agora + 0.5);
}

botaoSom?.addEventListener("click", () => {
    somLigado = !somLigado;
    botaoSom.textContent = somLigado ? "🔊 Som ligado" : "🔇 Som desligado";
    botaoSom.setAttribute("aria-pressed", String(somLigado));
});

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

const temporizadoresBrilho = new Set();

function destacarElemento(elemento, atraso) {
    const temporizador = setTimeout(() => {
        if (modoSismicoAtivo && elemento.isConnected) {
            elemento.classList.add("elemento-detectado");

            const fim = setTimeout(() => {
                elemento.classList.remove("elemento-detectado");
                temporizadoresBrilho.delete(fim);
            }, 750);

            temporizadoresBrilho.add(fim);
        }
    }, atraso);

    temporizadoresBrilho.add(temporizador);
}

function criarOnda(x = window.innerWidth / 2, y = window.innerHeight / 2, toque = false) {
    if (!modoSismicoAtivo || !camadaSismica) return;

    const onda = document.createElement("div");
    onda.className = "onda-sismica";
    onda.style.left = `${x}px`;
    onda.style.top = `${y}px`;
    onda.style.animationDuration = `${DURACAO_ONDA}ms`;

    const largura = window.innerWidth;
    const altura = window.innerHeight;

    const distanciaMaxima = Math.max(
        Math.hypot(x, y),
        Math.hypot(largura - x, y),
        Math.hypot(x, altura - y),
        Math.hypot(largura - x, altura - y)
    );

    onda.style.setProperty("--escala-final", Math.max(1, distanciaMaxima / 45));
    camadaSismica.appendChild(onda);

    tocarBatida(toque ? 1.2 : 0.75);

    if (toque && "vibrate" in navigator) {
        navigator.vibrate?.([35, 25, 45]);
    }

    $$(seletoresDetectaveis).forEach((elemento) => {
        const retangulo = elemento.getBoundingClientRect();

        if (!retangulo.width || !retangulo.height) return;

        const centroX = retangulo.left + retangulo.width / 2;
        const centroY = retangulo.top + retangulo.height / 2;
        const distancia = Math.hypot(centroX - x, centroY - y);
        const atraso = (distancia / Math.max(distanciaMaxima, 1)) * DURACAO_ONDA;

        destacarElemento(elemento, atraso);
    });

    onda.addEventListener("animationend", () => onda.remove(), { once: true });
}

function desativarSismico() {
    modoSismicoAtivo = false;

    clearInterval(intervaloOndas);
    clearTimeout(temporizadorModo);

    intervaloOndas = null;
    temporizadorModo = null;

    temporizadoresBrilho.forEach((id) => clearTimeout(id));
    temporizadoresBrilho.clear();

    document.body.classList.remove("modo-sismico");
    $$(".elemento-detectado").forEach((elemento) => elemento.classList.remove("elemento-detectado"));

    camadaSismica?.replaceChildren();

    if (botaoSismico) {
        botaoSismico.classList.remove("ativo");
        botaoSismico.textContent = "Ativar Sentido Sísmico";
        botaoSismico.setAttribute("aria-pressed", "false");
    }

    if ("vibrate" in navigator) navigator.vibrate?.(0);
}

function ativarSismico() {
    if (!botaoSismico || !camadaSismica) return;

    if (modoSismicoAtivo) {
        desativarSismico();
        return;
    }

    iniciarAudio();
    modoSismicoAtivo = true;

    document.body.classList.add("modo-sismico");
    botaoSismico.classList.add("ativo");
    botaoSismico.textContent = "Desativar Sentido Sísmico";
    botaoSismico.setAttribute("aria-pressed", "true");

    criarOnda();

    intervaloOndas = setInterval(() => {
        criarOnda(
            Math.random() * window.innerWidth,
            Math.random() * window.innerHeight
        );
    }, INTERVALO_ONDAS);

    temporizadorModo = setTimeout(desativarSismico, DURACAO_MODO);
}

botaoSismico?.addEventListener("click", ativarSismico);

document.addEventListener("click", (evento) => {
    if (!modoSismicoAtivo || evento.target.closest("#ativar-sismico, #som-sismico")) return;
    criarOnda(evento.clientX, evento.clientY, true);
});

$$(".menu-toph .nav-link").forEach((link) => {
    link.addEventListener("click", () => {
        const menu = $("#menuToph");
        if (menu?.classList.contains("show") && window.bootstrap?.Collapse) {
            bootstrap.Collapse.getOrCreateInstance(menu).hide();
        }
    });
});

const anoAtual = $("#ano-atual");
if (anoAtual) anoAtual.textContent = new Date().getFullYear();
