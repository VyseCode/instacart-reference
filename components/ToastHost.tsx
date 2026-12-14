"use client";
import { useCart } from "./CartContext";
import { Toast } from "@/components/ui/primitives";
export default function ToastHost() {
  const { toast } = useCart();
  return toast ? <Toast message={toast} /> : null;
}
