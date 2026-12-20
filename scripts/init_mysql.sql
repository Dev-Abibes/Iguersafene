-- =====================================================================
-- Script d'initialisation de la base de données MySQL
-- Portail Officiel du Village d'Iguersafene (Idjeur, Kabylie)
-- =====================================================================

CREATE DATABASE IF NOT EXISTS `iguersafene_db` 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE `iguersafene_db`;

-- ---------------------------------------------------------------------
-- 1. Table des Articles & Actualités (Journal du village)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `articles` (
  `id` VARCHAR(128) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `category` VARCHAR(64) NOT NULL DEFAULT 'Culture',
  `summary` TEXT NULL,
  `content` MEDIUMTEXT NOT NULL,
  `image` VARCHAR(512) NULL,
  `date` VARCHAR(32) NOT NULL,
  `tags` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2. Table de la Médiathèque & Photos du Patrimoine
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `photos` (
  `id` VARCHAR(128) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `category` VARCHAR(64) NOT NULL DEFAULT 'Patrimoine',
  `url` MEDIUMTEXT NOT NULL,
  `description` TEXT NULL,
  `date` VARCHAR(32) NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 3. Table des Flash Infos & Communiqués du Comité (Tajmaât)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `announcements` (
  `id` VARCHAR(128) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `category` VARCHAR(64) NOT NULL DEFAULT 'Général',
  `priority` VARCHAR(32) NOT NULL DEFAULT 'normal',
  `content` TEXT NOT NULL,
  `author` VARCHAR(128) NULL DEFAULT 'Comité de Village',
  `date` VARCHAR(32) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 4. Table des Comptes Utilisateurs (admin & user)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(128) NOT NULL,
  `username` VARCHAR(64) NOT NULL,
  `display_name` VARCHAR(128) NOT NULL,
  `role` VARCHAR(16) NOT NULL DEFAULT 'user',
  `password_hash` VARCHAR(255) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_users_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 5. Données Initiales du Village (Optionnelles / Exemple)
-- ---------------------------------------------------------------------
INSERT IGNORE INTO `announcements` (`id`, `title`, `category`, `priority`, `content`, `author`, `date`, `is_active`) VALUES
('ann-1', 'Tiwizi générale : Nettoyage et entretien des sentiers', 'Tiwizi', 'normal', 'L\'assemblée de Tajmaât convie l\'ensemble des citoyens ce vendredi dès 8h pour l\'entretien solidaire des fontaines et ruelles écologiques.', 'Comité de Village', '2026-03-28', 1),
('ann-2', 'Vigilance canicule & Préservation de la forêt d\'Akfadou', 'Urgent', 'high', 'Interdiction stricte de tout feu de camp ou brûlage en lisière forestière. Respectons les consignes de la commission environnementale.', 'Commission Forêt & Environnement', '2026-04-02', 1);
