import { createContext } from 'react';
import type { getChatContent } from '@/data/knowledge';

export type ChatContent = ReturnType<typeof getChatContent>;
export const ChatContentContext = createContext<ChatContent>({ knowledge: {}, studies: [] });
