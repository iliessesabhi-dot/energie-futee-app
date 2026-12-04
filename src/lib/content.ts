// Accès typé aux contenus statiques (dossier content/, rédigé par le lot F).
// Les contenus sont embarqués dans l'app : lisibles hors connexion.
import ecogestesJson from '../../content/ecogestes.json'
import economiesJson from '../../content/economies.json'
import equipementsJson from '../../content/equipements.json'
import faqJson from '../../content/faq.json'
import type {
  EcoContent,
  Equipment,
  EquipmentId,
  FaqContent,
  FaqNode,
  HousingSize,
  SavingsTable,
} from '../types/domain'

export const equipements = (equipementsJson.equipements as Equipment[]).slice().sort((a, b) => a.order - b.order)
export const faq = faqJson as unknown as FaqContent
export const ecogestes = ecogestesJson as unknown as EcoContent
export const economies = economiesJson as unknown as SavingsTable

export const getEquipment = (id: string): Equipment | undefined => equipements.find((e) => e.id === id)

const faqIndex = new Map<string, FaqNode>(faq.nodes.map((n) => [n.id, n]))
export const getFaqNode = (id: string): FaqNode | undefined => faqIndex.get(id)

/** Économie annuelle estimée (euros) pour les équipements posés. Chiffres fictifs tant que economies.fictitious. */
export function estimateSavings(installed: EquipmentId[], housing: HousingSize = 't2_t3'): number {
  return installed.reduce((sum, id) => sum + (economies.perEquipment[id]?.[housing] ?? 0), 0)
}
