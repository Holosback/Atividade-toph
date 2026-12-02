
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


/* ========================================
   1. ANIMAÇÕES DE ENTRADA
======================================== */

const elementosEntrada = document.querySelectorAll(
    'section, .secao, .card, .sentido-sismico'
);

if ('IntersectionObserver' in window) {
    const observador = new IntersectionObserver((entradas) => {
        entradas.forEach((entrada) => {
            if (entrada.isIntersecting) {
                entrada.target.classList.add('visivel');
                observador.unobserve(entrada.target);
            }
        });
    }, { threshold: 0.15 });

    elementosEntrada.forEach((elemento) => {
        elemento.classList.add('revelar');
        observador.observe(elemento);
    });
} else {
    elementosEntrada.forEach((elemento) => {
        elemento.classList.add('visivel');
    });
}


/* ========================================
   2. BARRA DE PROGRESSO
======================================== */

const barraProgresso = document.getElementById('barra-progresso');

function atualizarProgresso() {
    if (!barraProgresso) return;

    const alturaTotal =
        document.documentElement.scrollHeight -
        document.documentElement.clientHeight;

    const porcentagem = alturaTotal > 0
        ? (window.scrollY / alturaTotal) * 100
        : 0;

    barraProgresso.style.width = porcentagem + '%';
}

const atualizarProgressoSuave = limitarPorFrame(atualizarProgresso);

window.addEventListener('scroll', atualizarProgressoSuave, { passive: true });
window.addEventListener('resize', atualizarProgressoSuave);
atualizarProgresso();


/* ========================================
   3. CARDS INTERATIVOS
======================================== */

const cards = document.querySelectorAll('.toph-app .card');
const modalElemento = document.getElementById('modalCard');

if (modalElemento && window.bootstrap?.Modal) {
    const modalBootstrap =
        bootstrap.Modal.getOrCreateInstance(modalElemento);

    cards.forEach((card) => {
        card.setAttribute('tabindex', '0');
        card.setAttribute('role', 'button');

        function abrirCard() {
            const titulo =
                card.querySelector('h3')?.textContent.trim() || '';

            const descricao =
                card.querySelector('p')?.textContent.trim() || '';

            const imagem = card.querySelector('img');

            document.getElementById('modalTitulo').textContent = titulo;
            document.getElementById('modalDescricao').textContent = descricao;
            document.getElementById('modalOrigem').textContent =
                card.closest('.secao')?.querySelector('h2')?.textContent.trim() || '';

            const imagemModal = document.getElementById('modalImagem');

            imagemModal.src = imagem ? imagem.src : '';
            imagemModal.alt = titulo;

            modalBootstrap.show();
        }

        card.addEventListener('click', abrirCard);

        card.addEventListener('keydown', (evento) => {
            if (evento.key === 'Enter' || evento.key === ' ') {
                evento.preventDefault();
                abrirCard();
            }
        });
    });
}


/* ========================================
   4. SENTIDO SÍSMICO
======================================== */

const botaoSismico = document.getElementById('ativar-sismico');
const camadaSismica = document.getElementById('efeito-sismico');

let modoSismicoAtivo = false;
let intervaloOndas = null;
let temporizadorSismico = null;

const DURACAO_MODO = 8000;
const DURACAO_ONDA = 2600;
const INTERVALO_ENTRE_ONDAS = 800;
const DURACAO_BRILHO = 1000;

const seletoresDetectaveis = [
    'header',
    'nav',
    '.sentido-sismico',
    'section > h2',
    'section > p',
    '.centralizar',
    '.flex',
    '.flex-img',
    '.ul-flex',
    '.secao > h2',
    '.card',
    '.evento-tempo',
    '.aba-habilidade',
    '.painel-habilidade',
    '.giff-container',
    'footer'
].join(', ');

let temporizadoresPendentes = new Set();
let temporizadoresBrilho = new Map();


function agendar(callback, atraso) {
    const id = setTimeout(() => {
        temporizadoresPendentes.delete(id);
        callback();
    }, Math.max(0, atraso));

    temporizadoresPendentes.add(id);
    return id;
}


function destacarElemento(elemento) {
    if (!modoSismicoAtivo || !elemento.isConnected) return;

    elemento.classList.add('elemento-detectado');

    const anterior = temporizadoresBrilho.get(elemento);

    if (anterior !== undefined) {
        clearTimeout(anterior);
        temporizadoresPendentes.delete(anterior);
    }

    const novoTemporizador = agendar(() => {
        elemento.classList.remove('elemento-detectado');
        temporizadoresBrilho.delete(elemento);
    }, DURACAO_BRILHO);

    temporizadoresBrilho.set(elemento, novoTemporizador);
}


/* SOM: batida grave sintetizada com Web Audio */

let audioCtx = null;
let somLigado = true;

function tocarBatida(forca) {
    if (!somLigado) return;

    try {
        audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();

        const t = audioCtx.currentTime;
        const oscilador = audioCtx.createOscillator();
        const ganho = audioCtx.createGain();

        oscilador.type = 'sine';
        oscilador.frequency.setValueAtTime(110, t);
        oscilador.frequency.exponentialRampToValueAtTime(38, t + 0.4);

        ganho.gain.setValueAtTime(forca, t);
        ganho.gain.exponentialRampToValueAtTime(0.001, t + 0.6);

        oscilador.connect(ganho).connect(audioCtx.destination);
        oscilador.start(t);
        oscilador.stop(t + 0.6);
    } catch (erro) {
        /* sem áudio disponível: segue sem som */
    }
}

const botaoSom = document.getElementById('som-sismico');

if (botaoSom) {
    botaoSom.addEventListener('click', () => {
        somLigado = !somLigado;
        botaoSom.textContent = somLigado ? '🔊 Som ligado' : '🔇 Som desligado';
        botaoSom.setAttribute('aria-pressed', String(somLigado));
    });
}


/* CRIAR ONDAS */

function criarOnda(
    x = Math.random() * window.innerWidth,
    y = Math.random() * window.innerHeight,
    vibrar = false
) {
    if (!modoSismicoAtivo || !camadaSismica) return;

    const largura = window.innerWidth;
    const altura = window.innerHeight;

    /* vibração no celular quando o visitante "bate o pé" */
    if (vibrar && navigator.vibrate) navigator.vibrate(40);

    tocarBatida(vibrar ? 0.6 : 0.3);

    const onda = document.createElement('div');

    onda.className = 'onda-sismica';
    onda.style.left = x + 'px';
    onda.style.top = y + 'px';
    onda.style.animationDuration = DURACAO_ONDA + 'ms';

    const maiorDistancia = Math.max(
        Math.hypot(x, y),
        Math.hypot(largura - x, y),
        Math.hypot(x, altura - y),
        Math.hypot(largura - x, altura - y)
    );

    onda.style.setProperty(
        '--escala-final',
        Math.max(1, maiorDistancia / 50)
    );

    camadaSismica.appendChild(onda);

    const elementos = document.querySelectorAll(seletoresDetectaveis);

    elementos.forEach((elemento) => {
        const retangulo = elemento.getBoundingClientRect();

        if (retangulo.width === 0 || retangulo.height === 0) return;

        const centroX = retangulo.left + retangulo.width / 2;
        const centroY = retangulo.top + retangulo.height / 2;

        const distancia = Math.hypot(
            centroX - x,
            centroY - y
        );

        const atraso = maiorDistancia > 0
            ? (distancia / maiorDistancia) * DURACAO_ONDA
            : 0;

        agendar(() => {
            destacarElemento(elemento);
        }, atraso);
    });

    onda.addEventListener('animationend', () => {
        onda.remove();
    }, { once: true });
}


/* DESATIVAR SENTIDO SÍSMICO */

function desativarSismico() {
    modoSismicoAtivo = false;

    clearInterval(intervaloOndas);
    clearTimeout(temporizadorSismico);

    intervaloOndas = null;
    temporizadorSismico = null;

    temporizadoresPendentes.forEach((id) => {
        clearTimeout(id);
    });

    temporizadoresPendentes.clear();
    temporizadoresBrilho.clear();

    document.body.classList.remove('modo-sismico');

    document.querySelectorAll('.elemento-detectado').forEach((elemento) => {
        elemento.classList.remove('elemento-detectado');
    });

    camadaSismica.replaceChildren();

    botaoSismico.classList.remove('ativo');
    botaoSismico.textContent = 'Ativar Sentido Sísmico';
    botaoSismico.setAttribute('aria-pressed', 'false');
}


/* ATIVAR SENTIDO SÍSMICO */

if (botaoSismico && camadaSismica) {
    botaoSismico.addEventListener('click', () => {

        if (modoSismicoAtivo) {
            desativarSismico();
            return;
        }

        modoSismicoAtivo = true;

        document.body.classList.add('modo-sismico');

        botaoSismico.classList.add('ativo');
        botaoSismico.textContent = 'Desativar Sentido Sísmico';
        botaoSismico.setAttribute('aria-pressed', 'true');

        criarOnda();

        intervaloOndas = setInterval(
            () => criarOnda(),
            INTERVALO_ENTRE_ONDAS
        );

        temporizadorSismico = setTimeout(
            desativarSismico,
            DURACAO_MODO
        );
    });
}


/* CLIQUE/TOQUE CRIA UMA ONDA NO PONTO TOCADO */

document.addEventListener('click', (evento) => {
    if (!modoSismicoAtivo || evento.target.closest('#ativar-sismico')) return;

    criarOnda(evento.clientX, evento.clientY, true);
});


/* ========================================
   5. VOLTAR AO TOPO
======================================== */

const botaoTopo = document.getElementById('voltar-topo');

if (botaoTopo) {

    function atualizarBotaoTopo() {
        botaoTopo.classList.toggle(
            'visivel',
            window.scrollY > 400
        );
    }

    window.addEventListener(
        'scroll',
        limitarPorFrame(atualizarBotaoTopo),
        { passive: true }
    );

    atualizarBotaoTopo();

    botaoTopo.addEventListener('click', () => {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
}


/* ========================================
   6. LINHA DO TEMPO INTERATIVA
======================================== */

document.querySelectorAll('.evento-tempo').forEach((evento) => {
    function alternar() {
        const aberto = evento.classList.toggle('aberto');
        evento.setAttribute('aria-expanded', String(aberto));
    }

    evento.addEventListener('click', alternar);

    evento.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            alternar();
        }
    });
});


/* ========================================
   7. HABILIDADES (ABAS)
======================================== */

const abasHabilidade = document.querySelectorAll('.aba-habilidade');

abasHabilidade.forEach((aba) => {
    aba.addEventListener('click', () => {
        abasHabilidade.forEach((outra) => {
            const ativa = outra === aba;
            outra.classList.toggle('ativa', ativa);
            outra.setAttribute('aria-selected', String(ativa));
        });

        document.querySelectorAll('.painel-habilidade').forEach((painel) => {
            painel.hidden = painel.id !== 'hab-' + aba.dataset.alvo;
        });
    });
});

const botaoTestar = document.getElementById('testar-sismico');

if (botaoTestar && botaoSismico) {
    botaoTestar.addEventListener('click', () => {
        if (!modoSismicoAtivo) botaoSismico.click();
    });
}