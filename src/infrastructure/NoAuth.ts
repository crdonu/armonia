// Acceso sin contraseña: solo para el modo de pruebas en el ordenador.
import type { AuthService } from '../application/ports';

export class NoAuth implements AuthService {
  async init() { return true; }
  async login() { return true; }
  async logout() { /* nada que cerrar */ }
}
