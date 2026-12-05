import type { Papel, StatusRelatoCidadao } from '@/lib/tipos';

/** CPF válido usado apenas para preencher o campo no modo demonstração de gestor. */
export const CPF_DEMO_GESTOR_DIGITOS = '11144477735';
export const CPF_DEMO_GESTOR = '111.444.777-35';

/** Remove tudo que não for dígito e limita a 11 caracteres. */
export function limparCpf(valor: string): string {
  return valor.replace(/\D/g, '').slice(0, 11);
}

/** Aplica a máscara progressiva 000.000.000-00. */
export function formatarCpf(valor: string): string {
  const d = limparCpf(valor);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9, 11)}`;
}

/** Valida os 11 dígitos e os dois dígitos verificadores do CPF. */
export function validarCpf(valor: string): boolean {
  const d = limparCpf(valor);
  if (d.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(d)) return false;

  let soma = 0;
  for (let i = 0; i < 9; i++) {
    soma += Number(d[i]) * (10 - i);
  }
  let resto = (soma * 10) % 11;
  if (resto === 10) resto = 0;
  if (resto !== Number(d[9])) return false;

  soma = 0;
  for (let i = 0; i < 10; i++) {
    soma += Number(d[i]) * (11 - i);
  }
  resto = (soma * 10) % 11;
  if (resto === 10) resto = 0;
  return resto === Number(d[10]);
}

export function rotuloPapel(papel: Papel): string {
  switch (papel) {
    case 'gestor':
      return 'Gestor';
    case 'equipe':
      return 'Equipe de campo';
    case 'cidadao':
    default:
      return 'Cidadão';
  }
}

export function rotuloStatusRelato(status: StatusRelatoCidadao): string {
  switch (status) {
    case 'em_analise':
      return 'Em análise';
    case 'validado':
      return 'Validado';
    case 'atendido':
      return 'Atendido';
    case 'invalidado':
      return 'Invalidado';
  }
}

export function descricaoStatusRelato(status: StatusRelatoCidadao): string {
  switch (status) {
    case 'em_analise':
      return 'Recebido e aguardando conferência da equipe.';
    case 'validado':
      return 'Confirmado na priorização da limpeza da Calçada.';
    case 'atendido':
      return 'Limpeza concluída em campo pela equipe.';
    case 'invalidado':
      return 'Desconsiderado na triagem e fora do cálculo.';
  }
}

/** Garante que o parâmetro `next` seja um caminho interno seguro e sem loop. */
export function sanitizarNext(next: string | null | undefined): string | null {
  if (!next) return null;
  const limpo = next.trim();
  if (!limpo.startsWith('/') || limpo.startsWith('//')) return null;
  if (limpo === '/login' || limpo.startsWith('/login?') || limpo.startsWith('/login/')) {
    return null;
  }
  if (
    limpo === '/cadastro' ||
    limpo.startsWith('/cadastro?') ||
    limpo.startsWith('/cadastro/')
  ) {
    return null;
  }
  return limpo;
}

/** Define o destino após login/cadastro: `next` válido ou rota padrão do papel. */
export function destinoPosLogin(papel: Papel, next?: string | null): string {
  const seguro = sanitizarNext(next);
  if (seguro) return seguro;
  switch (papel) {
    case 'gestor':
      return '/';
    case 'equipe':
      return '/campo';
    case 'cidadao':
    default:
      return '/relatar';
  }
}
