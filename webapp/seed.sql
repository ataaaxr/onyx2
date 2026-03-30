-- Onyx – Seed data de test
-- Compte admin par défaut (mot de passe à changer plus tard)

-- Insérer un film de test (Mickey 17)
INSERT OR IGNORE INTO films (
  slug, titre, titre_original, annee, duree, note,
  genres, description, casting,
  poster, backdrop, badge, featured,
  byse_embed, byse_url
) VALUES (
  'mickey-17',
  'Mickey 17',
  'Mickey 17',
  2025,
  '2h17',
  7.2,
  '["Science-Fiction","Aventure"]',
  'Mickey 17 est un employé jetable en mission d''exploration de la planète glacée Niflheim. Après avoir péri lors d''une mission, une version actualisée de son être revient à la vie.',
  '["Robert Pattinson","Naomi Ackie","Mark Ruffalo","Toni Collette"]',
  'https://image.tmdb.org/t/p/w500/4q2hz2m8hubgvijz8Ez0T2Os2Yv.jpg',
  'https://image.tmdb.org/t/p/original/sh7Rg8Er3tFcN9BpKIPOMvALgZd.jpg',
  '',
  1,
  NULL,
  NULL
);

INSERT OR IGNORE INTO films (
  slug, titre, titre_original, annee, duree, note,
  genres, description, casting,
  poster, backdrop, badge, featured
) VALUES (
  'novocaine',
  'Novocaine',
  'Novocaine',
  2025,
  '1h49',
  6.8,
  '["Action","Thriller"]',
  'Un homme souffrant d''une condition rare qui l''empêche de ressentir la douleur devient malgré lui un héros lors d''un hold-up violent.',
  '["Jack Quaid","Amber Midthunder","Ray Nicholson"]',
  'https://image.tmdb.org/t/p/w500/sxBjgMMJKxBFqEMIMIjpKFdvvFr.jpg',
  'https://image.tmdb.org/t/p/original/zOpe0eHsq0A2NvNyBbtT6sj53qV.jpg',
  'Nouveau',
  0
);
