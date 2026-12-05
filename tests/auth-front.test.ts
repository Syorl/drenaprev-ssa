import { beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import {
  CPF_DEMO_GESTOR,
  CPF_DEMO_GESTOR_DIGITOS,
  destinoPosLogin,
  formatarCpf,
  limparCpf,
  rotuloPapel,
  rotuloStatusRelato,
  sanitizarNext,
  validarCpf,
} from '@/lib/cpf';
import {
  mockCadastro,
  mockEntrarDemo,
  mockLogin,
  mockLogout,
  mockObterSessao,
  resetarMockAuth,
} from '@/lib/mock-auth';
import { ehRotaPublica, proxy } from '@/proxy';

describe('CPF: máscara e validação', () => {
  it('limpa caracteres não numéricos e limita a 11 dígitos', () => {
    expect(limparCpf('111.444.777-35')).toBe('11144477735');
    expect(limparCpf('111444777359999')).toBe('11144477735');
  });

  it('formata progressivamente no padrão 000.000.000-00', () => {
    expect(formatarCpf('111')).toBe('111');
    expect(formatarCpf('1114')).toBe('111.4');
    expect(formatarCpf('1114447')).toBe('111.444.7');
    expect(formatarCpf('11144477735')).toBe('111.444.777-35');
  });

  it('valida dígitos verificadores corretamente', () => {
    expect(validarCpf(CPF_DEMO_GESTOR)).toBe(true);
    expect(validarCpf('52998224725')).toBe(true);
    expect(validarCpf('222.333.444-05')).toBe(true);

    expect(validarCpf('111.111.111-11')).toBe(false);
    expect(validarCpf('000.000.000-00')).toBe(false);
    expect(validarCpf('111.444.777-36')).toBe(false);
    expect(validarCpf('111.444.777-25')).toBe(false);
    expect(validarCpf('123456789')).toBe(false);
  });

  it('traduz papéis e status em linguagem simples', () => {
    expect(rotuloPapel('cidadao')).toBe('Cidadão');
    expect(rotuloPapel('gestor')).toBe('Gestor');
    expect(rotuloPapel('equipe')).toBe('Equipe de campo');

    expect(rotuloStatusRelato('em_analise')).toBe('Em análise');
    expect(rotuloStatusRelato('validado')).toBe('Validado');
    expect(rotuloStatusRelato('atendido')).toBe('Atendido');
    expect(rotuloStatusRelato('invalidado')).toBe('Invalidado');
  });

  it('define destino pós-login respeitando next seguro e papel', () => {
    expect(sanitizarNext('/relatar?passo=2')).toBe('/relatar?passo=2');
    expect(sanitizarNext('//malicioso.com')).toBeNull();
    expect(sanitizarNext('https://malicioso.com')).toBeNull();
    expect(sanitizarNext('/login?next=/')).toBeNull();
    expect(sanitizarNext('/cadastro')).toBeNull();

    expect(destinoPosLogin('gestor', null)).toBe('/');
    expect(destinoPosLogin('equipe', null)).toBe('/campo');
    expect(destinoPosLogin('cidadao', null)).toBe('/relatar');
    expect(destinoPosLogin('cidadao', '/meus-relatos')).toBe('/meus-relatos');
    expect(destinoPosLogin('gestor', '//evil.com')).toBe('/');
  });
});

describe('Mock local de autenticação', () => {
  beforeEach(() => {
    resetarMockAuth();
  });

  it('exige aceite LGPD e CPF válido no cadastro', () => {
    const semLgpd = mockCadastro({
      cpf: '39053344705',
      nome: 'Maria Souza',
      senha: 'segredo123',
      aceiteLgpd: false,
    });
    expect(semLgpd.ok).toBe(false);

    const cpfRuim = mockCadastro({
      cpf: '11111111111',
      nome: 'Maria Souza',
      senha: 'segredo123',
      aceiteLgpd: true,
    });
    expect(cpfRuim.ok).toBe(false);
  });

  it('cadastra cidadão, faz logout e login com a mesma credencial', () => {
    const cad = mockCadastro({
      cpf: '390.533.447-05',
      nome: 'Maria Souza',
      senha: 'segredo123',
      aceiteLgpd: true,
    });
    expect(cad.ok).toBe(true);
    if (cad.ok) {
      expect(cad.sessao.papel).toBe('cidadao');
      expect(cad.sessao.nome).toBe('Maria Souza');
    }
    expect(mockObterSessao()?.nome).toBe('Maria Souza');

    mockLogout();
    expect(mockObterSessao()).toBeNull();

    const errado = mockLogin('390.533.447-05', 'errada');
    expect(errado.ok).toBe(false);

    const ok = mockLogin('390.533.447-05', 'segredo123');
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.sessao.nome).toBe('Maria Souza');
    }
  });

  it('permite entrada demo de jurado e login do gestor demo com senha', () => {
    const demo = mockEntrarDemo();
    expect(demo.ok).toBe(true);
    expect(demo.sessao.papel).toBe('cidadao');

    mockLogout();
    const gestorSemSenha = mockLogin(CPF_DEMO_GESTOR_DIGITOS, '');
    expect(gestorSemSenha.ok).toBe(false);

    const gestorOk = mockLogin(CPF_DEMO_GESTOR_DIGITOS, 'gestor123');
    expect(gestorOk.ok).toBe(true);
    if (gestorOk.ok) {
      expect(gestorOk.sessao.papel).toBe('gestor');
    }
  });
});

describe('proxy.ts (proteção de sessão dp_sessao)', () => {
  it('identifica rotas públicas e protegidas', () => {
    for (const publica of [
      '/login',
      '/cadastro',
      '/pitch',
      '/qr',
      '/api/auth/login',
      '/api/auth/cadastro',
      '/api/auth/sessao',
      '/api/auth/demo',
      '/api/auth/logout',
      '/api/previsao',
      '/manifest.webmanifest',
      '/sw.js',
      '/offline.html',
      '/favicon.ico',
      '/brand/drenaprev-simbolo.svg',
      '/_next/static/chunks/main.js',
    ]) {
      expect(ehRotaPublica(publica), `deveria liberar ${publica}`).toBe(true);
    }

    for (const protegida of [
      '/',
      '/relatar',
      '/meus-relatos',
      '/campo',
      '/campo/12',
      '/protocolo/DP-123456',
      '/relatorio',
      '/gestor/relatos',
      '/api/pontos',
      '/api/relatos',
    ]) {
      expect(ehRotaPublica(protegida), `deveria proteger ${protegida}`).toBe(false);
    }
  });

  it('redireciona páginas sem dp_sessao para /login?next=<rota>', () => {
    const reqHome = new NextRequest('https://drenaprev.test/');
    const resHome = proxy(reqHome);
    expect(resHome.status).toBe(307);
    expect(resHome.headers.get('location')).toBe(
      'https://drenaprev.test/login?next=%2F',
    );

    const reqRelatar = new NextRequest('https://drenaprev.test/relatar?tipo=boca');
    const resRelatar = proxy(reqRelatar);
    expect(resRelatar.status).toBe(307);
    expect(resRelatar.headers.get('location')).toBe(
      'https://drenaprev.test/login?next=%2Frelatar%3Ftipo%3Dboca',
    );
  });

  it('retorna 401 JSON em rotas /api protegidas sem dp_sessao', async () => {
    const reqApi = new NextRequest('https://drenaprev.test/api/relatos?lista=1');
    const resApi = proxy(reqApi);
    expect(resApi.status).toBe(401);
    const body = (await resApi.json()) as { erro?: string };
    expect(body.erro).toContain('CPF');
  });

  it('permite rotas públicas sem cookie e rotas protegidas com dp_sessao', () => {
    const reqPublica = new NextRequest('https://drenaprev.test/pitch');
    expect(proxy(reqPublica).status).toBe(200);

    const reqPrevisao = new NextRequest('https://drenaprev.test/api/previsao');
    expect(proxy(reqPrevisao).status).toBe(200);

    const reqLogado = new NextRequest('https://drenaprev.test/meus-relatos', {
      headers: { cookie: 'dp_sessao=token-valido' },
    });
    expect(proxy(reqLogado).status).toBe(200);
  });
});
