import z from "zod";

export const roomCodeSchema = z.object({
  params: z.object({
    code: z.string().length(9, "Room code must be 9 characters long"),
  }),
});

export type roomCodeInput = z.infer<typeof roomCodeSchema>["params"];
