import type { PublicUser } from '../../lib/user';

export interface Post {
  author?: PublicUser;
  id: string;
  authorId: string;
  content: string;
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  author?: PublicUser;
  id: string;
  postId: string;
  authorId: string;
  content: string;
  createdAt: string;
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}
