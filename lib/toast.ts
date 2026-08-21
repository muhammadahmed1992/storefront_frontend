import { toast as sonnerToast } from "sonner";

/** Consistent toast API for user-facing feedback. */
export const toast = {
  success(message: string) {
    sonnerToast.success(message);
  },
  error(message: string) {
    sonnerToast.error(message);
  },
  info(message: string) {
    sonnerToast.message(message);
  },
};
