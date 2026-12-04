// Guided tours and the temporary exhibition: only ids of existing inventions + a short line each.
export const TOURS = [
  {
    id: "express",
    title: "Visite express (10 min)",
    intro: "Six inventions, une par salle, pour faire le tour du musée en dix minutes.",
    steps: [
      { id: "crispr", line: "On découpe l'ADN avec précision : la médecine change d'échelle." },
      { id: "fusee-reutilisable", line: "Une fusée qui revient se poser : l'espace devient réutilisable." },
      { id: "accord-paris", line: "Presque tous les pays s'engagent ensemble pour le climat." },
      { id: "ia-conversationnelle", line: "Dialoguer avec une machine devient un geste courant." },
      { id: "fusion-gain", line: "Une expérience de fusion libère plus d'énergie qu'elle n'en consomme." },
      { id: "iphone", line: "Un écran tactile et Internet dans la poche : le quotidien bascule." },
    ],
  },
  {
    id: "hasards",
    title: "Les hasards heureux",
    intro: "Des découvertes qui doivent beaucoup aux détours, aux surprises et aux usages inattendus.",
    steps: [
      { id: "crispr", line: "Un mécanisme de défense des bactéries, détourné en outil d'édition du génome." },
      { id: "vaccin-arnm", line: "Une technologie longtemps de niche devient vaccin en moins d'un an." },
      { id: "ia-conversationnelle", line: "Un outil de laboratoire devient l'assistant de millions de personnes." },
      { id: "fusion-gain", line: "Après des décennies d'essais, un tir dépasse enfin l'énergie investie." },
    ],
  },
];

export const EXHIBITION = {
  title: "Exposition temporaire : Les inventions qui ont changé 2046",
  until: "Jusqu'au 31/12/2046",
  curator:
    "Texte du commissaire : en 2046, ces six souvenirs du futur ne sont plus des promesses. Ils ont quitté les laboratoires pour entrer dans les villes, les maisons et les conversations. Cette exposition les rassemble le temps d'une année.",
  items: ["robots-intelligents", "informatique-quantique", "villes-intelligentes", "jardin-hydroponique", "realite-augmentee", "interface-cerveau"],
};
