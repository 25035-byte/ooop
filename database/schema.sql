-- Tables MySQL d'OptiPlan (généré par « npm run db:schema »).
-- L'application les crée elle-même au premier accès.

CREATE TABLE IF NOT EXISTS specialites (
  code VARCHAR(12) NOT NULL PRIMARY KEY,
  nom VARCHAR(150) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS enseignants (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  nom VARCHAR(150) NOT NULL,
  grade VARCHAR(80) NOT NULL DEFAULT '',
  departement VARCHAR(120) NOT NULL DEFAULT '',
  heures_max DECIMAL(5,2) NULL,
  indisponibilites JSON NULL,
  email VARCHAR(190) NOT NULL DEFAULT '',
  telephone VARCHAR(40) NOT NULL DEFAULT ''
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS salles (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  nom VARCHAR(100) NOT NULL,
  type VARCHAR(60) NOT NULL DEFAULT '',
  capacite INT NULL,
  batiment VARCHAR(100) NOT NULL DEFAULT '',
  equipements JSON NULL,
  statut VARCHAR(40) NOT NULL DEFAULT 'Disponible',
  indisponibilites JSON NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS groupes (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  nom VARCHAR(60) NOT NULL,
  niveau VARCHAR(6) NOT NULL,
  effectif INT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS plages (
  id VARCHAR(12) NOT NULL PRIMARY KEY,
  code VARCHAR(12) NOT NULL,
  debut CHAR(5) NOT NULL,
  fin CHAR(5) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS etudiants (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  matricule VARCHAR(40) NOT NULL,
  nom VARCHAR(150) NOT NULL,
  email VARCHAR(190) NOT NULL DEFAULT '',
  groupe_id VARCHAR(64) NULL,
  FOREIGN KEY (groupe_id) REFERENCES groupes(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS matieres (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  intitule VARCHAR(190) NOT NULL,
  niveau VARCHAR(6) NOT NULL DEFAULT '',
  enseignant_id VARCHAR(64) NULL,
  heures_semaine DECIMAL(5,2) NULL,
  FOREIGN KEY (enseignant_id) REFERENCES enseignants(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS matiere_specialites (
  matiere_id VARCHAR(64) NOT NULL,
  specialite VARCHAR(12) NOT NULL,
  PRIMARY KEY (matiere_id, specialite),
  FOREIGN KEY (matiere_id) REFERENCES matieres(id) ON DELETE CASCADE,
  FOREIGN KEY (specialite) REFERENCES specialites(code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS matiere_groupes (
  matiere_id VARCHAR(64) NOT NULL,
  groupe_id VARCHAR(64) NOT NULL,
  PRIMARY KEY (matiere_id, groupe_id),
  FOREIGN KEY (matiere_id) REFERENCES matieres(id) ON DELETE CASCADE,
  FOREIGN KEY (groupe_id) REFERENCES groupes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS seances (
  id VARCHAR(80) NOT NULL PRIMARY KEY,
  annee CHAR(9) NOT NULL,
  semaine DATE NULL COMMENT 'lundi de la semaine ; NULL = toutes les semaines',
  semaines_exclues JSON NULL,
  origine VARCHAR(80) NOT NULL DEFAULT '',
  jour TINYINT NOT NULL COMMENT '0 = lundi',
  plage_id VARCHAR(12) NOT NULL,
  type VARCHAR(10) NOT NULL,
  note TEXT NULL,
  matiere_id VARCHAR(64) NOT NULL,
  enseignant_id VARCHAR(64) NULL,
  salle_id VARCHAR(64) NULL,
  INDEX (annee, semaine),
  FOREIGN KEY (plage_id) REFERENCES plages(id),
  FOREIGN KEY (matiere_id) REFERENCES matieres(id) ON DELETE CASCADE,
  FOREIGN KEY (enseignant_id) REFERENCES enseignants(id) ON DELETE SET NULL,
  FOREIGN KEY (salle_id) REFERENCES salles(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS seance_groupes (
  seance_id VARCHAR(80) NOT NULL,
  groupe_id VARCHAR(64) NOT NULL,
  PRIMARY KEY (seance_id, groupe_id),
  FOREIGN KEY (seance_id) REFERENCES seances(id) ON DELETE CASCADE,
  FOREIGN KEY (groupe_id) REFERENCES groupes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS realisations (
  seance_id VARCHAR(80) NOT NULL,
  semaine DATE NOT NULL,
  PRIMARY KEY (seance_id, semaine),
  FOREIGN KEY (seance_id) REFERENCES seances(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS utilisateurs (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  nom VARCHAR(150) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  role ENUM('admin','scolarite','enseignant','etudiant') NOT NULL,
  enseignant_id VARCHAR(64) NULL,
  niveau VARCHAR(6) NOT NULL DEFAULT '',
  specialite VARCHAR(12) NOT NULL DEFAULT '',
  actif BOOLEAN NOT NULL DEFAULT TRUE,
  provisoire BOOLEAN NOT NULL DEFAULT FALSE,
  en_attente BOOLEAN NOT NULL DEFAULT FALSE COMMENT 'inscription à valider par un administrateur',
  sel CHAR(32) NOT NULL,
  empreinte CHAR(128) NOT NULL,
  echecs INT NOT NULL DEFAULT 0,
  bloque_jusqua BIGINT NOT NULL DEFAULT 0,
  FOREIGN KEY (enseignant_id) REFERENCES enseignants(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS utilisateur_groupes (
  utilisateur_id VARCHAR(64) NOT NULL,
  groupe_id VARCHAR(64) NOT NULL,
  PRIMARY KEY (utilisateur_id, groupe_id),
  FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id) ON DELETE CASCADE,
  FOREIGN KEY (groupe_id) REFERENCES groupes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS connexions (
  jeton CHAR(64) NOT NULL PRIMARY KEY COMMENT 'empreinte SHA-256 du cookie',
  utilisateur_id VARCHAR(64) NOT NULL,
  expire BIGINT NOT NULL,
  FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS devoirs (
  id VARCHAR(80) NOT NULL PRIMARY KEY,
  matiere_id VARCHAR(64) NOT NULL,
  titre VARCHAR(190) NOT NULL,
  description TEXT NULL,
  niveau VARCHAR(6) NOT NULL DEFAULT '',
  type VARCHAR(20) NOT NULL DEFAULT '',
  date_publication DATE NULL,
  date_limite DATE NOT NULL,
  heure_debut CHAR(5) NOT NULL DEFAULT '',
  heure_fin CHAR(5) NOT NULL DEFAULT '',
  personnel BOOLEAN NOT NULL DEFAULT FALSE COMMENT 'visible par son auteur seulement',
  auteur_id VARCHAR(64) NULL,
  INDEX (date_limite),
  FOREIGN KEY (matiere_id) REFERENCES matieres(id) ON DELETE CASCADE,
  FOREIGN KEY (auteur_id) REFERENCES utilisateurs(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS devoir_specialites (
  devoir_id VARCHAR(80) NOT NULL,
  specialite VARCHAR(12) NOT NULL,
  PRIMARY KEY (devoir_id, specialite),
  FOREIGN KEY (devoir_id) REFERENCES devoirs(id) ON DELETE CASCADE,
  FOREIGN KEY (specialite) REFERENCES specialites(code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS devoir_groupes (
  devoir_id VARCHAR(80) NOT NULL,
  groupe_id VARCHAR(64) NOT NULL,
  PRIMARY KEY (devoir_id, groupe_id),
  FOREIGN KEY (devoir_id) REFERENCES devoirs(id) ON DELETE CASCADE,
  FOREIGN KEY (groupe_id) REFERENCES groupes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS devoir_statuts (
  devoir_id VARCHAR(80) NOT NULL,
  utilisateur_id VARCHAR(64) NOT NULL,
  statut ENUM('todo','doing','done') NOT NULL,
  PRIMARY KEY (devoir_id, utilisateur_id),
  FOREIGN KEY (devoir_id) REFERENCES devoirs(id) ON DELETE CASCADE,
  FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS activites (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  type VARCHAR(20) NOT NULL,
  texte VARCHAR(500) NOT NULL,
  moment CHAR(24) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS parametres (
  cle VARCHAR(60) NOT NULL PRIMARY KEY,
  valeur JSON NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
