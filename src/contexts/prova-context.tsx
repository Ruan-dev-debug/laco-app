import { createContext, useContext, useState, type ReactNode } from "react";

interface ProvaContextValue {
  provaId: number | null;
  provaNome: string | null;
  selecionarProva: (id: number, nome: string) => void;
  sairDaProva: () => void;
}

const ProvaContext = createContext<ProvaContextValue | undefined>(undefined);

export function ProvaProvider({ children }: { children: ReactNode }) {
  const [provaId, setProvaId] = useState<number | null>(null);
  const [provaNome, setProvaNome] = useState<string | null>(null);

  function selecionarProva(id: number, nome: string) {
    setProvaId(id);
    setProvaNome(nome);
  }

  function sairDaProva() {
    setProvaId(null);
    setProvaNome(null);
  }

  return (
    <ProvaContext.Provider value={{ provaId, provaNome, selecionarProva, sairDaProva }}>
      {children}
    </ProvaContext.Provider>
  );
}

export function useProva() {
  const ctx = useContext(ProvaContext);
  if (!ctx) throw new Error("useProva precisa ser usado dentro de <ProvaProvider>.");
  return ctx;
}
