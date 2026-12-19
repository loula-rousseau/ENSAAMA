
var b = document.querySelector('#bouton');
var son = document.querySelector('#son');

var AudioContext = window.AudioContext || window.webkitAudioContext;
var contexteAudio = new AudioContext();

var DELAI_BOUTON_MS = 10000;
var timerBouton = null;

// Indique si la séquence des animations a déjà commencé
var animationsDemarrees = false;

function playOrPause(synchroniserAnimations) {
    if (!son) return;

    // Si la musique joue, on la met en pause
    if (!son.paused) {
        son.pause();

        if (b) b.innerHTML = "SON ON";

        // La touche 1 met aussi les animations en pause
        if (synchroniserAnimations && animationsDemarrees) {
            document.dispatchEvent(
                new Event('pauseAnimations')
            );
        }

        return;
    }

    // Si la musique est arrêtée, on la reprend
    function demarrerSon() {
        son.play().then(function() {
            if (b) b.innerHTML = "SON OFF";

            // La touche 1 commande aussi les animations
            if (synchroniserAnimations) {
                if (!animationsDemarrees) {
                    animationsDemarrees = true;

                    document.dispatchEvent(
                        new Event('demarrerAnimations')
                    );
                } else {
                    document.dispatchEvent(
                        new Event('reprendreAnimations')
                    );
                }
            }
        }).catch(function(erreur) {
            console.error("Impossible de lire le son :", erreur);
        });
    }

    if (contexteAudio.state === "suspended") {
        contexteAudio.resume().then(demarrerSon);
    } else {
        demarrerSon();
    }
}


// Clic sur le bouton : délai de 10 secondes pour le son
if (b) {
    b.onclick = function() {
        if (timerBouton) {
            clearTimeout(timerBouton);
            timerBouton = null;
        }

        if (son.paused) {
            b.innerHTML = "PATIENTEZ...";

            timerBouton = setTimeout(function() {
                playOrPause(false);
                timerBouton = null;
            }, DELAI_BOUTON_MS);

        } else {
            playOrPause(false);
        }
    };
}


// Touche 1 : son et animations sans délai
window.addEventListener('keydown', function(event) {
    if (event.key === '1' && !event.repeat) {
        if (timerBouton) {
            clearTimeout(timerBouton);
            timerBouton = null;
        }

        playOrPause(true);
    }
});
