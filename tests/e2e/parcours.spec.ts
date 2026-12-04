// Parcours complets du bénéficiaire et du back-office.
// Les écrans sont en cours de construction par les lots A à E : chaque parcours est écrit ici
// en test.fixme et activé dès que le lot correspondant est fusionné.
import { test } from '@playwright/test'

test.describe('kit (lot A)', () => {
  test.fixme('QR du kit → langue → logement → mon kit → fiche → « Posé chez moi »', async () => {})
  test.fixme('la jauge et la progression restent après rechargement', async () => {})
  test.fixme('chiffres fictifs : la mention « Exemple » est affichée', async () => {})
})

test.describe('aide et écogestes (lot B)', () => {
  test.fixme('dépannage robinet qui fuit : boutons jusqu’à la réponse', async () => {})
  test.fixme('chaque réponse vue est comptée (log_faq_view)', async () => {})
  test.fixme('écogestes : étiquette énergie, postes énergivores, aides', async () => {})
})

test.describe('questionnaire (lot C)', () => {
  test.fixme('une question par écran jusqu’à l’envoi, puis écran de remerciement', async () => {})
  test.fixme('un téléphone ne répond qu’une fois au même questionnaire', async () => {})
  test.fixme('sans réseau : message clair, la réponse n’est pas perdue', async () => {})
  test.fixme('aucune donnée personnelle dans la requête envoyée', async () => {})
})

test.describe('back-office (lots D et E)', () => {
  test.fixme('sans connexion, /admin demande l’e-mail et ne montre aucun chiffre', async () => {})
  test.fixme('partenaire : chiffres de sa structure seulement, rien sous 5 réponses', async () => {})
  test.fixme('association : export Excel téléchargé', async () => {})
  test.fixme('éditeur : modifier, ajouter, désactiver une question, puis publier', async () => {})
})
