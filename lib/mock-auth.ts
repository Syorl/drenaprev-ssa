import type { Papel, Sessao, StatusRelatoCidadao } from '@/lib/tipos';
import { CPF_DEMO_GESTOR_DIGITOS, limparCpf, validarCpf } from '@/lib/cpf';

export const COOKIE_SESSAO = 'dp_sessao';

export interface RelatoMeu {
  id: number;
  protocolo: string;
  tipo: 'boca' | 'rua';
  condicao?: string | null;
  nivelAgua?: string | null;
  pontoNome?: string | null;
  pontoRua?: string | null;
  criadoEm: string;
  status: StatusRelatoCidadao;
}

interface UsuarioMock {
  usuarioId: number;
  cpf: string;
  nome: string;
  senha: string;
  papel: Papel;
}

interface EstadoMock {
  usuarios: UsuarioMock[];
  sessaoAtual: Sessao | null;
  proximoId: number;
}

const STORAGE_KEY = 'dp_mock_auth_v1';

const USUARIOS_INICIAIS: UsuarioMock[] = [
  {
    usuarioId: 1,
    cpf: CPF_DEMO_GESTOR_DIGITOS,
    nome: 'Gestor Seman',
    senha: '',
    papel: 'gestor',
  },
  {
    usuarioId: 2,
    cpf: '22233344405',
    nome: 'Equipe Calçada 01',
    senha: '',
    papel: 'equipe',
  },
  {
    usuarioId: 3,
    cpf: '52998224725',
    nome: 'Jurado (demonstração)',
    senha: '',
    papel: 'cidadao',
  },
];

const RELATOS_MOCK: RelatoMeu[] = [
  {
    id: 901,
    protocolo: 'DP-84721A',
    tipo: 'boca',
    condicao: 'lixo',
    pontoNome: 'Ponto 12',
    pontoRua: 'Av. Eng. Oscar Pontes — Calçada',
    criadoEm: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    status: 'em_analise',
  },
  {
    id: 902,
    protocolo: 'DP-73194B',
    tipo: 'boca',
    condicao: 'obstrucao_total',
    pontoNome: 'Ponto 17',
    pontoRua: 'Rua Fernandes Vieira — Calçada',
    criadoEm: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
    status: 'validado',
  },
  {
    id: 903,
    protocolo: 'DP-51908C',
    tipo: 'rua',
    nivelAgua: 'medio',
    pontoNome: 'Trecho Largo da Calçada',
    pontoRua: 'Largo da Calçada — Salvador',
    criadoEm: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    status: 'atendido',
  },
];

let memoriaMock: EstadoMock = {
  usuarios: [...USUARIOS_INICIAIS],
  sessaoAtual: null,
  proximoId: 10,
};

function temBrowser(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

function carregarEstadoMock(): EstadoMock {
  if (!temBrowser()) return memoriaMock;
  try {
    const salvo = window.localStorage.getItem(STORAGE_KEY);
    if (!salvo) return memoriaMock;
    const parsed = JSON.parse(salvo) as Partial<EstadoMock>;
    const usuarios = Array.isArray(parsed.usuarios) && parsed.usuarios.length > 0
      ? parsed.usuarios
      : [...USUARIOS_INICIAIS];
    memoriaMock = {
      usuarios,
      sessaoAtual: parsed.sessaoAtual ?? null,
      proximoId: typeof parsed.proximoId === 'number' ? parsed.proximoId : 10,
    };
  } catch {
    // mantém o estado em memória se localStorage estiver bloqueado
  }
  return memoriaMock;
}

function salvarEstadoMock(estado: EstadoMock) {
  memoriaMock = estado;
  if (!temBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
  } catch {
    // modo privado pode bloquear localStorage
  }
}

function definirCookieMock(sessao: Sessao | null) {
  if (!temBrowser()) return;
  if (sessao) {
    const valor = encodeURIComponent(`mock:${sessao.usuarioId}:${sessao.papel}`);
    document.cookie = `${COOKIE_SESSAO}=${valor}; Path=/; SameSite=Lax; Max-Age=28800`;
  } else {
    document.cookie = `${COOKIE_SESSAO}=; Path=/; SameSite=Lax; Max-Age=0`;
  }
}

function extrairSessao(raw: unknown): Sessao | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const cand =
    obj.sessao && typeof obj.sessao === 'object'
      ? (obj.sessao as Record<string, unknown>)
      : obj;
  const usuarioId = cand.usuarioId ?? cand.usuario_id ?? cand.id;
  const papel = cand.papel;
  const nome = cand.nome;
  if (
    typeof usuarioId === 'number' &&
    (papel === 'cidadao' || papel === 'gestor' || papel === 'equipe') &&
    typeof nome === 'string' &&
    nome.trim() !== ''
  ) {
    return { usuarioId, papel, nome };
  }
  return null;
}

function extrairErro(raw: unknown, padrao: string): string {
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    for (const chave of ['erro', 'mensagem', 'message', 'error']) {
      if (typeof obj[chave] === 'string' && obj[chave].trim() !== '') {
        return obj[chave];
      }
    }
  }
  return padrao;
}

function normalizarStatusRelato(valor: unknown, fotoAprovada?: unknown): StatusRelatoCidadao {
  if (
    valor === 'em_analise' ||
    valor === 'validado' ||
    valor === 'atendido' ||
    valor === 'invalidado'
  ) {
    return valor;
  }
  if (valor === 'concluido') return 'atendido';
  if (valor === 'valido') {
    return fotoAprovada === false ? 'em_analise' : 'validado';
  }
  return 'em_analise';
}

function normalizarRelatoMeu(raw: unknown, indice: number): RelatoMeu | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const protocolo =
    typeof obj.protocolo === 'string' ? obj.protocolo : null;
  if (!protocolo) return null;

  const pontoObj =
    obj.ponto && typeof obj.ponto === 'object'
      ? (obj.ponto as Record<string, unknown>)
      : null;

  const tipo: 'boca' | 'rua' = obj.tipo === 'rua' ? 'rua' : 'boca';
  const criadoEm =
    typeof obj.criadoEm === 'string'
      ? obj.criadoEm
      : typeof obj.criado_em === 'string'
        ? obj.criado_em
        : new Date().toISOString();

  return {
    id: typeof obj.id === 'number' ? obj.id : indice + 1,
    protocolo,
    tipo,
    condicao: typeof obj.condicao === 'string' ? obj.condicao : null,
    nivelAgua:
      typeof obj.nivelAgua === 'string'
        ? obj.nivelAgua
        : typeof obj.nivel_agua === 'string'
          ? obj.nivel_agua
          : null,
    pontoNome:
      typeof obj.pontoNome === 'string'
        ? obj.pontoNome
        : typeof obj.ponto_nome === 'string'
          ? obj.ponto_nome
          : typeof pontoObj?.nome === 'string'
            ? pontoObj.nome
            : null,
    pontoRua:
      typeof obj.pontoRua === 'string'
        ? obj.pontoRua
        : typeof obj.ponto_rua === 'string'
          ? obj.ponto_rua
          : typeof pontoObj?.rua === 'string'
            ? pontoObj.rua
            : null,
    criadoEm,
    status: normalizarStatusRelato(
      obj.statusCidadao ?? obj.status_cidadao ?? obj.status,
      obj.fotoAprovada ?? obj.foto_aprovada,
    ),
  };
}

/** Reseta o mock em memória (usado em testes unitários). */
export function resetarMockAuth() {
  memoriaMock = {
    usuarios: [...USUARIOS_INICIAIS],
    sessaoAtual: null,
    proximoId: 10,
  };
  if (temBrowser()) {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignora
    }
    definirCookieMock(null);
  }
}

export function mockObterSessao(): Sessao | null {
  const estado = carregarEstadoMock();
  return estado.sessaoAtual;
}

export function mockLogin(
  cpf: string,
  senha: string,
): { ok: true; sessao: Sessao } | { ok: false; erro: string } {
  const digitos = limparCpf(cpf);
  if (!validarCpf(digitos)) {
    return { ok: false, erro: 'Informe um CPF válido com 11 dígitos.' };
  }
  if (!senha.trim()) {
    return { ok: false, erro: 'Informe sua senha.' };
  }
  const estado = carregarEstadoMock();
  const usuario = estado.usuarios.find((u) => u.cpf === digitos);
  if (!usuario) {
    return {
      ok: false,
      erro: 'CPF não encontrado. Crie sua conta ou confira os dígitos informados.',
    };
  }
  // Usuários seed do mock aceitam senha de teste não vazia; usuários cadastrados conferem senha exata.
  if (usuario.senha && usuario.senha !== senha) {
    return { ok: false, erro: 'CPF ou senha incorretos.' };
  }
  if (!usuario.senha && senha.trim().length < 4) {
    return { ok: false, erro: 'Senha incorreta.' };
  }
  const sessao: Sessao = {
    usuarioId: usuario.usuarioId,
    papel: usuario.papel,
    nome: usuario.nome,
  };
  salvarEstadoMock({ ...estado, sessaoAtual: sessao });
  definirCookieMock(sessao);
  return { ok: true, sessao };
}

export function mockCadastro(dados: {
  cpf: string;
  nome: string;
  senha: string;
  aceiteLgpd: boolean;
}): { ok: true; sessao: Sessao } | { ok: false; erro: string } {
  const nome = dados.nome.trim();
  const digitos = limparCpf(dados.cpf);
  if (nome.length < 2) {
    return { ok: false, erro: 'Informe seu nome completo.' };
  }
  if (!validarCpf(digitos)) {
    return { ok: false, erro: 'Informe um CPF válido.' };
  }
  if (dados.senha.length < 6) {
    return { ok: false, erro: 'A senha precisa ter pelo menos 6 caracteres.' };
  }
  if (!dados.aceiteLgpd) {
    return {
      ok: false,
      erro: 'É necessário aceitar o aviso de privacidade (LGPD) para criar a conta.',
    };
  }
  const estado = carregarEstadoMock();
  if (estado.usuarios.some((u) => u.cpf === digitos)) {
    return {
      ok: false,
      erro: 'Este CPF já possui conta cadastrada. Faça login para continuar.',
    };
  }
  const novo: UsuarioMock = {
    usuarioId: estado.proximoId,
    cpf: digitos,
    nome,
    senha: dados.senha,
    papel: 'cidadao',
  };
  const sessao: Sessao = {
    usuarioId: novo.usuarioId,
    papel: novo.papel,
    nome: novo.nome,
  };
  salvarEstadoMock({
    usuarios: [...estado.usuarios, novo],
    sessaoAtual: sessao,
    proximoId: estado.proximoId + 1,
  });
  definirCookieMock(sessao);
  return { ok: true, sessao };
}

export function mockEntrarDemo(): { ok: true; sessao: Sessao } {
  const estado = carregarEstadoMock();
  const sessao: Sessao = {
    usuarioId: 3,
    papel: 'cidadao',
    nome: 'Jurado (demonstração)',
  };
  salvarEstadoMock({ ...estado, sessaoAtual: sessao });
  definirCookieMock(sessao);
  return { ok: true, sessao };
}

export function mockLogout() {
  const estado = carregarEstadoMock();
  salvarEstadoMock({ ...estado, sessaoAtual: null });
  definirCookieMock(null);
}

// ==================== CLIENTE UNIFICADO (API REAL -> FALLBACK MOCK) ====================

export async function obterSessao(): Promise<Sessao | null> {
  try {
    const res = await fetch('/api/auth/sessao', { cache: 'no-store' });
    if (res.status === 404 || res.status === 405) {
      return mockObterSessao();
    }
    if (!res.ok) return null;
    const body = (await res.json().catch(() => null)) as unknown;
    return extrairSessao(body);
  } catch {
    return mockObterSessao();
  }
}

export async function fazerLogin(dados: {
  cpf: string;
  senha: string;
}): Promise<{ ok: true; sessao: Sessao } | { ok: false; erro: string }> {
  const cpfLimpo = limparCpf(dados.cpf);
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cpf: cpfLimpo, senha: dados.senha }),
    });
    if (res.status === 404 || res.status === 405) {
      return mockLogin(cpfLimpo, dados.senha);
    }
    const body = (await res.json().catch(() => null)) as unknown;
    if (!res.ok) {
      return {
        ok: false,
        erro: extrairErro(body, 'CPF ou senha incorretos.'),
      };
    }
    const sessao = extrairSessao(body);
    if (!sessao) {
      return { ok: false, erro: 'Resposta de sessão inesperada do servidor.' };
    }
    return { ok: true, sessao };
  } catch {
    return { ok: false, erro: 'Não foi possível conectar ao servidor.' };
  }
}

export async function fazerCadastro(dados: {
  cpf: string;
  nome: string;
  senha: string;
  aceiteLgpd: boolean;
}): Promise<{ ok: true; sessao: Sessao } | { ok: false; erro: string }> {
  const payload = {
    cpf: limparCpf(dados.cpf),
    nome: dados.nome.trim(),
    senha: dados.senha,
    aceiteLgpd: dados.aceiteLgpd,
  };
  try {
    const res = await fetch('/api/auth/cadastro', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.status === 404 || res.status === 405) {
      return mockCadastro(payload);
    }
    const body = (await res.json().catch(() => null)) as unknown;
    if (!res.ok) {
      return {
        ok: false,
        erro: extrairErro(body, 'Não foi possível concluir o cadastro.'),
      };
    }
    const sessao = extrairSessao(body);
    if (!sessao) {
      return { ok: false, erro: 'Resposta de sessão inesperada do servidor.' };
    }
    return { ok: true, sessao };
  } catch {
    return { ok: false, erro: 'Não foi possível conectar ao servidor.' };
  }
}

export async function entrarDemo(
  papel: 'cidadao' = 'cidadao',
): Promise<{ ok: true; sessao: Sessao } | { ok: false; erro: string }> {
  try {
    const res = await fetch('/api/auth/demo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ papel }),
    });
    if (res.status === 404 || res.status === 405) {
      return mockEntrarDemo();
    }
    const body = (await res.json().catch(() => null)) as unknown;
    if (!res.ok) {
      return {
        ok: false,
        erro: extrairErro(body, 'Modo de demonstração indisponível no momento.'),
      };
    }
    const sessao = extrairSessao(body);
    if (!sessao) {
      return { ok: false, erro: 'Resposta de sessão inesperada do servidor.' };
    }
    return { ok: true, sessao };
  } catch {
    return { ok: false, erro: 'Não foi possível conectar ao servidor.' };
  }
}

export async function fazerLogout(): Promise<void> {
  try {
    const res = await fetch('/api/auth/logout', { method: 'POST' });
    if (res.status === 404 || res.status === 405) {
      mockLogout();
      return;
    }
  } catch {
    // limpa mock local mesmo em caso de queda de rede
  }
  mockLogout();
}

export async function listarMeusRelatos(): Promise<
  | { ok: true; relatos: RelatoMeu[]; origem: 'api' | 'mock' }
  | { ok: false; naoAutenticado?: boolean; erro: string }
> {
  try {
    const res = await fetch('/api/relatos?meus=1', { cache: 'no-store' });
    if (res.status === 401) {
      return {
        ok: false,
        naoAutenticado: true,
        erro: 'Faça login com seu CPF para ver seus relatos.',
      };
    }
    const body = (await res.json().catch(() => null)) as unknown;
    // Enquanto back-grok ainda não implementou ?meus=1, /api/relatos devolve 400 pedindo perto=lat,lng.
    if (
      res.status === 404 ||
      (res.status === 400 &&
        extrairErro(body, '').toLowerCase().includes('perto'))
    ) {
      return { ok: true, relatos: [...RELATOS_MOCK], origem: 'mock' };
    }
    if (!res.ok) {
      return {
        ok: false,
        erro: extrairErro(body, 'Não foi possível carregar seus relatos agora.'),
      };
    }
    const listaBruta = Array.isArray(body)
      ? body
      : body && typeof body === 'object'
        ? ((body as Record<string, unknown>).relatos ??
            (body as Record<string, unknown>).itens ??
            [])
        : [];
    const relatos = Array.isArray(listaBruta)
      ? listaBruta
          .map((item, idx) => normalizarRelatoMeu(item, idx))
          .filter((r): r is RelatoMeu => r !== null)
      : [];
    return { ok: true, relatos, origem: 'api' };
  } catch {
    return {
      ok: false,
      erro: 'Falha de conexão ao buscar seus relatos. Tente novamente.',
    };
  }
}
