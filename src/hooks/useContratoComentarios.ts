import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export function useContratoComentarios(contratoId: string | undefined) {
  return useQuery({
    queryKey: ["contrato_comentarios", contratoId],
    queryFn: async () => {
      if (!contratoId) return [];
      const { data, error } = await supabase
        .from("contrato_comentarios")
        .select("*")
        .eq("contrato_id", contratoId)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
    enabled: !!contratoId,
  });
}

export function useAddComentario() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (comment: { contrato_id: string; texto: string; autor_nome: string; autor_funcao: string; is_system?: boolean; silent?: boolean; destinatarios?: string[] }) => {
      if (!comment.contrato_id) throw new Error("ID do processo ausente.");
      if (!comment.texto?.trim()) throw new Error("O comentário não pode ficar em branco.");
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Sessão expirada. Faça login novamente.");
      const payload = {
        contrato_id: comment.contrato_id,
        texto: comment.texto.trim(),
        autor_nome: comment.autor_nome || "Usuário",
        autor_funcao: comment.autor_funcao || "",
        is_system: comment.is_system ?? false,
        autor_id: user.id,
        destinatarios: comment.destinatarios ?? [],
      } as any;
      const { data, error } = await supabase.from("contrato_comentarios").insert(payload).select().single();
      if (error) {
        console.error("[contrato_comentarios] insert failed", error, payload);
        throw error;
      }
      return data;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["contrato_comentarios", vars.contrato_id] });
      qc.invalidateQueries({ queryKey: ["contrato-detail", vars.contrato_id] });
      qc.invalidateQueries({ queryKey: ["contratos"] });
      if (!vars.is_system && !vars.silent) toast.success("Comentário registrado com sucesso");

      // Fire-and-forget: notifica Backoffice da entidade via WhatsApp,
      // exceto para comentários gerados automaticamente pelo sistema.
      if (!vars.is_system) {
        (async () => {
          try {
            const { data: { user } } = await supabase.auth.getUser();
            const { data, error } = await supabase.functions.invoke("enviar-whatsapp", {
              body: {
                tipo: "comentario",
                contrato_id: vars.contrato_id,
                autor_id: user?.id ?? null,
                autor_nome: vars.autor_nome || "Usuário",
                texto: vars.texto,
                destinatarios: vars.destinatarios ?? [],
              },
            });
            if (error) throw error;
            const res: any = data;
            if (res?.error) {
              console.error("[comentario→whatsapp] função retornou erro:", res.error, { contrato_id: vars.contrato_id });
              toast.error("Comentário salvo, mas o WhatsApp não foi enviado", {
                description: String(res.error).slice(0, 200),
              });
              return;
            }
            if (res?.warning) {
              console.warn("[comentario→whatsapp]", res.warning);
              toast.warning(`WhatsApp: ${res.warning}`);
              return;
            }
            const resultados: any[] = Array.isArray(res?.resultados) ? res.resultados : [];
            const falhas = resultados.filter((r) => r.status === "falhou");
            if (falhas.length > 0) {
              console.error("[comentario→whatsapp] falhas de envio:", falhas);
              toast.error(`WhatsApp: ${falhas.length} falha(s) ao notificar responsáveis`, {
                description: falhas[0]?.erro?.slice(0, 180) ?? "Veja o console para detalhes",
              });
            }
          } catch (err) {
            console.error("[comentario→whatsapp] falhou:", err, { contrato_id: vars.contrato_id });
            toast.error("Comentário salvo, mas a notificação WhatsApp falhou", {
              description: (err as any)?.message?.slice(0, 200) ?? "Erro inesperado",
            });
          }
        })();
      }
    },
    onError: (err: any, vars) => {
      if (vars?.silent) return;
      toast.error("Não foi possível salvar o comentário", {
        description: err?.message || "Tente novamente em instantes.",
      });
    },
  });
}
