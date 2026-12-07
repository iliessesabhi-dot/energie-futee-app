// Préparation commune des tests unitaires (Vitest, jsdom).
// jsdom annonce un téléphone en anglais (en-US) : l'app ouvrirait en anglais, puisqu'elle suit la langue
// du téléphone (proposition 12). Les tests partent d'un téléphone en français, comme le pilote.
Object.defineProperty(window.navigator, 'languages', { value: ['fr-FR', 'fr'], configurable: true })
Object.defineProperty(window.navigator, 'language', { value: 'fr-FR', configurable: true })
