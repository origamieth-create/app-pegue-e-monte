// Página do teste grátis (link dos anúncios): a pessoa digita o @ da loja, a gente monta a loja
// (loja-pronta) e, na prévia, ela cria a conta e começa o teste de 7 dias (reservar.js avisa o Pixel).
// Aqui guardamos de qual anúncio veio e mandamos a visita (PageView) para o Pixel do Meta.
// Esta página é independente dos arquivos do app: usa só o config.js e o mesmo login do app
// (o Supabase guarda a sessão no navegador, então ao abrir o app a pessoa já está logada).
import { SUPABASE_URL, SUPABASE_ANON_KEY, WHATSAPP_SUPORTE } from '../config.js?v=20261113b';

const dados = (() => {
  const MODO_DEMO = !/^https:\/\/.+\.supabase\.co\/?$/.test(SUPABASE_URL);
  let sb = null;
  const cliente = async () => {
    if (!sb) {
      const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
      sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    }
    return sb;
  };
  const amigavel = (e) => {
    const msg = (e && (e.message || e.error_description)) || String(e);
    if (/User already registered/i.test(msg)) return 'Esse e-mail já tem conta.';
    if (/Password should be/i.test(msg)) return 'A senha precisa ter pelo menos 6 caracteres.';
    if (/Failed to fetch|NetworkError/i.test(msg)) return 'Sem conexão. Confira a internet e tente de novo.';
    return msg;
  };
  return {
    MODO_DEMO,
    async sessaoAtual() {
      if (MODO_DEMO) return null;
      const { data } = await (await cliente()).auth.getSession();
      return data.session;
    },
    async criarConta(email, senha) {
      if (MODO_DEMO) return { precisaConfirmar: false, usuario: null };
      const { data, error } = await (await cliente()).auth.signUp({ email, password: senha });
      if (error) throw new Error(amigavel(error));
      return { precisaConfirmar: !data.session, usuario: data.user?.id || null };
    },
    async iniciarTeste(origem, telefone) {
      if (MODO_DEMO) return { ok: true };
      const { data, error } = await (await cliente()).rpc('iniciar_teste', { p_origem: origem, p_telefone: telefone });
      if (error) throw new Error(amigavel(error));
      return data;
    },
  };
})();

const PIXEL_META = '1489696249388385';
const $ = (s) => document.querySelector(s);
const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sem memória do navegador */ } };
const ler = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };

// 1) Origem do anúncio (UTMs do Meta). Fica guardada mesmo se a pessoa recarregar a página.
const CAMPOS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'];
const url = new URLSearchParams(location.search);
let origem = { pagina: 'teste' };
CAMPOS.forEach((c) => { const v = url.get(c); if (v) origem[c] = v.slice(0, 200); });
if (Object.keys(origem).length > 1) guardar('apm-origem-teste', JSON.stringify(origem));
else { try { origem = JSON.parse(ler('apm-origem-teste')) || origem; } catch (e) { /* segue */ } }

// 2) Pixel do Meta (não carrega na versão de demonstração).
if (!dados.MODO_DEMO) {
  /* eslint-disable */
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
  /* eslint-enable */
  window.fbq('init', PIXEL_META);
  window.fbq('track', 'PageView');
}
// 3) WhatsApp do suporte e aviso de quem já tem conta neste celular.
$('#zap').href = `https://wa.me/55${String(WHATSAPP_SUPORTE).replace(/\D/g, '')}?text=${encodeURIComponent('Oi! Tenho uma dúvida sobre o teste grátis do App Pegue e Monte.')}`;
dados.sessaoAtual().then((s) => { if (s) $('#ja-conta').classList.remove('oculto'); }).catch(() => {});

// 4) Botão fixo no rodapé: some quando o campo do @ está na tela.
const form = $('#cadastro');
const fixo = $('#fixo');
const irForm = () => { form.scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(() => form.ig.focus({ preventScroll: true }), 500); };
$('#ir-form').onclick = irForm;
$('#ir-form-fim').onclick = irForm;
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([i]) => fixo.classList.toggle('escondido', i.isIntersecting), { threshold: 0.15 }).observe(form);
}

// 5) Monta a loja: vai para a loja-pronta com o @, avisando que veio do teste grátis (e com as UTMs do anúncio)
function linkLoja(extra) {
  const u = new URLSearchParams(extra);
  u.set('teste', '1'); u.set('src', 'teste');
  CAMPOS.forEach((c) => { if (origem[c]) u.set(c, origem[c]); });
  return `../loja-pronta/?${u.toString()}`;
}
$('#sem-ig').href = linkLoja({ sem: '1' });
const limparIg = (v) => String(v || '').trim()
  .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^instagram\.com\//i, '')
  .split(/[/?#\s]/)[0].replace(/^@+/, '').toLowerCase();
form.onsubmit = (e) => {
  e.preventDefault();
  const erro = $('#erro');
  const ig = limparIg(form.ig.value);
  if (!/^[a-z0-9._]{1,30}$/.test(ig)) {
    erro.textContent = 'Digite o @ da sua loja no Instagram, por exemplo: festasdamaria';
    erro.classList.remove('oculto'); form.ig.focus(); return;
  }
  erro.classList.add('oculto');
  const botao = form.querySelector('button[type=submit]');
  botao.disabled = true; botao.textContent = 'Abrindo…';
  location.href = linkLoja({ ig });
};
// voltando pelo botão "voltar" do celular, o botão volta ao normal
window.addEventListener('pageshow', () => { const b = form.querySelector('button[type=submit]'); b.disabled = false; b.textContent = 'Montar minha loja grátis'; });
