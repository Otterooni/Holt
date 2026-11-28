import { createSignal } from "solid-js";

export interface Toast {
  id: number;
  message: string;
  type: "success" | "error" | "info";
  undo?: () => void;
}

const [toasts, setToasts] = createSignal<Toast[]>([]);

export { toasts };

export const dismissToast = (id: number) => {
  setToasts((prev) => prev.filter((toast) => toast.id !== id));
};

export const clearToasts = () => setToasts([]);

let nextToastId = 1;

export const pushToast = (
  message: string,
  type: Toast["type"] = "success",
  undo?: () => void,
) => {
  const id = nextToastId++;
  setToasts((prev) => [...prev, { id, message, type, undo }]);
  window.setTimeout(() => dismissToast(id), type === "error" ? 6000 : 5000);
};
