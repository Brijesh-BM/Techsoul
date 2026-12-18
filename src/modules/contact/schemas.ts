import { z } from "zod";

export const CONTACT_TOPICS = {
  general: "General question",
  teams: "Techsoul for my team or company",
  partnership: "Partnership or press",
  support: "Help with my account",
  report: "Report a problem with the site",
} as const;

export type ContactTopic = keyof typeof CONTACT_TOPICS;

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Tell us your name.").max(80, "Keep your name under 80 characters."),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
  topic: z.enum(Object.keys(CONTACT_TOPICS) as [ContactTopic, ...ContactTopic[]], { message: "Choose a topic." }),
  message: z.string().trim().min(20, "Write at least 20 characters so we can help.").max(2000, "Keep the message under 2,000 characters."),
});

export type ContactInput = z.infer<typeof contactSchema>;
