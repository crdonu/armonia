// Configuración de la aplicación.
import type { FirebaseOptions } from 'firebase/app';

/**
 * Configuración web de Firebase (el mismo proyecto que la app de oposiciones).
 * No es secreta: la protección real son las reglas de Firestore (firestore.rules)
 * y la contraseña de la cuenta. Aquí no hay ningún dato personal.
 */
export const FIREBASE_CONFIG: FirebaseOptions = {
  apiKey: 'AIzaSyB3A7fZxfI2rxCmc_vXlmTAOQM6yh261X4',
  authDomain: 'oposicion-b3133.firebaseapp.com',
  projectId: 'oposicion-b3133',
  storageBucket: 'oposicion-b3133.firebasestorage.app',
  messagingSenderId: '29155558616',
  appId: '1:29155558616:web:967d5c8756000cd63443ad',
};

/**
 * Modo de pruebas (`npm run dev:pruebas`): sin contraseña y con los datos solo en este
 * navegador. Sirve para probar la app en el ordenador sin tocar los datos reales.
 */
export const LOCAL_MODE = import.meta.env.MODE === 'pruebas';

export const STORAGE_KEY = 'armonia:data';
