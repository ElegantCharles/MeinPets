import { Platform } from 'react-native';

const API_HOST = Platform.OS === 'web' ? 'localhost' : '172.20.10.5';

export const API_CONFIG = {
  BASE_URL: process.env.EXPO_PUBLIC_API_URL ?? `http://${API_HOST}:3000/api`,
  TIMEOUT_MS: 10000,
  ENDPOINTS: {
    AUTH: {
      LOGIN: '/auth/login',
      REGISTER: '/auth/register',
      ME: '/auth/me',
      PASSWORD: '/auth/password',
      FORGOT: '/auth/forgot',
      RESET: '/auth/reset',
    },
    FEEDBACK: '/feedback',
    INVITATIONS: {
      LIST: '/invitations',
      ACCEPT: (id: string | number) => `/invitations/${id}/accept`,
      REJECT: (id: string | number) => `/invitations/${id}/reject`,
    },
    SPECIES: {
      LIST: '/species',
      BREEDS: (especieId: string | number) => `/species/${especieId}/breeds`,
    },
    PETS: {
      LIST: '/pets',
      DETAIL: (id: string | number) => `/pets/${id}`,
      TUTORS: (id: string | number) => `/pets/${id}/tutors`,
      TUTOR: (id: string | number, userId: string | number) => `/pets/${id}/tutors/${userId}`,
      ARCHIVE: (id: string | number) => `/pets/${id}/archive`,
      WEIGHTS: (id: string | number) => `/pets/${id}/weights`,
      WEIGHT: (id: string | number, weightId: string | number) => `/pets/${id}/weights/${weightId}`,
      NOTES: (id: string | number) => `/pets/${id}/notes`,
      NOTE: (id: string | number, noteId: string | number) => `/pets/${id}/notes/${noteId}`,
      INVITATIONS: (id: string | number) => `/pets/${id}/invitations`,
      INVITATION: (id: string | number, invitationId: string | number) => `/pets/${id}/invitations/${invitationId}`,
      TREATMENTS: (petId: string | number) => `/pets/${petId}/treatments`,
      TREATMENT_DETAIL: (petId: string | number, recordId: string | number) =>
        `/pets/${petId}/treatments/${recordId}`,
    },
    TREATMENTS: {
      CATALOG: '/treatments',
    },
    CALENDAR: {
      LIST: '/calendar',
    },
    MAP: {
      LOCATIONS: '/map/locations',
    },
  },
};
