
/* =====================================================
   EFFETS OBJ — VERSION ALLEGEE
   Objet concerné : #bureau
   Utilise l'horloge window.horlogeAnimations existante.
   ===================================================== */


/* -----------------------------------------------------
   1. REGLAGES MODIFIABLES
   ----------------------------------------------------- */

const REGLAGES_OBJ = {

    // Nombre maximum de points affichés
    maxPoints: 1000,

    // Apparence
    couleur: '#FFFFFF',
    taillePoints: 0.5,

    // TIMING EN SECONDES
    apparition: 25,
    corruption: 55,
    glitch: 45,
    erosion: 87,
    disparition: 88,

    // Durées
    dureeApparition: 20,
    dureeDisparition: 5,
    dureeGlitch: 65,
    dureeErosion: 20,

    // Intensités
    pourcentageCorruption: 10,
    amplitudeCorruption: 8,
    amplitudeGlitch: 0.5,
    pourcentageErosion: 10,

    // Fréquence du glitch en millisecondes
    frequenceGlitch: 100
};

/* -----------------------------------------------------
   2. COMPOSANT A-FRAME
   ----------------------------------------------------- */

(function () {

    AFRAME.registerComponent('effets-obj-sequence', {

        init: function () {

            this.points = null;
            this.geometry = null;
            this.material = null;

            this.positionsBase = null;
            this.positions = null;

            this.nombrePoints = 0;
            this.pret = false;

            this.tempsDepart = 0;
            this.derniereMiseAJourGlitch = 0;

            this.visibilitesOriginales = [];

            // Attendre que le modèle OBJ soit chargé
            if (this.el.getObject3D('mesh')) {
                this.creerPoints();
            } else {
                this.el.addEventListener(
                    'model-loaded',
                    () => this.creerPoints(),
                    { once: true }
                );
            }
        },


        /* -------------------------------------------------
           3. CREATION DES POINTS
           ------------------------------------------------- */

        creerPoints: function () {

            const sommets = [];

            const objet = this.el.object3D;

            objet.updateMatrixWorld(true);

            const inverseMatrice = new THREE.Matrix4()
                .copy(objet.matrixWorld)
                .invert();

            // Récupérer les sommets des différentes parties du OBJ
            objet.traverse(mesh => {

                if (!mesh.isMesh || !mesh.geometry) return;

                const attribut = mesh.geometry.attributes.position;

                if (!attribut) return;

                const matrice = new THREE.Matrix4()
                    .multiplyMatrices(
                        inverseMatrice,
                        mesh.matrixWorld
                    );

                for (let i = 0; i < attribut.count; i++) {

                    const position = new THREE.Vector3(
                        attribut.getX(i),
                        attribut.getY(i),
                        attribut.getZ(i)
                    );

                    position.applyMatrix4(matrice);
                    sommets.push(position);
                }
            });


            if (sommets.length === 0) {
                console.error("Aucun sommet trouvé sur le OBJ.");
                return;
            }


            // Limiter le nombre de points
            const maximum = REGLAGES_OBJ.maxPoints;

            const pas = Math.max(
                1,
                Math.ceil(sommets.length / maximum)
            );

            const selection = [];

            for (let i = 0; i < sommets.length; i += pas) {
                selection.push(sommets[i]);
            }


            // Mélanger les points pour rendre l'érosion aléatoire
            for (let i = selection.length - 1; i > 0; i--) {

                const j = Math.floor(Math.random() * (i + 1));

                [selection[i], selection[j]] =
                    [selection[j], selection[i]];
            }


            this.nombrePoints = selection.length;

            this.positionsBase = new Float32Array(
                this.nombrePoints * 3
            );

            for (let i = 0; i < this.nombrePoints; i++) {

                this.positionsBase[i * 3] = selection[i].x;
                this.positionsBase[i * 3 + 1] = selection[i].y;
                this.positionsBase[i * 3 + 2] = selection[i].z;
            }

            this.positions = new Float32Array(
                this.positionsBase
            );


            // Une seule géométrie pour tous les points
            this.geometry = new THREE.BufferGeometry();

            this.geometry.setAttribute(
                'position',
                new THREE.BufferAttribute(this.positions, 3)
            );


            // Un seul matériau
            this.material = new THREE.PointsMaterial({

            color: REGLAGES_OBJ.couleur,
            size: REGLAGES_OBJ.taillePoints,
            sizeAttenuation: true,

            transparent: true,
            opacity: 0,

            depthWrite: false,

            map: this.creerTextureRonde(),
            alphaTest: 0.5

            });


            this.points = new THREE.Points(
                this.geometry,
                this.material
            );

            this.points.renderOrder = 999;

            this.el.object3D.add(this.points);


            // Départ de la séquence avec l'horloge commune
            const horloge = window.horlogeAnimations;

            this.tempsDepart = horloge ? horloge.temps : 0;

            this.pret = true;

            console.log(
                "OBJ prêt : " + this.nombrePoints + " points affichés."
            );

            console.log(
                "Sommets du modèle original : " + sommets.length
            );
        },

        

        /* -------------------------------------------------
           4. APPARITION
           ------------------------------------------------- */
           creerTextureRonde: function () {

            const canvas = document.createElement('canvas');
            canvas.width = 64;
            canvas.height = 64;

            const contexte = canvas.getContext('2d');

            contexte.beginPath();
            contexte.arc(32, 32, 28, 0, Math.PI * 2);

            contexte.fillStyle = 'white';
            contexte.fill();

            const texture = new THREE.CanvasTexture(canvas);

            return texture;
},

        apparition: function (temps) {

            const progression = Math.min(
                temps / REGLAGES_OBJ.dureeApparition,
                1
            )*0.7;

            this.material.opacity = progression;
        },


        /* -------------------------------------------------
           5. CORRUPTION
           ------------------------------------------------- */

        corruption: function () {

            if (this.corruptionFaite) return;

            this.corruptionFaite = true;

            const nombre = Math.floor(
                this.nombrePoints *
                REGLAGES_OBJ.pourcentageCorruption
            );

            for (let i = 0; i < nombre; i++) {

                const index = i * 3;

                this.positionsBase[index] +=
                    (Math.random() * 2 - 1) *
                    REGLAGES_OBJ.amplitudeCorruption;

                this.positionsBase[index + 1] +=
                    (Math.random() * 2 - 1) *
                    REGLAGES_OBJ.amplitudeCorruption;

                this.positionsBase[index + 2] +=
                    (Math.random() * 2 - 1) *
                    REGLAGES_OBJ.amplitudeCorruption;
            }

            this.positions.set(this.positionsBase);

            this.geometry.attributes.position.needsUpdate = true;
        },


        /* -------------------------------------------------
           6. DISPARITION
           ------------------------------------------------- */

        disparition: function (temps) {

            const progression = Math.min(
                temps / REGLAGES_OBJ.dureeDisparition,
                1
            );

            this.material.opacity = 0.7*(1 - progression);
        },


        /* -------------------------------------------------
           7. GLITCH
           ------------------------------------------------- */

        glitch: function (temps) {

            // Limiter les calculs pour éviter les ralentissements
            if (
                temps - this.derniereMiseAJourGlitch <
                REGLAGES_OBJ.frequenceGlitch / 1000
            ) {
                return;
            }

            this.derniereMiseAJourGlitch = temps;

            for (let i = 0; i < this.positions.length; i += 3) {

                this.positions[i] =
                    this.positionsBase[i] +
                    (Math.random() * 2 - 1) *
                    REGLAGES_OBJ.amplitudeGlitch;

                this.positions[i + 1] =
                    this.positionsBase[i + 1] +
                    (Math.random() * 2 - 1) *
                    REGLAGES_OBJ.amplitudeGlitch;

                this.positions[i + 2] =
                    this.positionsBase[i + 2] +
                    (Math.random() * 2 - 1) *
                    REGLAGES_OBJ.amplitudeGlitch;
            }

            this.geometry.attributes.position.needsUpdate = true;
        },


        reinitialiserGlitch: function () {

            this.positions.set(this.positionsBase);

            this.geometry.attributes.position.needsUpdate = true;
        },


        /* -------------------------------------------------
           8. EROSION
           ------------------------------------------------- */

        erosion: function (temps) {

            const progression = Math.min(
                temps / REGLAGES_OBJ.dureeErosion,
                1
            );

            const pointsRestants = Math.floor(
                this.nombrePoints *
                (1 - REGLAGES_OBJ.pourcentageErosion * progression)
            );

            // On réduit le nombre de points dessinés
            this.geometry.setDrawRange(0, pointsRestants);
        },


        /* -------------------------------------------------
           9. HORLOGE ET SEQUENCE
           ------------------------------------------------- */

        tick: function () {

            if (!this.pret) return;

            const horloge = window.horlogeAnimations;

            // Pause et reprise synchronisées
            if (!horloge || !horloge.active) return;

            const temps = horloge.temps - this.tempsDepart;


            // APPARITION
            if (temps >= REGLAGES_OBJ.apparition) {

                this.apparition(
                    temps - REGLAGES_OBJ.apparition
                );
            }


            // CORRUPTION
            if (temps >= REGLAGES_OBJ.corruption) {

                this.corruption();
            }


            // DISPARITION
            if (temps >= REGLAGES_OBJ.disparition) {

                this.disparition(
                    temps - REGLAGES_OBJ.disparition
                );
            }


            // GLITCH
            if (
                temps >= REGLAGES_OBJ.glitch &&
                temps < REGLAGES_OBJ.glitch + REGLAGES_OBJ.dureeGlitch
            ) {

                this.glitch(
                    temps - REGLAGES_OBJ.glitch
                );

            } else if (
                temps >= REGLAGES_OBJ.glitch + REGLAGES_OBJ.dureeGlitch
            ) {

                this.reinitialiserGlitch();
            }


            // EROSION
            if (temps >= REGLAGES_OBJ.erosion) {

                this.erosion(
                    temps - REGLAGES_OBJ.erosion
                );
            }
        },


        /* -------------------------------------------------
           10. NETTOYAGE
           ------------------------------------------------- */

        remove: function () {

            if (this.points) {
                this.el.object3D.remove(this.points);
            }

            if (this.geometry) {
                this.geometry.dispose();
            }

            if (this.material) {
                this.material.dispose();
            }

            // Réafficher le modèle original si le composant est retiré
            this.visibilitesOriginales.forEach(donnees => {
                donnees.mesh.visible = donnees.visible;
            });
        }

    });


    /* -----------------------------------------------------
       11. ATTACHER LES EFFETS À #bureau
       ----------------------------------------------------- */

    function attacherEffets() {

        const objet = document.querySelector('#bureau');

        if (!objet) {
            console.error("Impossible de trouver #bureau.");
            return;
        }

        objet.setAttribute('effets-obj-sequence', '');
    }


    if (document.readyState === 'loading') {

        document.addEventListener(
            'DOMContentLoaded',
            attacherEffets
        );

    } else {

        attacherEffets();
    }

})();
