const video = document.getElementById('camera');
const canvasOverlay = document.getElementById('overlay');
const photos = document.getElementById('photos');

// Variáveis globais para gerenciar os estados dos filtros
let filtroAtual = 'normal';
let cachorrinhoAtivo = false; 
let aranhaAtivo = false; 
let palhacoAtivo = false;
let lacoAtivo = false;
let mascaraAtiva = false;
let gatoAtivo = false;

// ==========================================
// CARREGAMENTO DOS FILTROS DE IMAGEM
// ==========================================
const imgFiltroCachorro = new Image();
imgFiltroCachorro.src = 'cachorro.png'; 

const imgFiltroAranha = new Image(); 
imgFiltroAranha.src = 'R.png'; 

const imgFiltroPalhaco = new Image(); // CORRIGIDO: Nome padronizado com P maiúsculo
imgFiltroPalhaco.src = 'palhaco.png'; 

const imgFiltrolaco = new Image();
imgFiltrolaco.src = 'laco.png';  

const imgFiltromascara = new Image();
imgFiltromascara.src = 'mascara.png';

const imgFiltrogato = new Image();
imgFiltrogato.src = 'gato.png';
 
// 1.  Ca rregar os modelos do Face-Api.js e depois iniciar a câmera
async function inicializar() {
    try {
        await Promise.all([
            faceapi.nets.ssdMobilenetv1.loadFromUri('./models'), 
            faceapi.nets.faceLandmark68Net.loadFromUri('./models'),
            faceapi.nets.faceExpressionNet.loadFromUri('./models')
        ]);
        
        startCamera();
    } catch (error) {
        console.error("Erro ao carregar modelos do Face-Api:", error);
        alert('Erro ao carregar os modelos de IA. Verifique se a pasta models existe.');
    }
}

// 2. Iniciar o streaming da câmera
async function startCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        video.srcObject = stream;
    } catch (error) {
        alert('Erro ao acessar a câmera: ' + error.message);
    }
}

// Ouvir o evento de quando o vídeo começa a rodar para alinhar o Canvas e iniciar a IA
video.addEventListener('play', () => {
    const displaySize = { width: video.offsetWidth, height: video.offsetHeight };
    faceapi.matchDimensions(canvasOverlay, displaySize);

    setInterval(async () => {
        const contextOverlay = canvasOverlay.getContext('2d');
        
        // Sempre limpa o canvas a cada frame
        contextOverlay.clearRect(0, 0, canvasOverlay.width, canvasOverlay.height);

        // Só ativa o detector de rosto se houver alguma máscara de imagem ligada
        if (cachorrinhoAtivo || aranhaAtivo || palhacoAtivo || lacoAtivo || mascaraAtiva || gatoAtivo) {
            const detections = await faceapi.detectAllFaces(video).withFaceLandmarks();
            const resizedDetections = faceapi.resizeResults(detections, displaySize);

            if (resizedDetections.length > 0) {
                resizedDetections.forEach(detection => {
                    const landmarks = detection.landmarks;

                    // Pontos base de cálculo
                    const pontaNariz = landmarks.getNose()[3]; 
                    const contornoRosto = landmarks.getJawOutline();
                    const bochechaEsquerda = contornoRosto[0];
                    const bochechaDireita = contornoRosto[16];

                    const larguraRosto = Math.abs(bochechaDireita.x - bochechaEsquerda.x);

                    // Lógica para desenhar o CACHORRINHO
                    if (cachorrinhoAtivo) {
                        const larguraFiltro = larguraRosto * 1.4; 
                        const alturaFiltro = larguraFiltro * 1.0; 
                        const filtroX = pontaNariz.x - (larguraFiltro / 2);
                        const filtroY = pontaNariz.y - (alturaFiltro * 0.65); 

                        contextOverlay.drawImage(imgFiltroCachorro, filtroX, filtroY, larguraFiltro, alturaFiltro);
                    }
                    
                    // LÓGICA PARA DESENHAR O HOMEM-ARANHA
                    else if (aranhaAtivo) {
                        const larguraFiltro = larguraRosto * 1.35; 
                        const alturaFiltro = larguraFiltro * 1.35; 
                        const filtroX = pontaNariz.x - (larguraFiltro / 2);
                        const filtroY = pontaNariz.y - (alturaFiltro * 0.52); 

                        contextOverlay.drawImage(imgFiltroAranha, filtroX, filtroY, larguraFiltro, alturaFiltro);
                    }

                    // LÓGICA PARA DESENHAR O PALHACO
                    else if (palhacoAtivo) {
                        const larguraFiltro = larguraRosto * 2.0; 
                        const alturaFiltro = larguraFiltro * 1.35; 
                        const filtroX = pontaNariz.x - (larguraFiltro / 2);
                        const filtroY = pontaNariz.y - (alturaFiltro * 0.52); 

                        // CORRIGIDO: Agora aponta exatamente para a variável correta com P maiúsculo
                        contextOverlay.drawImage(imgFiltroPalhaco, filtroX, filtroY, larguraFiltro, alturaFiltro);
                    }

                    // LÓGICA PARA DESENHAR O LAÇO
                    else if (lacoAtivo) {
                        // 1. Pegamos os pontos das sobrancelhas esquerda e direita
                        const sobrancelhaEsquerda = landmarks.getLeftEyeBrow();
                        const sobrancelhaDireita = landmarks.getRightEyeBrow();

                        // 2. Achamos um ponto central aproximado entre as duas sobrancelhas (região da testa)
                        const testaX = (sobrancelhaEsquerda[2].x + sobrancelhaDireita[2].x) / 2;
                        const testaY = (sobrancelhaEsquerda[2].y + sobrancelhaDireita[2].y) / 2;

                        // 3. Definimos o tamanho do laço (ajuste o multiplicador se achar grande ou pequeno)
                        const larguraFiltro = larguraRosto * 1.0; 
                        const alturaFiltro = larguraFiltro * 0.6; // Geralmente laços são mais largos do que altos

                        // 4. Centralizamos o laço no eixo X com base na testa
                        const filtroX = testaX - (larguraFiltro / 2);

                        // 5. No eixo Y, subimos o laço para cima da linha das sobrancelhas
                        // Multiplicar a alturaFiltro por 1.1 ou 1.2 joga o laço totalmente para o topo da cabeça
                        const filtroY = testaY - (alturaFiltro * 1.2); 

                        contextOverlay.drawImage(imgFiltrolaco, filtroX, filtroY, larguraFiltro, alturaFiltro);
                    }

                     else if (gatoAtivo) {
                        // 1. Pegamos os pontos das sobrancelhas esquerda e direita
                        const sobrancelhaEsquerda = landmarks.getLeftEyeBrow();
                        const sobrancelhaDireita = landmarks.getRightEyeBrow();

                        // 2. Achamos um ponto central aproximado entre as duas sobrancelhas (região da testa)
                        const testaX = (sobrancelhaEsquerda[2].x + sobrancelhaDireita[2].x) / 2;
                        const testaY = (sobrancelhaEsquerda[2].y + sobrancelhaDireita[2].y) / 2;

                        // 3. Definimos o tamanho do laço (ajuste o multiplicador se achar grande ou pequeno)
                        const larguraFiltro = larguraRosto * 2.0; 
                        const alturaFiltro = larguraFiltro * 0.6; // Geralmente laços são mais largos do que altos

                        // 4. Centralizamos o laço no eixo X com base na testa
                        const filtroX = testaX - (larguraFiltro / 2);

                        // 5. No eixo Y, subimos o laço para cima da linha das sobrancelhas
                        // Multiplicar a alturaFiltro por 1.1 ou 1.2 joga o laço totalmente para o topo da cabeça
                        const filtroY = testaY - (alturaFiltro * 1.2); 

                        contextOverlay.drawImage(imgFiltrogato, filtroX, filtroY, larguraFiltro, alturaFiltro);
                    }

                    // LÓGICA PARA DESENHAR A MÁSCARA
                else if (mascaraAtiva) {
                    // 1. Pegamos os pontos de mapeamento do olho esquerdo e direito
                    const olhoEsquerdo = landmarks.getLeftEye();
                    const olhoDireito = landmarks.getRightEye();

                    // 2. Calculamos o centro exato entre os dois olhos
                    // Ponto [0] do olho esquerdo é o canto externo esquerdo, ponto [3] do olho direito é o canto externo direito
                    const olhoEsquerdoX = olhoEsquerdo[0].x;
                    const olhoDireitoX = olhoDireito[3].x;
                    
                    // Média para achar o centro horizontal (X) e vertical (Y) dos olhos
                    const centroOlhosX = (olhoEsquerdoX + olhoDireitoX) / 2;
                    const centroOlhosY = (olhoEsquerdo[0].y + olhoDireito[3].y) / 2;

                    // 3. Definimos a largura com base na distância real entre os olhos (com uma folga para cobrir as laterais)
                    const larguraFiltro = larguraRosto * 3.5; // Altere se quiser a máscara mais larga ou justa
                    const alturaFiltro = larguraFiltro * 0.5;  // Ajuste de acordo com a proporção da sua imagem (geralmente máscaras de olho são deitadas/largas)

                    // 4. Centralizamos a máscara usando o ponto central dos olhos
                    const filtroX = centroOlhosX - (larguraFiltro / 2);
                    
                    // 5. Posicionamos no eixo Y vertical
                    // Multiplicar por 0.5 centraliza a imagem exatamente em cima da linha da pupila
                    const filtroY = centroOlhosY - (alturaFiltro * 0.5); 

                    contextOverlay.drawImage(imgFiltromascara, filtroX, filtroY, larguraFiltro, alturaFiltro);
                }
                });
            }
        }
    }, 100);
});

// 3. Função para gerenciar os filtros de cor E os filtros de imagem
function mudarFiltro(filtro) {
    if (filtro === 'cachorrinho') {
        cachorrinhoAtivo = !cachorrinhoAtivo;
        aranhaAtivo = false; 
        palhacoAtivo = false; 
        mascaraAtiva = false;   
        return; 
    }

    if (filtro === 'aranha') {
        aranhaAtivo = !aranhaAtivo;
        cachorrinhoAtivo = false; 
        palhacoAtivo = false; 
        mascaraAtiva = false;   
        return; 
    }

    if (filtro === 'palhaco') {
        palhacoAtivo = !palhacoAtivo;
        cachorrinhoAtivo = false; 
        aranhaAtivo = false; 
        return; 
    }

    if (filtro === 'laco') {
        lacoAtivo = !lacoAtivo;
        cachorrinhoAtivo = false; 
        aranhaAtivo = false; 
        palhacoAtivo = false; 
        mascaraAtiva = false;   
        return; 
    }

    if (filtro === 'mascara') {
        mascaraAtiva = !mascaraAtiva;
        cachorrinhoAtivo = false; 
        aranhaAtivo = false; 
        palhacoAtivo = false; 
        lacoAtivo = false;   
        return; 
    }

    if (filtro === 'gato') {
        gatoAtivo = !gatoAtivo;
        cachorrinhoAtivo = false; 
        aranhaAtivo = false;
        palhacoAtivo = false;
        lacoAtivo = false; 
        mascaraAtiva = false;   
        return; 
    }

    // Se escolheu qualquer outro filtro de cor, salva na variável global
    filtroAtual = filtro;
    
    // Aplica os filtros visuais de CSS no elemento de vídeo
    if (filtro === 'cinza') video.style.filter = 'grayscale(100%)';
    else if (filtro === 'antiga') video.style.filter = 'sepia(100%)';
    else if (filtro === 'desfoque') video.style.filter = 'blur(3px)';
    else if (filtro === 'brilho') video.style.filter = 'brightness(180%)';
    else if (filtro === 'saturacao') video.style.filter = 'saturate(200%)';
    else if (filtro === 'inverterCor') video.style.filter = 'invert(100%)';
    else if (filtro === 'opacidade') video.style.filter = 'opacity(50%)';
    else video.style.filter = 'none';
}

// 4. Capturar a foto
function capturarPhoto() {
    const photo = document.createElement('canvas');
    photo.width = video.videoWidth;
    photo.height = video.videoHeight;

    const context = photo.getContext('2d');

    // Efeito de espelhamento padrão para parecer uma selfie natural
    context.translate(photo.width, 0);
    context.scale(-1, 1);

    // Aplica os filtros de cores no Canvas da foto
    switch (filtroAtual) {
        case 'cinza':
            context.filter = 'grayscale(100%)';
            break;
        case 'antiga':
            context.filter = 'sepia(100%)';
            break;
        case 'desfoque':
            context.filter = 'blur(5px)'; 
            break;
        case 'brilho':
            context.filter = 'brightness(180%)';
            break;
        case 'saturacao':
            context.filter = 'saturate(200%)';
            break;
        case 'inverterCor':
            context.filter = 'invert(100%)';
            break;
        case 'opacidade':
            context.filter = 'opacity(50%)';
            break;
        case 'inverter':
            context.scale(1, -1);
            context.translate(0, -photo.height); 
            break;
    }

    // Desenha o frame atual do vídeo na foto final
    context.drawImage(video, 0, 0, photo.width, photo.height);
    
    // Copia o overlay ativo (seja cachorro, aranha ou palhaço) para a Polaroid final
    if (cachorrinhoAtivo || aranhaAtivo || palhacoAtivo || lacoAtivo || mascaraAtiva || gatoAtivo) {
        context.save();
        context.translate(photo.width, 0);
        context.scale(-1, 1);
        context.drawImage(canvasOverlay, 0, 0, photo.width, photo.height);
        context.restore();
    }

    // Adiciona a foto na galeria Polaroid abaixo
    photos.appendChild(photo);
}

// Inicializa o processo carregando os modelos primeiro
inicializar();