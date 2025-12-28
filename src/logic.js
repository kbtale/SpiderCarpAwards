/**
 * SpidercarpAwards - Logic Controller
 * ====================================
 * State Machine con 3 estados por categoría:
 * - Step 0: Mostrar terna completa
 * - Step 1: Revelar finalistas
 * - Step 2: Revelar ganador
 */

import { awardsData } from '../data.js';

// ============================================
// STATE MANAGEMENT
// ============================================

let currentIndex = 0;  // Índice de la categoría actual
let currentStep = 0;   // Paso actual (0, 1, 2)

// DOM References
const stage = document.getElementById('stage');
const mainBtn = document.getElementById('mainBtn');
const categoryTitle = document.getElementById('categoryTitle');

// ============================================
// AUDIO SYSTEM
// ============================================

const audioCache = {};
let currentDrumroll = null;
let audioContext = null;
let drumrollInterval = null;

/**
 * Inicializa el AudioContext (necesario para Web Audio API).
 */
function getAudioContext() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    return audioContext;
}

/**
 * Genera un drumroll sintético usando Web Audio API.
 */
function playSyntheticDrumroll() {
    const ctx = getAudioContext();
    
    // Función para un golpe de tambor
    const playHit = () => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        // Sonido de tambor (ruido + tono bajo)
        osc.frequency.setValueAtTime(150 + Math.random() * 50, ctx.currentTime);
        osc.type = 'triangle';
        
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialDecayTo?.(0.01, ctx.currentTime + 0.1) || 
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
        
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.1);
    };
    
    // Redoble: muchos golpes rápidos
    let speed = 50; // ms entre golpes
    drumrollInterval = setInterval(() => {
        playHit();
        // Acelerar gradualmente
        if (speed > 30) speed -= 0.5;
    }, speed);
    
    // Guardar referencia para poder detenerlo
    currentDrumroll = { synthetic: true };
}

/**
 * Genera un sonido de victoria/fanfare sintético.
 */
function playSyntheticWinner() {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    // Secuencia de notas ascendentes (fanfare)
    const notes = [392, 523, 659, 784]; // G4, C5, E5, G5
    
    notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.frequency.value = freq;
        osc.type = 'square';
        
        const startTime = now + i * 0.15;
        gain.gain.setValueAtTime(0.2, startTime);
        gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.4);
        
        osc.start(startTime);
        osc.stop(startTime + 0.4);
    });
    
    // Nota final sostenida
    setTimeout(() => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.frequency.value = 1047; // C6
        osc.type = 'sine';
        
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1);
        
        osc.start();
        osc.stop(ctx.currentTime + 1);
    }, 600);
}

/**
 * Genera un sonido pop sintético para transiciones.
 */
function playSyntheticPop() {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.frequency.setValueAtTime(600, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.1);
    osc.type = 'sine';
    
    gain.gain.setValueAtTime(0.4, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
    
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
}

/**
 * Reproduce un sonido según el tipo.
 * Intenta cargar el archivo mp3, si falla usa síntesis de audio.
 * @param {string} type - Tipo de sonido: 'drumroll', 'winner', 'pop'
 */
function playSound(type) {
    const sounds = {
        drumroll: 'assets/sounds/drumroll.mp3',
        winner: 'assets/sounds/winner.m4a',
        pop: 'assets/sounds/pop.mp3'
    };
    
    // Configuración de tiempo de inicio para cada sonido
    const startTimes = {
        drumroll: 0,
        winner: 2,  // Empieza en el segundo 2
        pop: 0
    };
    
    const syntheticFallbacks = {
        drumroll: playSyntheticDrumroll,
        winner: playSyntheticWinner,
        pop: playSyntheticPop
    };
    
    const path = sounds[type];
    if (!path) return;
    
    // Si ya sabemos que el archivo no existe, usar sintético directamente
    if (audioCache[type] === 'fallback') {
        syntheticFallbacks[type]?.();
        return;
    }
    
    try {
        if (!audioCache[type]) {
            audioCache[type] = new Audio(path);
        }
        
        const audio = audioCache[type];
        audio.currentTime = startTimes[type] || 0;
        
        // Volumen reducido para todos los efectos
        audio.volume = 0.3;
        
        if (type === 'drumroll') {
            audio.loop = true;
            currentDrumroll = audio;
        }
        
        const playPromise = audio.play();
        
        if (playPromise) {
            playPromise.catch(err => {
                console.warn(`Audio ${type} no disponible, usando síntesis:`, err.message);
                audioCache[type] = 'fallback';
                syntheticFallbacks[type]?.();
            });
        }
    } catch (err) {
        console.warn(`Error al cargar audio ${type}, usando síntesis:`, err.message);
        audioCache[type] = 'fallback';
        syntheticFallbacks[type]?.();
    }
}

/**
 * Detiene el drumroll si está sonando (archivo o sintético).
 */
function stopDrumroll() {
    // Detener drumroll de archivo
    if (currentDrumroll && !currentDrumroll.synthetic) {
        currentDrumroll.pause();
        currentDrumroll.currentTime = 0;
        currentDrumroll.loop = false;
    }
    
    // Detener drumroll sintético
    if (drumrollInterval) {
        clearInterval(drumrollInterval);
        drumrollInterval = null;
    }
    
    currentDrumroll = null;
}

// Fallback images para cuando no cargan las imágenes
const FALLBACK_IMAGE = 'assets/images/placeholder.png';
const FEMALE_FALLBACK_IMAGE = 'assets/images/femalePlaceholder.png';

// Lista de nombres femeninos para asignar el placeholder correcto
const FEMALE_NAMES = ['Reni', 'Mili', 'Clari', 'Orne', 'Rosarito', 'Caro'];

/**
 * Obtiene la imagen de fallback correcta según el nombre del candidato.
 * @param {string} name - Nombre del candidato
 * @returns {string} - Ruta de la imagen de fallback
 */
function getFallbackImage(name) {
    // Verificar si el nombre base (sin paréntesis) está en la lista de mujeres
    const baseName = name.split('(')[0].trim();
    return FEMALE_NAMES.includes(baseName) ? FEMALE_FALLBACK_IMAGE : FALLBACK_IMAGE;
}

// ============================================
// INITIALIZATION
// ============================================

/**
 * Inicializa la aplicación.
 * Lee el progreso guardado en localStorage y renderiza la categoría actual.
 */
export function init() {
    // Recuperar progreso de localStorage
    const savedIndex = localStorage.getItem('spiderAwardsIndex');
    currentIndex = savedIndex ? parseInt(savedIndex, 10) : 0;
    currentStep = 0;

    // Verificar si ya terminaron todas las categorías
    if (currentIndex >= awardsData.length) {
        showEndScreen();
        return;
    }

    // Renderizar la primera categoría
    renderCategory();
    updateButton();
    updateNavButtons();

    // Event listener para el botón principal
    mainBtn.addEventListener('click', handleButtonClick);
    
    // Event listeners para navegación
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    
    prevBtn.addEventListener('click', () => navigateTo(currentIndex - 1));
    nextBtn.addEventListener('click', () => navigateTo(currentIndex + 1));
}

/**
 * Navega a una categoría específica (resetea el step a 0).
 * @param {number} index - Índice de la categoría
 */
function navigateTo(index) {
    if (index < 0 || index >= awardsData.length) return;
    
    currentIndex = index;
    currentStep = 0;
    localStorage.setItem('spiderAwardsIndex', index.toString());
    
    // Animación de transición
    gsap.to('.candidate-card', {
        opacity: 0,
        y: -50,
        duration: 0.3,
        stagger: 0.05,
        onComplete: () => {
            renderCategory();
            updateButton();
            updateNavButtons();
            
            gsap.from('.candidate-card', {
                opacity: 0,
                y: 50,
                duration: 0.4,
                stagger: 0.1,
                ease: 'back.out(1.4)'
            });
        }
    });
}

/**
 * Actualiza el estado de los botones de navegación.
 */
function updateNavButtons() {
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    
    prevBtn.disabled = currentIndex <= 0;
    nextBtn.disabled = currentIndex >= awardsData.length - 1;
}

// ============================================
// RENDERING
// ============================================

/**
 * Mezcla un array usando el algoritmo Fisher-Yates.
 * @param {Array} array - Array a mezclar
 * @returns {Array} - Nuevo array mezclado
 */
function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

/**
 * Renderiza la categoría actual en el DOM.
 * Crea las 5 cartas de candidatos con sus imágenes y nombres.
 * Los candidatos se mezclan aleatoriamente para crear suspenso.
 */
function renderCategory() {
    const category = awardsData[currentIndex];
    
    // Actualizar título
    categoryTitle.textContent = category.category;
    
    // Limpiar el stage
    stage.innerHTML = '';
    
    // Mezclar candidatos para que no sea predecible
    const shuffledCandidates = shuffleArray(category.candidates);
    
    // Crear las cartas de candidatos
    shuffledCandidates.forEach((candidate, index) => {
        const card = document.createElement('article');
        card.className = 'candidate-card';
        card.id = `card-${index}`;
        card.dataset.isFinalist = candidate.isFinalist;
        card.dataset.isChampion = candidate.isChampion;
        
        // Detectar nombres largos para ajustar tipografía
        const isLongName = candidate.name.length > 12;
        const nameClass = isLongName ? 'long-name' : '';
        // Obtener fallback correcto según género
        const fallback = getFallbackImage(candidate.name);
        
        card.innerHTML = `
            <div class="candidate-img">
                <img src="${candidate.img}" alt="${candidate.name}" 
                     onerror="this.onerror=null; this.src='${fallback}';" />
            </div>
            <div class="candidate-name">
                <h3 class="${nameClass}">${candidate.name}</h3>
            </div>
            <div class="crown-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="#FFD700" width="48" height="48">
                    <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm-1 2h16v2H4v-2z"/>
                </svg>
            </div>
        `;
        
        stage.appendChild(card);
    });

    // Reset visual de todas las cartas
    gsap.set('.candidate-card', {
        y: 0,
        opacity: 1,
        scale: 1,
        filter: 'grayscale(0%)',
        zIndex: 1,
        boxShadow: 'none',
        borderColor: 'var(--river-white)'
    });
    
    // Ocultar coronas inicialmente
    gsap.set('.crown-icon', { autoAlpha: 0, y: -20 });
}

/**
 * Actualiza el texto del botón según el estado actual.
 */
function updateButton() {
    switch (currentStep) {
        case 0:
            mainBtn.textContent = 'REVELAR FINALISTAS';
            break;
        case 1:
            mainBtn.textContent = 'REVELAR GANADOR';
            break;
        case 2:
            mainBtn.textContent = 'SIGUIENTE TERNA';
            break;
    }
}

// ============================================
// EVENT HANDLERS
// ============================================

/**
 * Manejador del click en el botón principal.
 * Controla la máquina de estados y ejecuta las animaciones correspondientes.
 */
function handleButtonClick() {
    switch (currentStep) {
        case 0:
            // Revelar finalistas (sin sonido)
            animateFinalists();
            currentStep = 1;
            updateButton();
            break;
            
        case 1:
            // Revelar ganador
            stopDrumroll();
            playSound('winner');
            animateChampion();
            currentStep = 2;
            updateButton();
            break;
            
        case 2:
            // Avanzar a siguiente categoría
            playSound('pop');
            nextCategory();
            break;
    }
}

/**
 * Avanza a la siguiente categoría.
 * Guarda el progreso en localStorage y resetea el estado.
 */
function nextCategory() {
    currentIndex++;
    currentStep = 0;
    
    // Guardar progreso en localStorage
    localStorage.setItem('spiderAwardsIndex', currentIndex.toString());
    
    // Verificar si quedan categorías
    if (currentIndex >= awardsData.length) {
        showEndScreen();
        return;
    }
    
    // Animación de salida antes de renderizar la siguiente
    const tl = gsap.timeline({
        onComplete: () => {
            renderCategory();
            updateButton();
            
            // Animación de entrada de las nuevas cartas
            gsap.from('.candidate-card', {
                y: 100,
                opacity: 0,
                duration: 0.5,
                stagger: 0.1,
                ease: 'back.out(1.4)'
            });
        }
    });
    
    tl.to('.candidate-card', {
        y: -100,
        opacity: 0,
        duration: 0.4,
        stagger: 0.05,
        ease: 'power2.in'
    });
}

// ============================================
// ANIMATIONS
// ============================================

/**
 * Anima la revelación de los 3 finalistas.
 * Los finalistas suben, los eliminados bajan y se atenúan.
 */
function animateFinalists() {
    const tl = gsap.timeline();
    
    // Obtener cartas de finalistas y eliminados
    const finalists = document.querySelectorAll('[data-is-finalist="true"]');
    const eliminated = document.querySelectorAll('[data-is-finalist="false"]');
    
    // Pequeña pausa dramática inicial
    tl.to({}, { duration: 0.3 });
    
    // Animación de eliminados (bajan y se atenúan)
    tl.to(eliminated, {
        y: 50,
        opacity: 0.2,
        filter: 'grayscale(100%)',
        duration: 0.6,
        ease: 'power2.out',
        stagger: 0.1
    });
    
    // Animación de finalistas (suben con efecto elástico)
    tl.to(finalists, {
        y: -50,
        duration: 0.6,
        ease: 'back.out(1.7)',
        stagger: 0.15
    }, '-=0.3'); // Overlap con la animación anterior
    
    // Efecto de brillo sutil en los finalistas
    tl.to(finalists, {
        boxShadow: '0 8px 25px rgba(228, 0, 43, 0.4)',
        borderColor: 'var(--river-red)',
        duration: 0.4
    }, '-=0.2');
}

/**
 * Anima la revelación del ganador.
 * El ganador sube más, se agranda y recibe efectos especiales.
 * Los otros finalistas bajan y se atenúan.
 */
function animateChampion() {
    const tl = gsap.timeline();
    
    // Obtener cartas - soporta múltiples campeones
    const champions = document.querySelectorAll('[data-is-champion="true"]');
    const losers = document.querySelectorAll('[data-is-finalist="true"][data-is-champion="false"]');
    
    // Los perdedores bajan
    tl.to(losers, {
        y: 50,
        opacity: 0.2,
        filter: 'grayscale(100%)',
        scale: 0.9,
        duration: 0.5,
        ease: 'power2.out',
        stagger: 0.1
    });
    
    // Los ganadores suben y se agrandan
    tl.to(champions, {
        y: -100,
        scale: 1.25,
        zIndex: 100,
        duration: 0.7,
        ease: 'back.out(1.7)',
        stagger: 0.1
    }, '-=0.3');
    
    // Efecto dorado en los ganadores
    tl.to(champions, {
        boxShadow: '0 0 40px #FFD700, 0 0 80px rgba(255, 215, 0, 0.5)',
        borderColor: '#FFD700',
        duration: 0.5,
        ease: 'power2.out'
    }, '-=0.3');
    
    // Mostrar las coronas de todos los ganadores
    champions.forEach(champion => {
        const crown = champion.querySelector('.crown-icon');
        tl.to(crown, {
            autoAlpha: 1,
            y: 0,
            duration: 0.5,
            ease: 'back.out(2)'
        }, '-=0.4');
    });
    
    // Efecto de pulso en el brillo dorado
    tl.to(champions, {
        boxShadow: '0 0 60px #FFD700, 0 0 100px rgba(255, 215, 0, 0.6)',
        duration: 0.3,
        yoyo: true,
        repeat: 2,
        ease: 'power1.inOut'
    });
    
    // Disparar confeti cuando la animación esté casi completa
    tl.call(() => {
        launchConfetti();
    }, null, '-=0.5');
}

/**
 * Dispara el efecto de confeti usando canvas-confetti.
 */
function launchConfetti() {
    // Colores oficiales de River Plate
    const riverColors = ['#E4002B', '#FFFFFF', '#000000'];
    
    // Ráfaga principal
    confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: riverColors
    });
    
    // Segunda ráfaga con delay para efecto más dramático
    setTimeout(() => {
        confetti({
            particleCount: 80,
            spread: 100,
            origin: { y: 0.7, x: 0.3 },
            colors: riverColors
        });
        
        confetti({
            particleCount: 80,
            spread: 100,
            origin: { y: 0.7, x: 0.7 },
            colors: riverColors
        });
    }, 200);
}

// ============================================
// END SCREEN
// ============================================

/**
 * Muestra la pantalla de fin cuando se terminan todas las categorías.
 */
function showEndScreen() {
    categoryTitle.textContent = '🏆 FIN DE LA TRANSMISIÓN 🏆';
    
    stage.innerHTML = `
        <div class="end-message">
            <h2>¡Gracias por ver los SpidercarpAwards!</h2>
            <p>Nos vemos en la próxima edición</p>
        </div>
    `;
    
    mainBtn.textContent = 'REINICIAR';
    mainBtn.onclick = () => {
        localStorage.removeItem('spiderAwardsIndex');
        currentIndex = 0;
        currentStep = 0;
        renderCategory();
        updateButton();
        mainBtn.onclick = handleButtonClick;
    };
    
    // Confeti celebratorio final
    const duration = 3000;
    const end = Date.now() + duration;
    
    const frame = () => {
        confetti({
            particleCount: 5,
            angle: 60,
            spread: 55,
            origin: { x: 0 },
            colors: ['#E4002B', '#FFFFFF', '#FFD700']
        });
        confetti({
            particleCount: 5,
            angle: 120,
            spread: 55,
            origin: { x: 1 },
            colors: ['#E4002B', '#FFFFFF', '#FFD700']
        });
        
        if (Date.now() < end) {
            requestAnimationFrame(frame);
        }
    };
    
    frame();
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Resetea todo el progreso (útil para debugging).
 */
export function resetProgress() {
    localStorage.removeItem('spiderAwardsIndex');
    currentIndex = 0;
    currentStep = 0;
    renderCategory();
    updateButton();
}

/**
 * Salta a una categoría específica (útil para debugging).
 * @param {number} index - Índice de la categoría
 */
export function goToCategory(index) {
    if (index >= 0 && index < awardsData.length) {
        currentIndex = index;
        currentStep = 0;
        localStorage.setItem('spiderAwardsIndex', index.toString());
        renderCategory();
        updateButton();
    }
}

// Exponer funciones de debug en window para consola
window.spiderAwards = {
    reset: resetProgress,
    goTo: goToCategory,
    get currentCategory() { return awardsData[currentIndex]?.category; },
    get progress() { return `${currentIndex + 1}/${awardsData.length}`; }
};
