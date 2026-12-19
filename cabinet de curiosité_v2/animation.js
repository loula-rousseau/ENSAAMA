
/* =========================================
   1. HORLOGE COMMUNE DES ANIMATIONS
========================================= */

const horlogeAnimations = {
    temps: 0,
    active: false,
    demarree: false,
    dernierTemps: null
};

window.horlogeAnimations = horlogeAnimations;


// Démarrage initial avec la touche 1
document.addEventListener('demarrerAnimations', function() {
    if (horlogeAnimations.demarree) return;

    horlogeAnimations.temps = 0;
    horlogeAnimations.demarree = true;
    horlogeAnimations.active = true;
    horlogeAnimations.dernierTemps = null;
});


// Mise en pause avec la touche 1
document.addEventListener('pauseAnimations', function() {
    horlogeAnimations.active = false;
    horlogeAnimations.dernierTemps = null;
});


// Reprise sans remettre le temps à zéro
document.addEventListener('reprendreAnimations', function() {
    if (!horlogeAnimations.demarree) return;

    horlogeAnimations.active = true;
    horlogeAnimations.dernierTemps = null;
});


/* =========================================
   2. HORLOGE QUI S'ARRÊTE ET REPREND
========================================= */

function actualiserHorloge(tempsActuel) {

    if (horlogeAnimations.active) {

        if (horlogeAnimations.dernierTemps !== null) {
            horlogeAnimations.temps +=
                (tempsActuel - horlogeAnimations.dernierTemps) / 1000;
        }

        horlogeAnimations.dernierTemps = tempsActuel;

    } else {
        horlogeAnimations.dernierTemps = null;
    }

    actualiserCiel();
    requestAnimationFrame(actualiserHorloge);
}


/* =========================================
   3. ANIMATION DU CIEL
========================================= */

function actualiserCiel() {
    const ciel = document.querySelector('#monCiel');

    if (!ciel) return;

    const t = horlogeAnimations.temps;

    // Noir au départ
    let luminosite = 0;

    // De 20 à 25 secondes : passage du noir au blanc
    if (t >= 66 && t < 75) {
        luminosite = (t - 66) / 5;
    }

    // De 25 à 26 secondes : le ciel reste blanc
    else if (t >= 75 && t < 89) {
        luminosite = 1;
    }

    // De 26 à 26,1 secondes : retour rapide au noir
    else if (t >= 89 && t < 89.1) {
        luminosite = 1 - ((t - 26) / 0.1);
    }

    // Application de la couleur
    const mesh = ciel.getObject3D('mesh');

    if (mesh && mesh.material) {
        const materiaux = Array.isArray(mesh.material)
            ? mesh.material
            : [mesh.material];

        materiaux.forEach(function(materiau) {
            if (materiau.color) {
                materiau.color.setRGB(
                    luminosite,
                    luminosite,
                    luminosite
                );
            }
        });
    } else {
        // Valeur initiale ou secours si le mesh n'est pas prêt
        const niveau = Math.round(luminosite * 255)
            .toString(16)
            .padStart(2, '0');

        ciel.setAttribute(
            'material',
            'color',
            '#' + niveau + niveau + niveau
        );
    }
}



/* =========================================
   4. PLANS AVEC TEMPS PERSONNALISABLES
   + LUMIÈRES SYNCHRONISÉES
========================================= */

AFRAME.registerComponent('apparition-clignotement', {

    schema: {
        apparition: {
            type: 'number',
            default: 5
        },

        clignotement: {
            type: 'number',
            default: 12
        },

        disparition: {
            type: 'number',
            default: 22
        },

        dureeClignotement: {
            type: 'number',
            default: 20
        },

        repetitions: {
            type: 'number',
            default: 10
        }
    },

    init: function() {
        this.derniereOpacite = -1;
        this.derniereIntensite = -1;

        // Récupération de la lumière initiale du plane
        this.lumierePresente = this.el.hasAttribute('light');

        if (this.lumierePresente) {
            const lumiere = this.el.getAttribute('light');

            this.intensiteInitiale = lumiere.intensity;

            // Extinction de la lumière au départ
            this.el.setAttribute('light', 'intensity', 0);
        }

        // Le plan est invisible au départ
        this.el.setAttribute('material', 'transparent', true);
        this.el.setAttribute('material', 'opacity', 0);
    },

    tick: function() {
        const el = this.el;
        const data = this.data;
        const horloge = horlogeAnimations;

        let opacite = 0;
        const t = horloge.temps;

        // Gestion de l'apparition
        if (horloge.demarree) {

            if (
                t >= data.apparition &&
                t < data.disparition
            ) {
                opacite = 1;

                // Gestion du clignotement
                if (t >= data.clignotement) {

                    const tempsClignotement =
                        t - data.clignotement;

                    const demiCycle = Math.max(
                        data.dureeClignotement / 1000,
                        0.001
                    );

                    const dureeTotale =
                        demiCycle * 2 * data.repetitions;

                    if (tempsClignotement < dureeTotale) {

                        const phase =
                            tempsClignotement % (demiCycle * 2);

                        if (phase < demiCycle) {
                            opacite = 1 - phase / demiCycle;
                        } else {
                            opacite =
                                (phase - demiCycle) / demiCycle;
                        }
                    }
                }
            }
        }

        // Application de l'opacité du plane
        if (Math.abs(opacite - this.derniereOpacite) > 0.01) {
            el.setAttribute('material', 'opacity', opacite);
            this.derniereOpacite = opacite;
        }

        // Synchronisation de la lumière avec le plane
        if (this.lumierePresente) {

            const nouvelleIntensite =
                this.intensiteInitiale * opacite;

            if (
                Math.abs(
                    nouvelleIntensite - this.derniereIntensite
                ) > 0.01
            ) {
                el.setAttribute(
                    'light',
                    'intensity',
                    nouvelleIntensite
                );

                this.derniereIntensite = nouvelleIntensite;
            }
        }
    }
});



/* =========================================
   5. PLANE PERMANENT JUSQU'À LA FIN
========================================= */

AFRAME.registerComponent('disparition-fin', {

    schema: {
        temps: {
            type: 'number',
            default: 90
        }
    },

    tick: function() {

        const t = horlogeAnimations.temps;

        if (t >= this.data.temps) {

            this.el.setAttribute('visible', false);

        } else {

            this.el.setAttribute('visible', true);

        }
    }
});


/* =========================================
   6. PANNEAUX AUTOUR D'UNE ZONE 4x4
========================================= */

AFRAME.registerComponent('panneau-circulaire', {

    schema: {
        nombrePositions: { type: 'number', default: 12 },
        rayon: { type: 'number', default: 3 },
        intervalle: { type: 'number', default: 2 },
        duree: { type: 'number', default: 1 },
        hauteur: { type: 'number', default: 1.5 },
        debut: { type: 'number', default: 10 },
        fin: { type: 'number', default: 30 }
    },

    init: function() {

        this.el.setAttribute('visible', false);

        this.prochaineApparition = null;
        this.finApparition = 0;
        this.dernierePosition = -1;

        // Création des positions régulièrement réparties
        this.positions = [];

        for (let i = 0; i < this.data.nombrePositions; i++) {

            const angle =
                (i / this.data.nombrePositions) * Math.PI * 2;

            const x = Math.cos(angle) * this.data.rayon;
            const z = Math.sin(angle) * this.data.rayon;

            // Orientation du panneau vers le centre
            const rotationY =
                Math.atan2(-x, -z) * 180 / Math.PI;

            this.positions.push({
                x: x,
                y: this.data.hauteur,
                z: z,
                rotationY: rotationY
            });
        }
    },


tick: function() {

    const data = this.data;
    const t = horlogeAnimations.temps;

    // Attendre le démarrage de l'horloge
    if (!horlogeAnimations.demarree) {
        this.el.setAttribute('visible', false);
        return;
    }

    // Avant le début de l'effet
    if (t < data.debut) {
        this.el.setAttribute('visible', false);
        this.prochaineApparition = null;
        return;
    }

    // Après la fin de l'effet
    if (t >= data.fin) {
        this.el.setAttribute('visible', false);
        this.prochaineApparition = null;
        this.finApparition = 0;
        return;
    }

    // Première apparition dès le début choisi
    if (this.prochaineApparition === null) {
        this.prochaineApparition = t;
    }

    // Choisir une position au hasard
    if (t >= this.prochaineApparition) {

        let index;

        do {
            index = Math.floor(
                Math.random() * this.positions.length
            );
        } while (
            this.positions.length > 1 &&
            index === this.dernierePosition
        );

        this.dernierePosition = index;

        const position = this.positions[index];

        // Position du panneau
        this.el.setAttribute('position', {
            x: position.x,
            y: position.y,
            z: position.z
        });

        // Orientation du panneau
        this.el.setAttribute('rotation', {
            x: 0,
            y: position.rotationY,
            z: 0
        });

        this.el.setAttribute('visible', true);

        this.finApparition = t + data.duree;

        this.prochaineApparition = t + data.intervalle;
    }

    // Disparition du panneau
    if (t >= this.finApparition) {
        this.el.setAttribute('visible', false);
    }

}});






// Lancement de l'horloge
requestAnimationFrame(actualiserHorloge);
