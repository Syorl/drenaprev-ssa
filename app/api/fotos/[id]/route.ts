import { falhaInterna, idInteiro, jsonErro } from '@/app/api/_lib/http';
import { ehGestor } from '@/lib/auth';
import { buscarFoto } from '@/lib/db';

export async function GET(_request: Request, contexto: { params: Promise<{ id: string }> }) {
  const { id: idTxt } = await contexto.params;
  const id = idInteiro(idTxt);
  if (id == null) return jsonErro('Foto não disponível.', 404);
  try {
    const foto = await buscarFoto(id);
    if (!foto || (!foto.aprovada && !(await ehGestor()))) {
      return jsonErro('Foto não disponível.', 404);
    }
    return new Response(new Uint8Array(foto.dados), {
      headers: {
        'Content-Type': foto.mime || 'application/octet-stream',
        'Cache-Control': foto.aprovada ? 'public, max-age=3600' : 'private, no-store',
      },
    });
  } catch (erro) {
    return falhaInterna(erro);
  }
}
