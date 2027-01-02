<?php

namespace App\Services;

/**
 * Ne garde d'un JPEG que l'image : position GPS, appareil, miniature, commentaires et tout ce qui suit la fin de
 * l'image disparaissent. Sans extension d'image, dont la présence sur le serveur n'est pas garantie.
 */
class JpegCleaner
{
    public const MAX_SIDE = 1600;

    /** L'image nettoyée, ou null si ce n'est pas un JPEG complet de taille raisonnable. */
    public static function clean(string $bytes): ?string
    {
        $info = @getimagesizefromstring($bytes);

        if ($info === false || $info[2] !== IMAGETYPE_JPEG || max($info[0], $info[1]) > self::MAX_SIDE || min($info[0], $info[1]) < 1) {
            return null;
        }

        $length = strlen($bytes);
        $clean = "\xFF\xD8";
        $position = 2;
        $hasImage = false;

        while ($position + 1 < $length) {
            if ($bytes[$position] !== "\xFF") {
                return null;
            }

            $marker = ord($bytes[$position + 1]);

            if ($marker === 0xFF) {
                $position++;

                continue;
            }

            if ($marker === 0xD9) {
                return $hasImage ? $clean."\xFF\xD9" : null;
            }

            if ($position + 4 > $length) {
                return null;
            }

            $size = unpack('n', $bytes, $position + 2)[1];
            $segment = substr($bytes, $position, $size + 2);

            if ($size < 2 || strlen($segment) !== $size + 2) {
                return null;
            }

            $position += $size + 2;

            if (self::isNeeded($marker, $segment)) {
                $clean .= $segment;
            }

            // Début de l'image : elle court jusqu'au prochain vrai repère.
            if ($marker === 0xDA) {
                if (! preg_match('/\xFF[^\x00\xD0-\xD7\xFF]/', $bytes, $match, PREG_OFFSET_CAPTURE, $position)) {
                    return null;
                }

                $clean .= substr($bytes, $position, $match[0][1] - $position);
                $position = $match[0][1];
                $hasImage = true;
            }
        }

        return null;
    }

    private static function isNeeded(int $marker, string $segment): bool
    {
        return match (true) {
            // Profil de couleur et codage des couleurs : sans eux, l'image peut changer d'aspect.
            $marker === 0xE2 => substr($segment, 4, 12) === "ICC_PROFILE\0",
            $marker === 0xEE => substr($segment, 4, 5) === 'Adobe',
            // Cadre et tables (C0 à CF), balayage, tables, nombre de lignes, reprises : l'image elle-même.
            default => ($marker >= 0xC0 && $marker <= 0xCF) || ($marker >= 0xDA && $marker <= 0xDD),
        };
    }
}
