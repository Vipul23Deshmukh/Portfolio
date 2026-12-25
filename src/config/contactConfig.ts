/**
 * Single configuration location for Contact Me & Resume integration.
 * Place your PDF at `public/resume.pdf` and set `resumeUrl: '/resume.pdf'` when ready.
 */
export const CONTACT_CONFIG = {
  resumeUrl: '',
  resumeFileName: 'Vipul_Deshmukh_Resume.pdf',
  email: 'deshmukhvipul2002@gmail.com',
  phone: '+91 8767584460',
  githubUrl: 'https://github.com/Vipul23Deshmukh',
  linkedinUrl: 'https://linkedin.com/in/vipul23deshmukh',
} as const

export function isContactConfigured(value: string): boolean {
  return value.trim().length > 0
}
