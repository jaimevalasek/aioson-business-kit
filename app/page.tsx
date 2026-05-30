import { redirect } from "next/navigation";

// Raiz → painel. (Quando a auth single-operator entrar no slice 1.4, o middleware
// redireciona para /login quando não autenticado.)
export default function Home() {
  redirect("/dashboard");
}
