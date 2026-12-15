import type { Dataset } from '@paulperigault/dataviz';
import data from './homelab-data.json';

/** Console de démonstration : trois nœuds et cinq services fictifs, aucune adresse réelle. */
export type State = 'passed' | 'failed' | 'degraded' | 'running';

export interface Service {
  name: string;
  node: string;
  state: State;
  label: string;
  detail: string;
}

export const services = data.services as Service[];
/** Charge processeur moyenne par nœud, en pourcentage, sur une journée. */
export const loadByNode = data.loadByNode as Dataset;
/** Occupation des disques par nœud, en pourcentage. */
export const diskByNode = data.diskByNode as Dataset;
export const memory = data.memory as {
  value: number;
  unit: string;
  label: string;
  zones: { label: string; to?: number; tone: 'good' | 'warning' | 'bad' }[];
};
export const uptime = data.uptime;
export const incidents = data.incidents;
