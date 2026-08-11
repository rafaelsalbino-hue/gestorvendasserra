import { useMemo, useState } from "react";
import { Check, ChevronsUpDown, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useResponsaveis } from "@/hooks/useResponsaveis";

/** Prefixos de função pertencentes a cada "casa" (entidade do processo). */
function pertenceEntidade(funcao: string, entidade: string): boolean {
  const f = funcao ?? "";
  const transversal = [
    "Agente de Mercado PJ",
    "Coordenador de Mercado",
    "Analista Comercial",
    "Gerente Regional",
    "Analista Financeiro",
    "Interlocutora de Faturamento",
    "Secretaria Escolar",
  ];
  if (transversal.includes(f)) return true;

  if (entidade === "SENAI") {
    return /SENAI/i.test(f);
  }
  if (entidade === "SESI Saúde") {
    return /SESI Saúde/i.test(f) || f === "PCP SESI";
  }
  if (entidade === "REDE") return true;
  // SESI / SESI Educação
  return (/SESI/i.test(f) && !/SESI Saúde/i.test(f)) || f === "PCP SESI";
}

export interface DestinatarioOption {
  id: string;
  nome: string;
  funcao: string;
}

export function ComentarioDestinatarios({
  entidade,
  agentePjId,
  value,
  onChange,
}: {
  entidade: string;
  agentePjId?: string | null;
  value: string[];
  onChange: (ids: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const { data: responsaveis = [] } = useResponsaveis();

  const opcoes = useMemo<DestinatarioOption[]>(() => {
    const lista = (responsaveis as any[])
      .filter((r) => r.ativo && r.whatsapp && String(r.whatsapp).trim() !== "")
      .filter((r) => pertenceEntidade(String(r.funcao ?? ""), entidade))
      .map((r) => ({ id: r.id as string, nome: r.nome as string, funcao: String(r.funcao ?? "") }));

    // Agente PJ do processo e supervisores primeiro
    return lista.sort((a, b) => {
      const rank = (o: DestinatarioOption) =>
        o.id === agentePjId ? 0 : o.funcao.startsWith("Supervisor") ? 1 : 2;
      const d = rank(a) - rank(b);
      return d !== 0 ? d : a.nome.localeCompare(b.nome, "pt-BR");
    });
  }, [responsaveis, entidade, agentePjId]);

  const selecionados = opcoes.filter((o) => value.includes(o.id));

  const toggle = (id: string) =>
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);

  return (
    <div className="mt-2 space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className="w-full justify-between text-xs">
            <span className="inline-flex items-center gap-2 truncate">
              <Users className="h-3.5 w-3.5" />
              {selecionados.length > 0
                ? `${selecionados.length} destinatário(s) selecionado(s)`
                : "Notificar (opcional) — rota automática do sistema"}
            </span>
            <ChevronsUpDown className="h-3.5 w-3.5 opacity-50 shrink-0" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[min(22rem,90vw)] p-0" align="start">
          <Command>
            <CommandInput placeholder="Buscar pessoa..." className="text-sm" />
            <CommandList>
              <CommandEmpty>Nenhuma pessoa com WhatsApp cadastrado.</CommandEmpty>
              <CommandGroup>
                {opcoes.map((o) => (
                  <CommandItem
                    key={o.id}
                    value={`${o.nome} ${o.funcao}`}
                    onSelect={() => toggle(o.id)}
                    className="text-sm"
                  >
                    <Check
                      className={`mr-2 h-4 w-4 ${value.includes(o.id) ? "opacity-100" : "opacity-0"}`}
                    />
                    <span className="min-w-0">
                      <span className="block truncate">{o.nome}</span>
                      <span className="block text-[11px] text-muted-foreground truncate">
                        {o.funcao}
                        {o.id === agentePjId ? " · Agente PJ do processo" : ""}
                      </span>
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {selecionados.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selecionados.map((s) => (
            <Badge key={s.id} variant="secondary" className="gap-1 text-[11px]">
              {s.nome}
              <button
                type="button"
                aria-label={`Remover ${s.nome}`}
                onClick={() => toggle(s.id)}
                className="rounded hover:bg-background/60 p-0.5"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
      <p className="text-[11px] text-muted-foreground">
        Sem seleção, o sistema notifica automaticamente Backoffice da casa, Agente PJ e Supervisor
        responsáveis.
      </p>
    </div>
  );
}