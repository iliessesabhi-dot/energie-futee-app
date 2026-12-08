// Stockage local du téléphone (localStorage), toujours protégé : en navigation privée ou
// si Safari a effacé les données, l'app doit continuer à fonctionner.
// Rien de ce qui est ici n'est envoyé au serveur, sauf le code partenaire et la langue (compteurs anonymes,
// questionnaire), le logement et le chauffage (questionnaire).

/** Clés autorisées. Ajouter une clé = demande au lot 0. */
export interface StorageSchema {
  lang: string
  housing: string
  /** Code partenaire lu dans le QR (/b/<code>) */
  partner: string
  /** Progression « posé chez moi » (lot A), JSON de KitProgress */
  kitProgress: string
  /** Ids des questionnaires déjà envoyés depuis ce téléphone (lot C), JSON string[] */
  surveysSent: string
  /** Chauffage du foyer choisi à l'accueil (lot A), une valeur de HeatingType */
  heating: string
  /** Nom et contact publics du partenaire du QR, gardés pour le hors connexion, JSON de { code, info: PartnerPublic } */
  partnerInfo: string
  /** Écogestes cochés « Je le fais » (écran Écogestes), JSON string[] */
  ecoAdopted: string
}

const PREFIX = 'ef:'

export const storage = {
  get<K extends keyof StorageSchema>(key: K): StorageSchema[K] | null {
    try {
      return localStorage.getItem(PREFIX + key) as StorageSchema[K] | null
    } catch {
      return null
    }
  },
  set<K extends keyof StorageSchema>(key: K, value: StorageSchema[K]) {
    try {
      localStorage.setItem(PREFIX + key, value)
    } catch {
      /* stockage indisponible : on continue sans */
    }
  },
  getJson<T>(key: keyof StorageSchema, fallback: T): T {
    const raw = this.get(key)
    if (!raw) return fallback
    try {
      return JSON.parse(raw) as T
    } catch {
      return fallback
    }
  },
  setJson(key: keyof StorageSchema, value: unknown) {
    this.set(key, JSON.stringify(value))
  },
  remove(key: keyof StorageSchema) {
    try {
      localStorage.removeItem(PREFIX + key)
    } catch {
      /* rien */
    }
  },
}
