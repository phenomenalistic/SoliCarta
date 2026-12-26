export const PROJECT_CONTACT = {
  email: 'semyonsychov@gmail.com',
  repoUrl: 'https://github.com/phenomenalistic/SoliCarta',
  ngoReviewUrl: 'https://github.com/phenomenalistic/SoliCarta/blob/main/docs/NGO_VERIFICATION.md'
} as const;

export function getAuthorMailto(subject = 'Foliario'): string {
  return `mailto:${PROJECT_CONTACT.email}?subject=${encodeURIComponent(subject)}`;
}
