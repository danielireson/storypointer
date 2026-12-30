import { z } from "zod";
export const roomCode = z.string().regex(/^[A-Z0-9]{6}$/);
