import { profile } from '../data/profile.js';

export function pageTitle(title) {
  return title ? `${title} · ${profile.name}` : `${profile.name} · ${profile.headline}`;
}
