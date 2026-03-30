/* ============================================================
   ONYX – BASE DE DONNÉES FILMS & SÉRIES
   ============================================================ */

const ONYX_DATA = {

  /* ---- FILMS ---- */
  films: [
    {
      id: 1,
      type: "film",
      titre: "Peaky Blinders : L'Immortel",
      annee: 2026,
      duree: "1h52",
      note: 7.5,
      genres: ["Crime", "Drame"],
      description: "Lorsque son fils, avec qui il est brouillé, se retrouve impliqué dans un complot nazi, Tommy Shelby, en exil, doit retourner à Birmingham pour sauver sa famille et son pays.",
      casting: ["Cillian Murphy", "Barry Keoghan", "Rebecca Ferguson", "Tom Hardy"],
      poster: "https://image.tmdb.org/t/p/w500/9GBhzXMFjgcZ3FdR9w3bqBmHcBS.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/h5ygcPzgxaaEb9cqQkEZ3pPpLBx.jpg",
      badge: "Nouveau",
      featured: true
    },
    {
      id: 2,
      type: "film",
      titre: "Send Help",
      annee: 2026,
      duree: "1h53",
      note: 7.1,
      genres: ["Horreur", "Thriller", "Comédie"],
      description: "Linda Liddle est maltraitée depuis toujours par son patron macho et sexiste. Leur relation conflictuelle atteint un nouveau degré lorsqu'ils se retrouvent coincés sur une île déserte suite à l'écrasement de leur avion privé.",
      casting: ["Aubrey Plaza", "John Cena", "Kathryn Hahn"],
      poster: "https://image.tmdb.org/t/p/w500/nTPFkLUARmo1bYHfkfdNpRKgEOs.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/3V4kLQg0kSqne7usRp2Kb3caenM.jpg",
      badge: "Nouveau",
      featured: true
    },
    {
      id: 3,
      type: "film",
      titre: "Mickey 17",
      annee: 2025,
      duree: "2h17",
      note: 7.2,
      genres: ["Science-Fiction", "Aventure"],
      description: "Mickey 17 est un employé jetable en mission d'exploration de la planète glacée Niflheim. Après avoir péri lors d'une mission, une version actualisée de son être revient à la vie.",
      casting: ["Robert Pattinson", "Naomi Ackie", "Mark Ruffalo", "Toni Collette"],
      poster: "https://image.tmdb.org/t/p/w500/4q2hz2m8hubgvijz8Ez0T2Os2Yv.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/sh7Rg8Er3tFcN9BpKIPOMvALgZd.jpg",
      featured: true
    },
    {
      id: 4,
      type: "film",
      titre: "Novocaine",
      annee: 2025,
      duree: "1h49",
      note: 6.8,
      genres: ["Action", "Thriller"],
      description: "Un homme souffrant d'une condition rare qui l'empêche de ressentir la douleur devient malgré lui un héros lors d'un hold-up violent.",
      casting: ["Jack Quaid", "Amber Midthunder", "Ray Nicholson"],
      poster: "https://image.tmdb.org/t/p/w500/sxBjgMMJKxBFqEMIMIjpKFdvvFr.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/zOpe0eHsq0A2NvNyBbtT6sj53qV.jpg",
      badge: "Nouveau"
    },
    {
      id: 5,
      type: "film",
      titre: "Companion",
      annee: 2025,
      duree: "1h38",
      note: 7.0,
      genres: ["Thriller", "Science-Fiction"],
      description: "Iris et Josh partent en week-end avec des amis dans une maison isolée en forêt. Lorsque la violence fait irruption, des secrets au cœur de leur relation émergent.",
      casting: ["Sophie Thatcher", "Jack Quaid", "Lukas Gage", "Megan Suri"],
      poster: "https://image.tmdb.org/t/p/w500/oHiHkFJfQaFyHtfHXHFAYWiRBaD.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/yYMqb0IXw8OhpqvHHWJBiAmFOBb.jpg"
    },
    {
      id: 6,
      type: "film",
      titre: "The Alto Knights",
      annee: 2025,
      duree: "2h04",
      note: 6.9,
      genres: ["Crime", "Drame", "Biopic"],
      description: "L'histoire de la rivalité explosive entre Frank Costello et Vito Genovese, deux parrains de la mafia de New York dans les années 50.",
      casting: ["Robert De Niro", "Robert De Niro", "Debra Messing"],
      poster: "https://image.tmdb.org/t/p/w500/1HAmHsDpqzAi8BkBxqZl5lhzJSj.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/5R6ZZl2nBvb1jDVAiAMl4hGIylQ.jpg"
    },
    {
      id: 7,
      type: "film",
      titre: "A Working Man",
      annee: 2025,
      duree: "1h56",
      note: 6.7,
      genres: ["Action", "Thriller"],
      description: "Levon Cade, un homme au passé mystérieux, abandonne une vie paisible pour sauver la fille de son patron kidnappée par des trafiquants.",
      casting: ["Jason Statham", "David Harbour", "Michael Peña"],
      poster: "https://image.tmdb.org/t/p/w500/6R7qVPn5DouBe2CX5neFBgO8N4K.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/eRfPCFzUWjHIbSWfKlRxQLblckW.jpg"
    },
    {
      id: 8,
      type: "film",
      titre: "Bridget Jones : Mad About the Boy",
      annee: 2025,
      duree: "2h09",
      note: 6.5,
      genres: ["Comédie", "Romance"],
      description: "Bridget Jones se retrouve à nouveau célibataire à la cinquantaine, deux enfants à élever seule. Elle tente de reconstruire sa vie amoureuse.",
      casting: ["Renée Zellweger", "Leo Woodall", "Colin Firth", "Hugh Grant"],
      poster: "https://image.tmdb.org/t/p/w500/kKgQzkGQ7RzKLFKkbFgGJKQMBlv.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/gSqxZRFqtMZXqJST9WuaIFyiNMU.jpg"
    },
    {
      id: 9,
      type: "film",
      titre: "Drop",
      annee: 2025,
      duree: "1h34",
      note: 6.8,
      genres: ["Thriller", "Action"],
      description: "Une mère célibataire se retrouve dans une situation terrifiante lors d'un premier rendez-vous dans un restaurant chic : des messages menaçants surgissent d'un inconnu.",
      casting: ["Meghann Fahy", "Brandon Sklenar", "Ed Weeks"],
      poster: "https://image.tmdb.org/t/p/w500/7aIuCMEXfpG7zVtWDwXvG5Bkpvf.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/wQqhzWjDNd4OhRd2TDpQKLXxjde.jpg"
    },
    {
      id: 10,
      type: "film",
      titre: "Captain America : Brave New World",
      annee: 2025,
      duree: "1h58",
      note: 6.1,
      genres: ["Action", "Aventure", "Super-héros"],
      description: "Sam Wilson, le nouveau Captain America, se retrouve au cœur d'un incident international et doit démêler un complot avant qu'une guerre mondiale n'éclate.",
      casting: ["Anthony Mackie", "Harrison Ford", "Danny Ramirez"],
      poster: "https://image.tmdb.org/t/p/w500/pzIddUEMWhWzfvLI3TwxUG2wGoi.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/b9B6thK1EJGm0sB7R3aLZlkPBmk.jpg",
      badge: "Top"
    },
    {
      id: 11,
      type: "film",
      titre: "Wolf Man",
      annee: 2025,
      duree: "1h43",
      note: 5.9,
      genres: ["Horreur", "Thriller"],
      description: "Blake et sa famille fuient San Francisco pour s'installer dans la ferme isolée de son père décédé. Mais une nuit, une créature mystérieuse fait irruption.",
      casting: ["Christopher Abbott", "Julia Garner", "Sam Jaeger"],
      poster: "https://image.tmdb.org/t/p/w500/AkzrnXFb3UmDEFAzlBFw66bBCz2.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/xSFDsHEDT7v3sNALBbOjGlhGLg0.jpg"
    },
    {
      id: 12,
      type: "film",
      titre: "Snow White",
      annee: 2025,
      duree: "1h49",
      note: 4.5,
      genres: ["Fantaisie", "Aventure", "Musical"],
      description: "La fille d'un roi bienveillant prend sa destinée en main lorsqu'elle doit affronter la sorcière cruelle qui a pris le contrôle de son royaume.",
      casting: ["Rachel Zegler", "Gal Gadot", "Andrew Burnap"],
      poster: "https://image.tmdb.org/t/p/w500/oIY2OxKr7NQsaIDgxbJLmGQDHfe.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/pFEJyoJjPRi5QmIbRkk0LWxfmQX.jpg"
    }
  ],

  /* ---- SÉRIES ---- */
  series: [
    {
      id: 101,
      type: "serie",
      titre: "Paradise",
      annee: 2025,
      episodes: "16 épisodes",
      note: 7.4,
      genres: ["Crime", "Drame"],
      description: "Une communauté paisible est habitée par certaines des personnalités les plus en vue de la planète. Mais leur tranquillité explose lorsqu'un meurtre choquant est commis et qu'une enquête aux enjeux considérables se met en place.",
      casting: ["Sterling K. Brown", "James Marsden", "Julianne Nicholson", "Nicole Brydon Bloom"],
      poster: "https://image.tmdb.org/t/p/w500/jdEMbqfpGHuMOHpQAVSRgx8JrPq.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/8FjILKL9nxHQEJCWLQQhM06GFxq.jpg",
      badge: "Nouveau",
      featured: true
    },
    {
      id: 102,
      type: "serie",
      titre: "The Last of Us",
      annee: 2025,
      episodes: "7 épisodes",
      note: 9.0,
      genres: ["Drame", "Action", "Post-apocalyptique"],
      description: "Joel et Ellie poursuivent leur voyage périlleux à travers une Amérique post-apocalyptique. La saison 2 adapte le jeu vidéo culte avec une intensité dramatique encore plus grande.",
      casting: ["Pedro Pascal", "Bella Ramsey", "Kaitlyn Dever", "Isabela Merced"],
      poster: "https://image.tmdb.org/t/p/w500/uKvVjHNqB5VmOrdxqAt2F7J78ED.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/5oeBVMJCYKjUnv7iDr2YiEflakZ.jpg",
      badge: "Top",
      featured: true
    },
    {
      id: 103,
      type: "serie",
      titre: "Severance",
      annee: 2025,
      episodes: "10 épisodes",
      note: 9.0,
      genres: ["Thriller", "Science-Fiction", "Drame"],
      description: "Des employés d'une mystérieuse corporation ont accepté une procédure chirurgicale qui sépare leur mémoire professionnelle de leur mémoire personnelle. La saison 2 reprend là où la première s'était arrêtée.",
      casting: ["Adam Scott", "Zach Cherry", "Britt Lower", "Patricia Arquette"],
      poster: "https://image.tmdb.org/t/p/w500/pqzjCxPRPn7GBuvDSS2w1YGWIiB.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/dNY2Rq4CmBHAO7lHlLqWmiqm3HW.jpg",
      featured: true
    },
    {
      id: 104,
      type: "serie",
      titre: "The White Lotus",
      annee: 2025,
      episodes: "8 épisodes",
      note: 8.5,
      genres: ["Drame", "Comédie noire", "Thriller"],
      description: "La troisième saison emmène les voyageurs dans un luxueux complexe hôtelier en Thaïlande, où se déroulent de sombres intrigues parmi les ultra-riches.",
      casting: ["Carrie Coon", "Walton Goggins", "Jason Isaacs", "Patrick Schwarzenegger"],
      poster: "https://image.tmdb.org/t/p/w500/asTVCmBQw9BKBZB8tQ7qj9fSRGQ.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/cEFGxozkLkTVmvFOY7iQJ9YG7Fa.jpg",
      badge: "Top"
    },
    {
      id: 105,
      type: "serie",
      titre: "Daredevil : Born Again",
      annee: 2025,
      episodes: "9 épisodes",
      note: 8.1,
      genres: ["Action", "Super-héros", "Crime"],
      description: "Matt Murdock reprend du service comme avocat, tandis que Wilson Fisk s'est imposé comme maire de New York. Les deux rivaux se retrouvent inévitablement sur une trajectoire de collision.",
      casting: ["Charlie Cox", "Vincent D'Onofrio", "Jon Bernthal", "Margarita Levieva"],
      poster: "https://image.tmdb.org/t/p/w500/tDGF2fZFZI48uYKV3rqZJVPFr1Q.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/oVmKLFdJL3yQo5wKfNNPsQVU0tB.jpg"
    },
    {
      id: 106,
      type: "serie",
      titre: "Adolescence",
      annee: 2025,
      episodes: "4 épisodes",
      note: 9.2,
      genres: ["Crime", "Drame", "Thriller"],
      description: "Un garçon de 13 ans est arrêté pour le meurtre d'une fille de son âge. La mini-série explore les conséquences dévastratices pour sa famille et les questions sur les influences numériques.",
      casting: ["Stephen Graham", "Owen Cooper", "Ashley Walters"],
      poster: "https://image.tmdb.org/t/p/w500/9VQiFBvBEW9bC5vQs2R1AeVNZpK.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/vBlFLMoEwC3fJtFBRIgmQHnkAXh.jpg",
      badge: "Nouveau"
    },
    {
      id: 107,
      type: "serie",
      titre: "Landman",
      annee: 2024,
      episodes: "10 épisodes",
      note: 7.9,
      genres: ["Drame", "Thriller"],
      description: "Dans les champs pétrolifères de l'ouest du Texas, Tommy Norris tente de maintenir en vie des forages en faillite tout en naviguant dans les eaux troubles du monde du pétrole.",
      casting: ["Billy Bob Thornton", "Demi Moore", "Jon Hamm", "Ali Larter"],
      poster: "https://image.tmdb.org/t/p/w500/3zKy9oKl4XBJ7cxAm5gfBfNaHF5.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/frOBJbmzMlkFHj3hAzg6f1HVNM5.jpg"
    },
    {
      id: 108,
      type: "serie",
      titre: "Your Friends & Neighbors",
      annee: 2025,
      episodes: "8 épisodes",
      note: 7.3,
      genres: ["Thriller", "Comédie noire"],
      description: "Un gestionnaire de hedge fund voit sa vie s'effondrer lorsqu'il perd son emploi et commence à cambrioler les maisons de ses voisins riches.",
      casting: ["Jon Hamm", "Olivia Munn", "Amanda Peet"],
      poster: "https://image.tmdb.org/t/p/w500/f77vVIkmBIqyAGdHGvhiqWEPY9e.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/zDmxSSwOmWbCIJbktkEEKJRQoHc.jpg"
    }
  ],

  /* ---- SAGAS ---- */
  sagas: [
    {
      id: 201,
      type: "saga",
      titre: "Marvel Cinematic Universe",
      nbFilms: 33,
      note: 7.8,
      genres: ["Action", "Super-héros"],
      description: "L'univers cinématographique Marvel – 33 films interconnectés dont Iron Man, Avengers, Thor, Doctor Strange et bien plus encore.",
      poster: "https://image.tmdb.org/t/p/w500/RYMX2wcKCBAr24zekOZfKNQBtm.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/kMNMWMa6fkrOtXgqkblKZRkEUHb.jpg"
    },
    {
      id: 202,
      type: "saga",
      titre: "Harry Potter",
      nbFilms: 8,
      note: 7.9,
      genres: ["Fantaisie", "Aventure"],
      description: "La saga complète d'Harry Potter : 8 films adaptant les romans de J.K. Rowling, de la Pierre Philosophale aux Reliques de la Mort.",
      poster: "https://image.tmdb.org/t/p/w500/5onwyDDs8ZEtKeV3oZazkOgTVEL.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/hziiv14OpD73u9gApdqd88G6853.jpg"
    },
    {
      id: 203,
      type: "saga",
      titre: "Fast & Furious",
      nbFilms: 11,
      note: 6.5,
      genres: ["Action", "Aventure"],
      description: "La saga complète Fast & Furious, de la famille de pilotes illégaux aux opérations d'espionnage mondiales – toujours plus rapide, toujours plus furieux.",
      poster: "https://image.tmdb.org/t/p/w500/dJsyg5AI0eNPb0K0FGk18D3TGCA.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/cErkhLzjIkwxYbPEEBTFqMJW3nv.jpg"
    },
    {
      id: 204,
      type: "saga",
      titre: "Le Seigneur des Anneaux",
      nbFilms: 6,
      note: 8.7,
      genres: ["Fantaisie", "Épopée"],
      description: "La trilogie originale et la trilogie Le Hobbit – le monde de la Terre du Milieu de J.R.R. Tolkien mis en images par Peter Jackson.",
      poster: "https://image.tmdb.org/t/p/w500/6oom5QYQ2yQTMJIbnvbkBL9cHo6.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/bpnOrgMeUbxMfHaWtOxk9mBDFqI.jpg"
    },
    {
      id: 205,
      type: "saga",
      titre: "Star Wars",
      nbFilms: 9,
      note: 7.6,
      genres: ["Science-Fiction", "Aventure"],
      description: "La saga Skywalker au complet : 9 épisodes de l'univers Star Wars créé par George Lucas, de la prélogie à la trilogie des séquelles.",
      poster: "https://image.tmdb.org/t/p/w500/r2J02Z2OpNTctfOSN1Ydgii51I3.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/xJHokMbljvjADYAtImHwYzHmC6Q.jpg"
    },
    {
      id: 206,
      type: "saga",
      titre: "Mission : Impossible",
      nbFilms: 8,
      note: 7.4,
      genres: ["Action", "Espionnage", "Thriller"],
      description: "Les 8 aventures de l'agent Ethan Hunt (Tom Cruise) aux missions impossibles, des effets spéciaux insensés et des cascades jamais vues.",
      poster: "https://image.tmdb.org/t/p/w500/NNxYkU70HPurnNCSiCjYAmacwm.jpg",
      backdrop: "https://image.tmdb.org/t/p/original/hJuDIyfncAkKADjE1VTME8HfcGz.jpg"
    }
  ],

  /* ---- GENRES ---- */
  genres: [
    { id: 1, nom: "Action", couleur: "#e74c3c", emoji: "💥" },
    { id: 2, nom: "Comédie", couleur: "#f39c12", emoji: "😂" },
    { id: 3, nom: "Drame", couleur: "#8e44ad", emoji: "🎭" },
    { id: 4, nom: "Horreur", couleur: "#2c3e50", emoji: "👻" },
    { id: 5, nom: "Science-Fiction", couleur: "#1abc9c", emoji: "🚀" },
    { id: 6, nom: "Thriller", couleur: "#e67e22", emoji: "🔪" },
    { id: 7, nom: "Romance", couleur: "#e91e63", emoji: "❤️" },
    { id: 8, nom: "Animation", couleur: "#3498db", emoji: "🎨" },
    { id: 9, nom: "Documentaire", couleur: "#27ae60", emoji: "📽️" },
    { id: 10, nom: "Fantaisie", couleur: "#9b59b6", emoji: "🧙" },
    { id: 11, nom: "Crime", couleur: "#c0392b", emoji: "🔫" },
    { id: 12, nom: "Aventure", couleur: "#16a085", emoji: "🗺️" }
  ],

  /* ---- CONTINUER À REGARDER (simulé) ---- */
  enCours: [
    { id: 101, progress: 65 },
    { id: 3, progress: 30 },
    { id: 104, progress: 80 },
    { id: 7, progress: 45 }
  ]
};

/* ---- Helpers ---- */
function getAllContent() {
  return [...ONYX_DATA.films, ...ONYX_DATA.series];
}

function getById(id) {
  return getAllContent().find(item => item.id === id) ||
         ONYX_DATA.sagas.find(item => item.id === id);
}

function getFeatured() {
  return getAllContent().filter(item => item.featured);
}

function searchContent(query) {
  const q = query.toLowerCase().trim();
  if (!q) return [];
  return getAllContent().filter(item =>
    item.titre.toLowerCase().includes(q) ||
    item.genres.some(g => g.toLowerCase().includes(q)) ||
    (item.casting && item.casting.some(c => c.toLowerCase().includes(q)))
  ).slice(0, 8);
}
