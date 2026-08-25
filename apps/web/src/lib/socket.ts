import { io } from 'socket.io-client';

export const socket = io(import.meta.env.VITE_WS_URL, {
  path: '/ws',
  autoConnect: false, // connexion explicite une fois la session confirmée, pas au chargement de la page
  withCredentials: true, // envoie le cookie de session pour l'AuthGuard côté gateway
});
