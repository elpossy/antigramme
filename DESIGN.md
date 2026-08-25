# Direction visuelle — Antigramme

## Pourquoi ce nom
Anti-Instagram, anti-algorithme : le feed est chronologique et honnête plutôt
qu'optimisé pour l'engagement. Ça doit se voir dans l'interface, pas juste
dans le nom.

## Palette
| Rôle | Token | Valeur |
|---|---|---|
| Texte | `--color-ink` | `#1C1B1A` |
| Fond | `--color-paper` | `#F1F0EA` |
| Accent principal | `--color-pine` | `#2F5D50` |
| Accent secondaire (notifs, highlights, réservé) | `--color-gold` | `#C9A24B` |
| Bordures/séparateurs | `--color-line` | `#D8D5CC` |
| Texte secondaire | `--color-muted` | `#6B6862` |
| Erreurs | `--color-danger` | `#B3432B` |

Volontairement pas le duo crème/terracotta ni le noir/accent-flashy qu'on
voit partout dans les interfaces générées par IA — palette plus sourde,
éditoriale.

## Typo
- **Fraunces** (display) — logo, titres de section. Utilisée avec retenue, jamais pour du texte courant.
- **Inter** (corps) — tout le texte lisible/interactif.
- **IBM Plex Mono** (utilitaire) — timestamps, compteurs (likes, followers). Renforce le côté "données honnêtes, pas cachées".

## Signature
Le feed affiche des séparateurs chronologiques explicites entre les groupes
de posts ("Aujourd'hui", "Hier", dates) — pas de tri algorithmique invisible.
C'est l'élément qui matérialise la promesse du nom dans l'interface elle-même.

## Ce qui n'est PAS encore tranché
Écrans individuels (auth, feed, profil, messagerie) — construits un par un
dans les prochains tours, en suivant cette direction.
