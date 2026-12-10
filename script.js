// =====================================================================
//  LOGIQUE DU JEU « Défi de la classe »
//  (Les questions sont dans questions.js — pas besoin de toucher ce fichier.)
// =====================================================================

// ---------- Réglages du jeu ----------
const NOMBRE_DE_QUESTIONS = 10;   // nombre de questions par partie
const DUREE_QUESTION = 15;        // secondes par question
const POINTS_BONNE_REPONSE = 50;  // points gagnés pour une bonne réponse
const BONUS_RAPIDITE_MAX = 50;    // bonus max si on répond tout de suite
// => au maximum 100 points par question, donc 1000 points pour 10 questions.

// ---------- Variables qui changent pendant la partie ----------
let prenom = "";
let questionsDeLaPartie = [];
let numeroQuestion = 0;     // 0 = première question
let score = 0;
let nbBonnesReponses = 0;
let tempsRestant = 0;
let minuteur = null;        // pour pouvoir arrêter le chrono
let debutQuestion = 0;      // moment où la question s'est affichée

// ---------- Raccourcis vers les éléments de la page ----------
const ecranAccueil = document.getElementById("ecran-accueil");
const ecranJeu = document.getElementById("ecran-jeu");
const ecranFin = document.getElementById("ecran-fin");
const champPrenom = document.getElementById("prenom");
const carte = document.querySelector(".carte");

// ---------- Boutons ----------
document.getElementById("bouton-commencer").addEventListener("click", commencer);
document.getElementById("bouton-copier").addEventListener("click", copierScore);
document.getElementById("bouton-rejouer").addEventListener("click", rejouer);

// Appuyer sur « Entrée » dans le champ prénom = cliquer sur Commencer
champPrenom.addEventListener("keydown", function (evenement) {
  if (evenement.key === "Enter") commencer();
});


// Affiche un écran et cache les autres
function afficherEcran(ecran) {
  ecranAccueil.classList.remove("actif");
  ecranJeu.classList.remove("actif");
  ecranFin.classList.remove("actif");
  ecran.classList.add("actif");
}

// Mélange une liste au hasard (pour varier l'ordre des questions)
function melanger(liste) {
  const copie = liste.slice();
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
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
  questionsDeLaPartie = melanger(QUESTIONS).slice(0, NOMBRE_DE_QUESTIONS);

  afficherEcran(ecranJeu);
  afficherQuestion();
}


// ---------- 2. Afficher une question ----------
function afficherQuestion() {
  const q = questionsDeLaPartie[numeroQuestion];

  document.getElementById("compteur").textContent =
    "Question " + (numeroQuestion + 1) + " / " + questionsDeLaPartie.length;
  document.getElementById("score-actuel").textContent = score + " pts";
  document.getElementById("texte-question").textContent = q.question;
  document.getElementById("message-reponse").textContent = "";

  // On crée les 4 boutons de réponse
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

  lancerChrono();
}


// ---------- 3. Le chronomètre et la barre de temps ----------
function lancerChrono() {
  const barre = document.getElementById("barre-temps");
  debutQuestion = Date.now();
  tempsRestant = DUREE_QUESTION;

  clearInterval(minuteur);
  minuteur = setInterval(function () {
    // Temps écoulé en secondes (avec décimales, pour une barre fluide)
    const ecoule = (Date.now() - debutQuestion) / 1000;
    tempsRestant = Math.max(0, DUREE_QUESTION - ecoule);

    // Largeur de la barre en pourcentage
    const pourcentage = (tempsRestant / DUREE_QUESTION) * 100;
    barre.style.width = pourcentage + "%";

    // La barre change de couleur quand le temps presse
    if (pourcentage > 50) barre.style.background = "#22c55e";      // vert
    else if (pourcentage > 25) barre.style.background = "#f59e0b"; // orange
    else barre.style.background = "#ef4444";                       // rouge

    document.getElementById("secondes").textContent = Math.ceil(tempsRestant) + " s";

    if (tempsRestant <= 0) {
      tempsEcoule();
    }
  }, 50); // mise à jour toutes les 50 millisecondes
}


// ---------- 4. Le joueur a cliqué sur une réponse ----------
function verifierReponse(boutonClique) {
  clearInterval(minuteur);
  const q = questionsDeLaPartie[numeroQuestion];
  const estJuste = boutonClique.textContent === q.bonneReponse;
  const message = document.getElementById("message-reponse");

  montrerCorrection(boutonClique);

  if (estJuste) {
    // Plus il reste de temps, plus le bonus est grand
    const bonus = Math.round(BONUS_RAPIDITE_MAX * (tempsRestant / DUREE_QUESTION));
    const gagnes = POINTS_BONNE_REPONSE + bonus;
    score += gagnes;
    nbBonnesReponses++;
    message.textContent = "✅ Bravo ! +" + gagnes + " points";
    message.style.color = "#16a34a";
    flash("flash-vert");
  } else {
    message.textContent = "❌ Raté ! La bonne réponse était : " + q.bonneReponse;
    message.style.color = "#dc2626";
    flash("flash-rouge");
  }

  document.getElementById("score-actuel").textContent = score + " pts";
  setTimeout(questionSuivante, 1800); // petite pause pour voir la correction
}


// ---------- 5. Le temps est écoulé ----------
function tempsEcoule() {
  clearInterval(minuteur);
  const q = questionsDeLaPartie[numeroQuestion];
  montrerCorrection(null);

  const message = document.getElementById("message-reponse");
  message.textContent = "⏰ Temps écoulé ! C'était : " + q.bonneReponse;
  message.style.color = "#dc2626";
  flash("flash-rouge");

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
}

// Fait clignoter le fond de la carte (vert ou rouge)
function flash(nomEffet) {
  carte.classList.remove("flash-vert", "flash-rouge");
  void carte.offsetWidth; // astuce pour relancer l'animation
  carte.classList.add(nomEffet);
}


// ---------- 6. Passer à la question suivante (ou finir) ----------
function questionSuivante() {
  numeroQuestion++;
  if (numeroQuestion < questionsDeLaPartie.length) {
    afficherQuestion();
  } else {
    afficherFin();
  }
}


// ---------- 7. Écran de fin ----------
function afficherFin() {
  afficherEcran(ecranFin);

  const total = questionsDeLaPartie.length;
  document.getElementById("prenom-fin").textContent = prenom;
  document.getElementById("score-final").textContent = score;
  document.getElementById("bonnes-reponses").textContent =
    nbBonnesReponses + " bonne(s) réponse(s) sur " + total;
  document.getElementById("confirmation-copie").textContent = "";

  // Message selon le résultat (en pourcentage de bonnes réponses)
  const reussite = nbBonnesReponses / total;
  let message;
  if (reussite === 1) message = "🌟 Parfait ! Tu es un champion ou une championne !";
  else if (reussite >= 0.7) message = "🎉 Excellent travail, tu connais beaucoup de choses !";
  else if (reussite >= 0.4) message = "👍 Pas mal du tout ! Encore un petit effort.";
  else message = "💪 Ne lâche rien, rejoue pour t'améliorer !";
  document.getElementById("message-fin").textContent = message;
}


// ---------- 8. Copier le score (pour le coller dans Teams) ----------
function copierScore() {
  const texte = "🏆 " + prenom + " – " + score + " points – Défi de la classe";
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


// ---------- 9. Rejouer ----------
function rejouer() {
  afficherEcran(ecranAccueil);
  champPrenom.focus();
}
