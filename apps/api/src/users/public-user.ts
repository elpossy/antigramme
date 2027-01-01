import { user } from '@mon-app/db';

// Seuls champs d'un utilisateur visibles par les autres (jamais email ni téléphone).
export const publicUserColumns = {
  id: user.id,
  username: user.username,
  firstName: user.firstName,
  lastName: user.lastName,
};
