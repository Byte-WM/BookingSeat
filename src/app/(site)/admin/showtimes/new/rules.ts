export const CLEANING_MINUTES = 15;

export type ShowtimeField = "hall" | "date" | "time" | "runtime";

export type ShowtimeFormState = {
  errors: Partial<Record<ShowtimeField, string>>;
  status: string;
  values: { hall: string; date: string; time: string; runtime: string };
  /** Set on success so the form can reset its time field. */
  created?: number;
};
