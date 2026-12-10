// =====================================================================
//  LOGIQUE DU JEU « Défi de la classe »
//  (Les questions sont dans questions.js — pas besoin de toucher ce fichier.)
// =====================================================================

// ---------- Réglages du jeu ----------
const NOMBRE_DE_QUESTIONS = 10;   // nombre de questions par partie
const DUREE_QUESTION = 15;        // secondes par question
const POINTS_BONNE_REPONSE = 50;  // points gagnés pour une bonne réponse
const BONUS_RAPIDITE_MAX = 50;    // bonus max si on répond tout de suite
const COMBO_MINIMUM = 3;          // nombre de bonnes réponses d'affilée pour avoir x2
const SECONDES_JOKER = 10;        // secondes ajoutées par le joker « +10 s »
const SEUIL_CONFETTIS = 0.7;      // confettis si au moins 70 % de bonnes réponses

// Les avatars proposés (tu peux en ajouter ou en enlever)
const AVATARS = ["🦊", "🐼", "🐯", "🦄", "🐸", "🐙", "🦖", "🐧", "🚀", "⚽", "🎸", "🌈"];

// ---------- Variables qui changent pendant la partie ----------
let prenom = "";
let avatar = AVATARS[0];
let questionsDeLaPartie = [];
let numeroQuestion = 0;     // 0 = première question
let score = 0;
let nbBonnesReponses = 0;
let serie = 0;              // bonnes réponses d'affilée en ce moment
let meilleurCombo = 0;      // plus longue série de la partie
let joker5050Utilise = false;
let jokerTempsUtilise = false;
let dureeActuelle = DUREE_QUESTION; // peut augmenter avec le joker +10 s
let tempsRestant = 0;
let minuteur = null;        // pour pouvoir arrêter le chrono
let debutQuestion = 0;      // moment où la question s'est affichée
let questionTerminee = false; // évite de répondre deux fois à la même question
let sonActive = true;

// ---------- Raccourcis vers les éléments de la page ----------
const ecranAccueil = document.getElementById("ecran-accueil");
const ecranJeu = document.getElementById("ecran-jeu");
const ecranFin = document.getElementById("ecran-fin");
const champPrenom = document.getElementById("prenom");
const carte = document.querySelector(".carte");
const boutonJoker5050 = document.getElementById("joker-5050");
const boutonJokerTemps = document.getElementById("joker-temps");
const boutonSon = document.getElementById("bouton-son");

// ---------- Boutons ----------
document.getElementById("bouton-commencer").addEventListener("click", commencer);
document.getElementById("bouton-copier").addEventListener("click", copierScore);
document.getElementById("bouton-rejouer").addEventListener("click", rejouer);
boutonJoker5050.addEventListener("click", utiliserJoker5050);
boutonJokerTemps.addEventListener("click", utiliserJokerTemps);
boutonSon.addEventListener("click", basculerSon);

// Appuyer sur « Entrée » dans le champ prénom = cliquer sur Commencer
champPrenom.addEventListener("keydown", function (evenement) {
  if (evenement.key === "Enter") commencer();
});

creerChoixAvatar();


// Affiche un écran et cache les autres
function afficherEcran(ecran) {
  ecranAccueil.classList.remove("actif");
  ecranJeu.classList.remove("actif");
  ecranFin.classList.remove("actif");
  ecran.classList.add("actif");
}


// ---------- 0. Choix de l'avatar ----------
function creerChoixAvatar() {
  const zone = document.getElementById("choix-avatar");
  AVATARS.forEach(function (emoji) {
    const bouton = document.createElement("button");
    bouton.className = "avatar";
    bouton.textContent = emoji;
    if (emoji === avatar) bouton.classList.add("choisi");
    bouton.addEventListener("click", function () {
      avatar = emoji;
      // On retire la sélection des autres et on l'ajoute sur celui-ci
      document.querySelectorAll(".avatar").forEach(function (b) {
        b.classList.remove("choisi");
      });
      bouton.classList.add("choisi");
    });
    zone.appendChild(bouton);
  });
}


// ---------- 1. Début de la partie ----------
function commencer() {
  prenom = champPrenom.value.trim();

  if (prenom === "") {
    document.getElementById("erreur-prenom").textContent = "✏️ Écris ton prénom pour jouer !";
    champPrenom.focus();
    return;
  }
  document.getElementById("erreur-prenom").textContent = "";

  // On remet tout à zéro
  score = 0;
  nbBonnesReponses = 0;
  numeroQuestion = 0;
  serie = 0;
  meilleurCombo = 0;
  joker5050Utilise = false;
  jokerTempsUtilise = false;

  // Toujours les mêmes questions, dans le même ordre : c'est juste pour tout le monde
  questionsDeLaPartie = QUESTIONS.slice(0, NOMBRE_DE_QUESTIONS);

  document.getElementById("joueur").textContent = avatar + " " + prenom;
  afficherCombo();
  preparerSon(); // le navigateur n'autorise le son qu'après un clic
  afficherEcran(ecranJeu);
  afficherQuestion();
}


// ---------- 2. Afficher une question ----------
function afficherQuestion() {
  const q = questionsDeLaPartie[numeroQuestion];
  questionTerminee = false;

  document.getElementById("compteur").textContent =
    "Question " + (numeroQuestion + 1) + " / " + questionsDeLaPartie.length;
  document.getElementById("score-actuel").textContent = score + " pts";
  document.getElementById("texte-question").textContent = q.question;
  document.getElementById("message-reponse").textContent = "";

  // On crée les 4 boutons de réponse (toujours dans l'ordre de questions.js)
  const zone = document.getElementById("zone-reponses");
  zone.innerHTML = "";
  q.reponses.forEach(function (texte) {
    const bouton = document.createElement("button");
    bouton.className = "reponse";
    bouton.textContent = texte;
    bouton.addEventListener("click", function () {
      verifierReponse(bouton);
    });
    zone.appendChild(bouton);
  });

  // Les jokers sont cliquables seulement s'ils n'ont pas encore servi
  boutonJoker5050.disabled = joker5050Utilise;
  boutonJokerTemps.disabled = jokerTempsUtilise;

  lancerChrono();
}


// ---------- 3. Le chronomètre et la barre de temps ----------
function lancerChrono() {
  debutQuestion = Date.now();
  dureeActuelle = DUREE_QUESTION;
  tempsRestant = DUREE_QUESTION;

  clearInterval(minuteur);
  minuteur = setInterval(majChrono, 50); // mise à jour toutes les 50 millisecondes
}

function majChrono() {
  const barre = document.getElementById("barre-temps");

  // Temps écoulé en secondes (avec décimales, pour une barre fluide)
  const ecoule = (Date.now() - debutQuestion) / 1000;
  tempsRestant = Math.max(0, dureeActuelle - ecoule);

  // Largeur de la barre en pourcentage (plafonnée à 100 %)
  const pourcentage = Math.min(100, (tempsRestant / DUREE_QUESTION) * 100);
  barre.style.width = pourcentage + "%";

  // La barre change de couleur quand le temps presse
  if (pourcentage > 50) barre.style.background = "#22c55e";      // vert
  else if (pourcentage > 25) barre.style.background = "#f59e0b"; // orange
  else barre.style.background = "#ef4444";                       // rouge

  document.getElementById("secondes").textContent = Math.ceil(tempsRestant) + " s";

  if (tempsRestant <= 0) {
    tempsEcoule();
  }
}


// ---------- 4. Les jokers ----------
// 50/50 : on cache 2 mauvaises réponses
function utiliserJoker5050() {
  if (joker5050Utilise || questionTerminee) return;
  joker5050Utilise = true;
  boutonJoker5050.disabled = true;

  const q = questionsDeLaPartie[numeroQuestion];
  const mauvaises = Array.from(document.querySelectorAll(".reponse")).filter(function (b) {
    return b.textContent !== q.bonneReponse;
  });

  // On en garde une au hasard et on cache les 2 autres
  const gardee = Math.floor(Math.random() * mauvaises.length);
  mauvaises.forEach(function (bouton, i) {
    if (i !== gardee) {
      bouton.classList.add("cachee");
      bouton.disabled = true;
    }
  });
  jouerSon("joker");
}

// +10 secondes : on allonge le temps de la question en cours
function utiliserJokerTemps() {
  if (jokerTempsUtilise || questionTerminee) return;
  jokerTempsUtilise = true;
  boutonJokerTemps.disabled = true;
  dureeActuelle += SECONDES_JOKER;
  jouerSon("joker");
}


// ---------- 5. Le joueur a cliqué sur une réponse ----------
function verifierReponse(boutonClique) {
  if (questionTerminee) return;
  questionTerminee = true;
  clearInterval(minuteur);

  const q = questionsDeLaPartie[numeroQuestion];
  const estJuste = boutonClique.textContent === q.bonneReponse;
  const message = document.getElementById("message-reponse");

  montrerCorrection(boutonClique);

  if (estJuste) {
    serie++;
    meilleurCombo = Math.max(meilleurCombo, serie);

    // Plus il reste de temps, plus le bonus est grand (plafonné, même avec le joker +10 s)
    const rapidite = Math.min(1, tempsRestant / DUREE_QUESTION);
    let gagnes = POINTS_BONNE_REPONSE + Math.round(BONUS_RAPIDITE_MAX * rapidite);

    // Combo : à partir de 3 bonnes réponses d'affilée, les points sont doublés
    const comboActif = serie >= COMBO_MINIMUM;
    if (comboActif) gagnes = gagnes * 2;

    score += gagnes;
    nbBonnesReponses++;
    message.textContent = "✅ Bravo ! +" + gagnes + " points" + (comboActif ? " (x2 🔥)" : "");
    message.style.color = "#16a34a";
    flash("flash-vert");
    jouerSon(comboActif ? "combo" : "bonne");
  } else {
    serie = 0;
    message.textContent = "❌ Raté ! La bonne réponse était : " + q.bonneReponse;
    message.style.color = "#dc2626";
    flash("flash-rouge");
    jouerSon("mauvaise");
  }

  afficherCombo();
  document.getElementById("score-actuel").textContent = score + " pts";
  setTimeout(questionSuivante, 1800); // petite pause pour voir la correction
}


// ---------- 6. Le temps est écoulé ----------
function tempsEcoule() {
  if (questionTerminee) return;
  questionTerminee = true;
  clearInterval(minuteur);

  const q = questionsDeLaPartie[numeroQuestion];
  montrerCorrection(null);
  serie = 0;
  afficherCombo();

  const message = document.getElementById("message-reponse");
  message.textContent = "⏰ Temps écoulé ! C'était : " + q.bonneReponse;
  message.style.color = "#dc2626";
  flash("flash-rouge");
  jouerSon("mauvaise");

  setTimeout(questionSuivante, 1800);
}


// Colore les boutons : vert pour la bonne réponse, rouge si le joueur s'est trompé
function montrerCorrection(boutonClique) {
  const q = questionsDeLaPartie[numeroQuestion];
  const boutons = document.querySelectorAll(".reponse");

  boutons.forEach(function (bouton) {
    bouton.disabled = true; // on ne peut plus cliquer
    if (bouton.textContent === q.bonneReponse) {
      bouton.classList.add("correcte");
    } else if (bouton === boutonClique) {
      bouton.classList.add("fausse");
    } else {
      bouton.classList.add("estompee");
    }
  });

  // Plus de joker pendant la correction
  boutonJoker5050.disabled = true;
  boutonJokerTemps.disabled = true;
}

// Affiche la série en cours, avec la flamme quand le combo x2 est actif
function afficherCombo() {
  const zone = document.getElementById("combo");
  if (serie >= COMBO_MINIMUM) {
    zone.textContent = "🔥 COMBO x2 ! (" + serie + " d'affilée) 🔥";
    zone.classList.add("en-feu");
  } else if (serie > 0) {
    zone.textContent = "Série : " + serie + " / " + COMBO_MINIMUM + " pour le combo";
    zone.classList.remove("en-feu");
  } else {
    zone.textContent = "";
    zone.classList.remove("en-feu");
  }
}

// Fait clignoter le fond de la carte (vert ou rouge)
function flash(nomEffet) {
  carte.classList.remove("flash-vert", "flash-rouge");
  void carte.offsetWidth; // astuce pour relancer l'animation
  carte.classList.add(nomEffet);
}


// ---------- 7. Passer à la question suivante (ou finir) ----------
function questionSuivante() {
  numeroQuestion++;
  if (numeroQuestion < questionsDeLaPartie.length) {
    afficherQuestion();
  } else {
    afficherFin();
  }
}


// ---------- 8. Écran de fin ----------
function afficherFin() {
  afficherEcran(ecranFin);

  const total = questionsDeLaPartie.length;
  document.getElementById("avatar-fin").textContent = avatar;
  document.getElementById("prenom-fin").textContent = prenom;
  document.getElementById("score-final").textContent = score;
  document.getElementById("bonnes-reponses").textContent =
    nbBonnesReponses + " bonne(s) réponse(s) sur " + total;
  document.getElementById("meilleur-combo").textContent =
    "Meilleur combo : " + meilleurCombo + " bonne(s) réponse(s) d'affilée" +
    (meilleurCombo >= COMBO_MINIMUM ? " 🔥" : "");
  document.getElementById("confirmation-copie").textContent = "";

  // Message selon le résultat (en pourcentage de bonnes réponses)
  const reussite = nbBonnesReponses / total;
  let message;
  if (reussite === 1) message = "🌟 Parfait ! Tu es un champion ou une championne !";
  else if (reussite >= 0.7) message = "🎉 Excellent travail, tu connais beaucoup de choses !";
  else if (reussite >= 0.4) message = "👍 Pas mal du tout ! Encore un petit effort.";
  else message = "💪 Ne lâche rien, rejoue pour t'améliorer !";
  document.getElementById("message-fin").textContent = message;

  jouerSon("fin");
  if (reussite >= SEUIL_CONFETTIS) lancerConfettis();
}


// ---------- 9. Copier le score (pour le coller dans Teams) ----------
function copierScore() {
  const texte = "🏆 " + avatar + " " + prenom + " – " + score + " points – " +
    "meilleur combo : " + meilleurCombo + " 🔥 – Défi de la classe";
  const confirmation = document.getElementById("confirmation-copie");

  // Méthode moderne
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(texte)
      .then(function () {
        confirmation.textContent = "✅ Copié ! Colle-le dans Teams avec Ctrl + V";
      })
      .catch(function () {
        copierAncienneMethode(texte, confirmation);
      });
  } else {
    copierAncienneMethode(texte, confirmation);
  }
}

// Méthode de secours pour les navigateurs plus anciens
function copierAncienneMethode(texte, confirmation) {
  const zone = document.createElement("textarea");
  zone.value = texte;
  document.body.appendChild(zone);
  zone.select();
  try {
    document.execCommand("copy");
    confirmation.textContent = "✅ Copié ! Colle-le dans Teams avec Ctrl + V";
  } catch (e) {
    confirmation.textContent = "Copie impossible, recopie ce texte : " + texte;
  }
  document.body.removeChild(zone);
}


// ---------- 10. Rejouer ----------
function rejouer() {
  document.querySelectorAll(".confetti").forEach(function (c) { c.remove(); });
  afficherEcran(ecranAccueil);
  champPrenom.focus();
}


// =====================================================================
//  SONS (fabriqués en JavaScript, aucun fichier audio nécessaire)
// =====================================================================
let audio = null;

// Crée le « générateur de sons » (à faire après un clic, sinon le navigateur bloque)
function preparerSon() {
  if (!audio && (window.AudioContext || window.webkitAudioContext)) {
    audio = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audio && audio.state === "suspended") audio.resume();
}

// Joue une note : fréquence (aiguë = grand nombre), début (s), durée (s), type d'onde
function jouerNote(frequence, debut, duree, type) {
  const oscillateur = audio.createOscillator();
  const volume = audio.createGain();
  const t = audio.currentTime + debut;

  oscillateur.type = type || "sine";
  oscillateur.frequency.value = frequence;
  volume.gain.setValueAtTime(0.2, t);
  volume.gain.exponentialRampToValueAtTime(0.001, t + duree); // le son s'éteint doucement

  oscillateur.connect(volume);
  volume.connect(audio.destination);
  oscillateur.start(t);
  oscillateur.stop(t + duree);
}

// Les différents sons du jeu
function jouerSon(nom) {
  if (!sonActive || !audio) return;

  if (nom === "bonne") {          // deux notes qui montent
    jouerNote(660, 0, 0.15);
    jouerNote(880, 0.12, 0.25);
  } else if (nom === "combo") {   // trois notes qui montent, plus brillantes
    jouerNote(660, 0, 0.12, "triangle");
    jouerNote(880, 0.1, 0.12, "triangle");
    jouerNote(1320, 0.2, 0.3, "triangle");
  } else if (nom === "mauvaise") { // deux notes graves qui descendent
    jouerNote(300, 0, 0.2, "square");
    jouerNote(200, 0.18, 0.35, "square");
  } else if (nom === "joker") {   // petit « bling »
    jouerNote(1200, 0, 0.15, "triangle");
  } else if (nom === "fin") {     // petite fanfare do-mi-sol-do
    jouerNote(523, 0, 0.2, "triangle");
    jouerNote(659, 0.18, 0.2, "triangle");
    jouerNote(784, 0.36, 0.2, "triangle");
    jouerNote(1047, 0.54, 0.5, "triangle");
  }
}

// Bouton 🔊 / 🔇
function basculerSon() {
  sonActive = !sonActive;
  boutonSon.textContent = sonActive ? "🔊" : "🔇";
  if (sonActive) preparerSon();
}


// =====================================================================
//  CONFETTIS (de petits rectangles colorés qui tombent)
// =====================================================================
function lancerConfettis() {
  const couleurs = ["#6c3ce1", "#ff5fa2", "#ffd23f", "#3ec5ff", "#22c55e", "#f97316"];

  for (let i = 0; i < 150; i++) {
    const confetti = document.createElement("div");
    confetti.className = "confetti";
    confetti.style.left = Math.random() * 100 + "vw";
    confetti.style.background = couleurs[i % couleurs.length];
    confetti.style.animationDuration = 2 + Math.random() * 3 + "s"; // entre 2 et 5 s
    confetti.style.animationDelay = Math.random() * 1.5 + "s";
    document.body.appendChild(confetti);

    // On supprime le confetti une fois tombé
    setTimeout(function () { confetti.remove(); }, 7000);
  }
}
