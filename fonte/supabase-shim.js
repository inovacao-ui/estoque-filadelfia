<script>
/* Camada de dados online do Estoque do escritório.
   Faz o app original falar com o Supabase (login por pessoa, dados na nuvem, atualização ao vivo). */
(function(){
"use strict";
var SUPABASE_URL="https://tlqnzputgxmzprxtsagu.supabase.co";
var SUPABASE_KEY="sb_publishable_xOCbua2APSWEb_rOLuue5w_-aTsoYpp";   // chave pública (feita para ficar no navegador)

var sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
var recuperando=/type=recovery/.test(location.hash||""), estado={}, listeners={}, papel=null, usuario=null, salvoEm=null, canal=null, pronto0=false;
var resolverPronto, pronto=new Promise(function(r){ resolverPronto=r; });

function clone(o){ return o==null?o:JSON.parse(JSON.stringify(o)); }
function snapshot(c){
  var col=estado[c]||{};
  return {docs:Object.keys(col).map(function(id){ return {id:id,data:function(){ return clone(col[id]); }}; })};
}
function notificar(c){ (listeners[c]||[]).forEach(function(fn){ try{ fn(snapshot(c)); }catch(e){ console.error(e); } }); }
function notificarTodos(){ Object.keys(listeners).forEach(notificar); }
function aviso(t){ var el=document.getElementById("toast"); if(el){ el.textContent=t; el.hidden=false; clearTimeout(aviso._t); aviso._t=setTimeout(function(){ el.hidden=true; },6000); } else alert(t); }

/* leitura */
async function carregarTudo(){
  var novo={}, de=0, passo=1000;
  while(true){
    var r=await sb.from("documentos").select("colecao,id,dados").order("colecao").order("id").range(de,de+passo-1);
    if(r.error) throw r.error;
    r.data.forEach(function(x){ (novo[x.colecao]=novo[x.colecao]||{})[x.id]=x.dados; });
    if(r.data.length<passo) break;
    de+=passo;
  }
  estado=novo; notificarTodos();
}
function ouvir(){
  if(canal) sb.removeChannel(canal);
  canal=sb.channel("estoque-documentos").on("postgres_changes",{event:"*",schema:"public",table:"documentos"},function(p){
    if(p.eventType==="DELETE"){ var o=p.old; if(o&&o.colecao&&estado[o.colecao]){ delete estado[o.colecao][o.id]; notificar(o.colecao); } }
    else if(p.new){ var n=p.new; (estado[n.colecao]=estado[n.colecao]||{})[n.id]=n.dados; notificar(n.colecao); }
  }).subscribe();
}
function atualizarSilencioso(){ if(pronto0) carregarTudo().catch(function(){}); }
document.addEventListener("visibilitychange",function(){ if(!document.hidden) atualizarSilencioso(); });
window.addEventListener("online",atualizarSilencioso);
setInterval(atualizarSilencioso,60000);

/* escrita */
function mapErro(e){
  var er=new Error((e&&e.message)||"erro"); er.code=(e&&(e.code==="42501"||e.status===403))?"invalid_argument":"unavailable"; return er;
}
function enviar(op){
  var col=estado[op.c]=estado[op.c]||{}, req;
  if(op.t==="set") col[op.id]=clone(op.data);
  else if(op.t==="update"){ if(!col[op.id]) return Promise.resolve(); var n=clone(op.data); for(var k in n) col[op.id][k]=n[k]; }
  else if(op.t==="delete") delete col[op.id];
  notificar(op.c);
  if(op.t==="delete") req=sb.from("documentos").delete().eq("colecao",op.c).eq("id",op.id);
  else req=sb.from("documentos").upsert({colecao:op.c,id:op.id,dados:col[op.id]});
  return Promise.resolve(req).then(function(r){ if(r.error) throw r.error; salvoEm=new Date(); atualizarBarra(); })
    .catch(function(e){ carregarTudo().catch(function(){}); throw mapErro(e); });
}
var dbApi={collection:function(c){
  return {
    onSnapshot:function(ok){ (listeners[c]=listeners[c]||[]).push(ok); setTimeout(function(){ ok(snapshot(c)); },0); return function(){ listeners[c]=listeners[c].filter(function(f){ return f!==ok; }); }; },
    doc:function(id){ return {
      set:function(data){ return enviar({t:"set",c:c,id:id,data:data}); },
      update:function(data){ return enviar({t:"update",c:c,id:id,data:data}); },
      delete:function(){ return enviar({t:"delete",c:c,id:id}); }
    }; }
  };
}};

/* interface */
function h(tag,css,txt){ var e=document.createElement(tag); if(css) e.style.cssText=css; if(txt!=null) e.textContent=txt; return e; }
var FONTE="font-family:'Public Sans',system-ui,-apple-system,'Segoe UI',sans-serif;";
var INP="font:inherit;border:1px solid #dbe3ee;border-radius:8px;padding:11px 12px;min-height:46px;width:100%;box-sizing:border-box;background:#fff;color:#14232e";
var BTN1="font:inherit;font-weight:700;border-radius:10px;padding:12px 16px;cursor:pointer;min-height:48px;border:1px solid #003063;background:#003063;color:#fff;width:100%";
var BTN="font:inherit;font-weight:600;border-radius:10px;padding:12px 16px;cursor:pointer;min-height:48px;border:1px solid #dbe3ee;background:#fff;color:#14232e;width:100%";
var overlay=null, barra=null, barraTxt=null;

function telaBase(){
  if(overlay) overlay.remove();
  overlay=h("div","position:fixed;inset:0;z-index:100;background:#003063;display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto;color:#0b2342;"+FONTE);
  var card=h("div","background:#fff;border:0;border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.35);padding:24px;overflow:hidden;max-width:420px;width:100%;display:flex;flex-direction:column;gap:12px;box-sizing:border-box");
  card.appendChild(h("div","margin:-24px -24px 6px;height:6px;background:linear-gradient(90deg,#f79902 0 33.4%,#f3385b 33.4% 66.7%,#45c6eb 66.7% 100%)"));
  var lg=h("img","width:210px;max-width:70%;height:auto;align-self:center;margin:4px 0 0"); lg.src="marca/logo-cor.png"; lg.alt="Filadélfia Contábil"; card.appendChild(lg);
  card.appendChild(h("h1","margin:0 0 4px;font-size:1.05rem;text-align:center;color:#003063;font-family:Montserrat,'Public Sans',system-ui,sans-serif;font-weight:800","Estoque do escritório"));
  overlay.appendChild(card); document.body.appendChild(overlay);
  return card;
}
function telaLogin(msgInicial){
  var card=telaBase();
  card.appendChild(h("p","margin:0;color:#5d6e7b;font-size:.95rem","Entre com o e-mail e a senha que o responsável criou para você."));
  var f=h("form","display:flex;flex-direction:column;gap:12px"), em=h("input",INP), se=h("input",INP), msg=h("p","margin:0;color:#c0392b;font-size:.9rem;min-height:1.2em",msgInicial||"");
  em.type="email"; em.placeholder="E-mail"; em.autocomplete="username"; em.required=true; em.setAttribute("aria-label","E-mail");
  se.type="password"; se.placeholder="Senha"; se.autocomplete="current-password"; se.required=true; se.setAttribute("aria-label","Senha");
  var bt=h("button",BTN1,"Entrar"); bt.type="submit";
  f.appendChild(em); f.appendChild(se); f.appendChild(bt); f.appendChild(msg); card.appendChild(f);
  var pa=h("button","font:inherit;background:none;border:0;color:var(--accent,#003063);text-decoration:underline;cursor:pointer;padding:6px","Primeiro acesso? Criar meu login"); pa.type="button"; pa.onclick=telaCadastro;
  var es=h("button","font:inherit;background:none;border:0;color:var(--accent,#003063);text-decoration:underline;cursor:pointer;padding:6px","Esqueci minha senha"); es.type="button"; es.onclick=function(){ telaEsqueci(em.value.trim()); };
  card.appendChild(es); card.appendChild(pa);
  f.onsubmit=async function(ev){
    ev.preventDefault(); bt.disabled=true; msg.textContent="";
    try{
      var r=await sb.auth.signInWithPassword({email:em.value.trim(),password:se.value});
      if(r.error){ msg.textContent=/invalid|credentials/i.test(r.error.message)?"E-mail ou senha incorretos.":"Não foi possível entrar. Confira a internet e tente de novo."; bt.disabled=false; return; }
      await iniciarSessao();
    }catch(e){ msg.textContent="Não foi possível entrar. Confira a internet e tente de novo."; bt.disabled=false; }
  };
  setTimeout(function(){ em.focus(); },50);
}
function urlSite(){ return location.origin+location.pathname; }
function telaEsqueci(emailInicial){
  var card=telaBase();
  card.appendChild(h("p","margin:0;color:#5d6e7b;font-size:.95rem","Digite o seu e-mail. Enviaremos um link para você criar uma nova senha."));
  var f=h("form","display:flex;flex-direction:column;gap:12px"), em=h("input",INP), msg=h("p","margin:0;color:#c0392b;font-size:.9rem;min-height:1.2em");
  em.type="email"; em.placeholder="E-mail"; em.autocomplete="username"; em.required=true; em.value=emailInicial||""; em.setAttribute("aria-label","E-mail");
  var bt=h("button",BTN1,"Enviar link para nova senha"); bt.type="submit";
  f.appendChild(em); f.appendChild(bt); f.appendChild(msg); card.appendChild(f);
  var v=h("button","font:inherit;background:none;border:0;color:var(--accent,#003063);text-decoration:underline;cursor:pointer;padding:6px","Voltar para Entrar"); v.type="button"; v.onclick=function(){ telaLogin(); }; card.appendChild(v);
  f.onsubmit=async function(ev){
    ev.preventDefault(); bt.disabled=true; msg.style.color="#c0392b"; msg.textContent="";
    try{
      var r=await sb.auth.resetPasswordForEmail(em.value.trim(),{redirectTo:urlSite()});
      if(r.error){
        var m=r.error.message||"";
        msg.textContent=/rate|seconds|too many/i.test(m)?"Aguarde alguns minutos e tente de novo (limite de e-mails).":"Não foi possível enviar o e-mail agora. Peça ao responsável para redefinir a sua senha.";
        bt.disabled=false; return;
      }
      msg.style.color="#1c6b3c"; msg.textContent="Se este e-mail tem cadastro, o link foi enviado. Abra o e-mail (veja também o spam) e toque no link. Ele vale por pouco tempo.";
    }catch(e){ msg.textContent="Não foi possível enviar. Confira a internet e tente de novo."; bt.disabled=false; }
  };
  setTimeout(function(){ em.focus(); },50);
}
function telaNovaSenha(){
  var card=telaBase();
  card.appendChild(h("p","margin:0;color:#5d6e7b;font-size:.95rem","Crie a sua nova senha."));
  var f=h("form","display:flex;flex-direction:column;gap:12px"), s1=h("input",INP), s2=h("input",INP), msg=h("p","margin:0;color:#c0392b;font-size:.9rem;min-height:1.2em");
  s1.type="password"; s1.placeholder="Nova senha (mínimo 8 caracteres)"; s1.autocomplete="new-password"; s1.required=true; s1.minLength=8; s1.setAttribute("aria-label","Nova senha");
  s2.type="password"; s2.placeholder="Repita a nova senha"; s2.autocomplete="new-password"; s2.required=true; s2.setAttribute("aria-label","Repita a nova senha");
  var bt=h("button",BTN1,"Salvar nova senha"); bt.type="submit";
  [s1,s2,bt,msg].forEach(function(x){ f.appendChild(x); }); card.appendChild(f);
  f.onsubmit=async function(ev){
    ev.preventDefault(); msg.textContent="";
    if(s1.value.length<8){ msg.textContent="A senha precisa ter pelo menos 8 caracteres."; return; }
    if(s1.value!==s2.value){ msg.textContent="As duas senhas não são iguais."; return; }
    bt.disabled=true;
    try{
      var r=await sb.auth.updateUser({password:s1.value});
      if(r.error){ msg.textContent=/same|different/i.test(r.error.message||"")?"Use uma senha diferente da anterior.":/password/i.test(r.error.message||"")?"Senha fraca. Use letras, números e mais caracteres.":"Não foi possível salvar. Peça um novo link em Esqueci minha senha."; bt.disabled=false; return; }
      recuperando=false;
      try{ history.replaceState(null,"",urlSite()); }catch(e){}
      await iniciarSessao();
    }catch(e){ msg.textContent="Não foi possível salvar. Confira a internet e tente de novo."; bt.disabled=false; }
  };
  setTimeout(function(){ s1.focus(); },50);
}
function telaSemAcesso(email,msgInicial){
  var card=telaBase();
  card.appendChild(h("p","margin:0;color:#5d6e7b;font-size:.95rem","O usuário "+email+" ainda não tem acesso ao estoque. Digite o código de acesso do setor e clique em Liberar. Se você é a primeira pessoa a usar o sistema, deixe o código em branco."));
  var f=h("form","display:flex;flex-direction:column;gap:12px"), cd=h("input",INP), msg=h("p","margin:0;color:#c0392b;font-size:.9rem;min-height:1.2em",msgInicial||"");
  cd.type="text"; cd.placeholder="Código de acesso (vazio se for o primeiro acesso)"; cd.autocomplete="off"; cd.autocapitalize="characters"; cd.setAttribute("aria-label","Código de acesso");
  var bt=h("button",BTN1,"Liberar meu acesso"); bt.type="submit";
  f.appendChild(cd); f.appendChild(bt); f.appendChild(msg); card.appendChild(f);
  f.onsubmit=async function(ev){
    ev.preventDefault(); bt.disabled=true; msg.textContent="";
    try{ var res=await resgatar(cd.value); if(res==="editor"||res==="leitor"||res==="solicitante"){ await iniciarSessao(); return; } msg.textContent=msgCodigo(res); }
    catch(e){ msg.textContent="Não foi possível verificar o código. Confira a internet."; }
    bt.disabled=false;
  };
  var b=h("button",BTN,"Sair"); b.type="button"; b.onclick=async function(){ await sb.auth.signOut(); location.reload(); }; card.appendChild(b);
}
async function resgatar(codigo){
  var r=await sb.rpc("resgatar_convite",{p_codigo:codigo});
  if(r.error) throw r.error;
  return r.data;
}
function msgCodigo(res){
  if(res==="bloqueado") return "Muitas tentativas com código errado. Peça ao responsável para liberar o seu acesso.";
  return "Código de acesso incorreto. Confira com o responsável do setor.";
}
function telaCadastro(){
  var card=telaBase();
  card.appendChild(h("p","margin:0;color:#5d6e7b;font-size:.95rem","Crie o seu login. Se o sistema ainda não tem nenhum responsável, você será o primeiro editor e não precisa de código. Caso contrário, informe o código de acesso que o setor passou para você."));
  var f=h("form","display:flex;flex-direction:column;gap:12px"), nm=h("input",INP), em=h("input",INP), s1=h("input",INP), s2=h("input",INP), cd=h("input",INP), msg=h("p","margin:0;color:#c0392b;font-size:.9rem;min-height:1.2em");
  nm.type="text"; nm.placeholder="Seu nome completo"; nm.autocomplete="name"; nm.required=true; nm.minLength=3; nm.setAttribute("aria-label","Seu nome completo");
  em.type="email"; em.placeholder="E-mail"; em.autocomplete="username"; em.required=true; em.setAttribute("aria-label","E-mail");
  s1.type="password"; s1.placeholder="Crie uma senha (mínimo 8 caracteres)"; s1.autocomplete="new-password"; s1.required=true; s1.minLength=8; s1.setAttribute("aria-label","Senha");
  s2.type="password"; s2.placeholder="Repita a senha"; s2.autocomplete="new-password"; s2.required=true; s2.setAttribute("aria-label","Repita a senha");
  cd.type="text"; cd.placeholder="Código de acesso (vazio no primeiro acesso)"; cd.autocomplete="off"; cd.autocapitalize="characters"; cd.setAttribute("aria-label","Código de acesso");
  var bt=h("button",BTN1,"Criar meu login"); bt.type="submit";
  [nm,em,s1,s2,cd,bt,msg].forEach(function(x){ f.appendChild(x); }); card.appendChild(f);
  var v=h("button","font:inherit;background:none;border:0;color:var(--accent,#003063);text-decoration:underline;cursor:pointer;padding:6px","Já tenho login: voltar para Entrar"); v.type="button"; v.onclick=function(){ telaLogin(); }; card.appendChild(v);
  f.onsubmit=async function(ev){
    ev.preventDefault(); msg.style.color="#c0392b"; msg.textContent="";
    if(s1.value.length<8){ msg.textContent="A senha precisa ter pelo menos 8 caracteres."; return; }
    if(s1.value!==s2.value){ msg.textContent="As duas senhas não são iguais."; return; }
    if(!/^[^@\s]+@filadelfiacontabil\.com\.br$/i.test(em.value.trim())){ msg.textContent="Use seu e-mail da empresa (terminado em @filadelfiacontabil.com.br)."; return; }
    bt.disabled=true;
    try{
      var r=await sb.auth.signUp({email:em.value.trim(),password:s1.value,options:{data:{nome:nm.value.trim()}}});
      if(r.error){
        var m=r.error.message||"";
        msg.textContent=/Database error|dominio_nao_permitido/i.test(m)?"Só é possível criar conta com e-mail @filadelfiacontabil.com.br.":/registered|already/i.test(m)?"Este e-mail já tem cadastro. Volte e use Entrar.":/signups?.*(not allowed|disabled)/i.test(m)?"O cadastro de novos logins está desligado. Peça ao responsável.":/rate limit|too many|seconds/i.test(m)?"O sistema de e-mail do cadastro está no limite agora. Avise o responsável do setor; não é problema da sua internet.":/password/i.test(m)?"Senha fraca. Use pelo menos 8 caracteres, misturando letras e números.":"Não foi possível criar o login. Confira a internet e tente de novo.";
        bt.disabled=false; return;
      }
      if(!r.data||!r.data.session){
        msg.style.color="#b26a00"; msg.textContent="Enviamos um e-mail de confirmação para "+em.value.trim()+". Confirme, volte aqui, entre e informe o código de acesso.";
        bt.disabled=false; return;
      }
      usuario=r.data.session.user;
      var res=await resgatar(cd.value);
      if(res==="editor"||res==="leitor"||res==="solicitante"){ await iniciarSessao(); return; }
      telaSemAcesso(usuario.email,msgCodigo(res)+" Seu login foi criado: digite o código de novo abaixo.");
    }catch(e){ msg.textContent="Não foi possível concluir. Confira a internet e tente de novo."; bt.disabled=false; }
  };
  setTimeout(function(){ nm.focus(); },50);
}
function telaErro(t){
  var card=telaBase(); card.appendChild(h("p","margin:0;color:#c0392b;font-size:.95rem",t));
  var b=h("button",BTN1,"Tentar de novo"); b.type="button"; b.onclick=function(){ location.reload(); }; card.appendChild(b);
}

/* sugestões de melhoria */
var modal=null;
function fecharModal(){ if(modal){ modal.remove(); modal=null; } }
function abrirModal(titulo){
  fecharModal();
  modal=h("div","position:fixed;inset:0;z-index:90;background:rgba(0,48,99,.55);display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto;color:#14232e;"+FONTE);
  modal.onclick=function(e){ if(e.target===modal) fecharModal(); };
  var card=h("div","background:#fff;border-radius:14px;padding:22px;max-width:520px;width:100%;display:flex;flex-direction:column;gap:12px;box-sizing:border-box;max-height:92vh;overflow:auto");
  card.setAttribute("role","dialog"); card.setAttribute("aria-label",titulo);
  card.appendChild(h("h2","margin:0;font-size:1.2rem",titulo));
  modal.appendChild(card); document.body.appendChild(modal);
  return card;
}
var TIPOS={problema:"Problema",melhoria:"Melhoria",outro:"Outro"};
function telaSugestao(){
  var card=abrirModal("Sugerir melhoria");
  card.appendChild(h("p","margin:0;color:#5d6e7b;font-size:.95rem","Conte um problema que encontrou ou uma ideia para melhorar o estoque. O responsável vai ler."));
  var f=h("form","display:flex;flex-direction:column;gap:12px"), tp=h("select",INP), tx=h("textarea",INP), msg=h("p","margin:0;color:#c0392b;font-size:.9rem;min-height:1.2em");
  tp.setAttribute("aria-label","Tipo");
  Object.keys(TIPOS).forEach(function(k){ var o=h("option",null,k==="problema"?"Problema no site":k==="melhoria"?"Ideia de melhoria":"Outro assunto"); o.value=k; tp.appendChild(o); });
  tx.rows=5; tx.maxLength=2000; tx.required=true; tx.minLength=3; tx.placeholder="Descreva aqui (o que aconteceu, em qual tela, o que gostaria que fosse diferente)"; tx.setAttribute("aria-label","Descrição"); tx.style.resize="vertical";
  var bt=h("button",BTN1,"Enviar"); bt.type="submit";
  var ca=h("button",BTN,"Cancelar"); ca.type="button"; ca.onclick=fecharModal;
  [tp,tx,bt,ca,msg].forEach(function(x){ f.appendChild(x); }); card.appendChild(f);
  f.onsubmit=async function(ev){
    ev.preventDefault(); msg.style.color="#c0392b"; msg.textContent=""; bt.disabled=true;
    try{
      var r=await sb.from("sugestoes").insert({tipo:tp.value,texto:tx.value.trim(),email:usuario&&usuario.email});
      if(r.error){ msg.textContent="Não foi possível enviar agora. Tente de novo."; bt.disabled=false; return; }
      fecharModal(); aviso("Obrigado! Sua sugestão foi enviada.");
    }catch(e){ msg.textContent="Não foi possível enviar. Confira a internet."; bt.disabled=false; }
  };
  setTimeout(function(){ tx.focus(); },50);
}
async function telaSugestoes(){
  var card=abrirModal("Sugestões recebidas");
  var lista=h("div","display:flex;flex-direction:column;gap:10px"); card.appendChild(lista);
  var fe=h("button",BTN,"Fechar"); fe.type="button"; fe.onclick=fecharModal; card.appendChild(fe);
  async function carregar(){
    lista.textContent="Carregando...";
    var r=await sb.from("sugestoes").select("id,email,tipo,texto,status,criado_em").order("criado_em",{ascending:false});
    if(r.error){ lista.textContent="Não foi possível carregar as sugestões."; return; }
    lista.textContent="";
    if(!r.data.length){ lista.appendChild(h("p","margin:0;color:#5d6e7b","Nenhuma sugestão ainda.")); return; }
    r.data.forEach(function(x){
      var it=h("div","border:1px solid #dbe3ee;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:6px"+(x.status==="resolvida"?";opacity:.65":""));
      var d=new Date(x.criado_em);
      it.appendChild(h("div","font-size:.8rem;color:#5d6e7b",(TIPOS[x.tipo]||x.tipo)+" · "+(x.email||"")+" · "+d.toLocaleDateString("pt-BR")+" "+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")+(x.status==="resolvida"?" · resolvida":"")));
      it.appendChild(h("div","white-space:pre-wrap;word-break:break-word",x.texto));
      var ac=h("div","display:flex;gap:12px");
      function lk(t,fn){ var b=h("button","font:inherit;background:none;border:0;color:var(--accent,#003063);text-decoration:underline;cursor:pointer;padding:6px 2px",t); b.type="button"; b.onclick=fn; ac.appendChild(b); }
      lk(x.status==="resolvida"?"Reabrir":"Marcar como resolvida",async function(){ await sb.from("sugestoes").update({status:x.status==="resolvida"?"nova":"resolvida"}).eq("id",x.id); carregar(); });
      lk("Apagar",async function(){ if(confirm("Apagar esta sugestão?")){ await sb.from("sugestoes").delete().eq("id",x.id); carregar(); } });
      it.appendChild(ac); lista.appendChild(it);
    });
  }
  carregar();
}

function criarBarra(){
  if(barra) return;
  barra=h("div","max-width:1120px;margin:0 auto 28px;padding:12px 16px;color:#5d6e7b;font:13px/1.4 system-ui,sans-serif;display:flex;gap:6px 16px;align-items:center;flex-wrap:wrap;border-top:1px solid #dbe3ee"); barra.className="no-print";
  barraTxt=h("span"); barra.appendChild(barraTxt);
  function lk(t,fn){ var b=h("button","font:inherit;background:none;border:0;color:var(--accent,#003063);text-decoration:underline;cursor:pointer;padding:6px 2px",t); b.type="button"; b.onclick=fn; barra.appendChild(b); }
  lk("Sugerir melhoria",telaSugestao);
  if(papel==="editor") lk("Ver sugestões",telaSugestoes);
  if(papel!=="solicitante") lk("Backup",backup);
  if(papel==="editor") lk("Importar",importar);
  lk("Sair",async function(){ await sb.auth.signOut(); location.reload(); });
  document.body.appendChild(barra);
}
function atualizarBarra(){
  if(!barraTxt) return;
  barraTxt.textContent=(usuario&&usuario.email||"")+" · "+(papel==="editor"?"editor":papel==="solicitante"?"solicitante":"somente leitura")+(salvoEm?" · salvo às "+String(salvoEm.getHours()).padStart(2,"0")+":"+String(salvoEm.getMinutes()).padStart(2,"0"):"");
}
function baixarBlob(nome,blob){ var a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=nome; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },1000); }
function backup(){
  var d=new Date(), n="estoque-backup-"+d.getFullYear()+String(d.getMonth()+1).padStart(2,"0")+String(d.getDate()).padStart(2,"0")+".json";
  baixarBlob(n,new Blob([JSON.stringify({formato:"estoque-filadelfia",versao:1,colecoes:estado},null,1)],{type:"application/json"}));
}
function importar(){
  var i=document.createElement("input"); i.type="file"; i.accept=".json,application/json";
  i.onchange=function(){
    var f=i.files[0]; if(!f) return;
    f.text().then(async function(t){
      var d=JSON.parse(t); if(!d||!d.colecoes) throw new Error("Arquivo inválido.");
      var linhas=[]; Object.keys(d.colecoes).forEach(function(c){ Object.keys(d.colecoes[c]).forEach(function(id){ linhas.push({colecao:c,id:id,dados:d.colecoes[c][id]}); }); });
      if(!confirm("Adicionar ou atualizar "+linhas.length+" registros do arquivo? Registros com o mesmo código serão sobrescritos; os outros não mudam.")) return;
      for(var k=0;k<linhas.length;k+=200){
        var r=await sb.from("documentos").upsert(linhas.slice(k,k+200)); if(r.error) throw r.error;
      }
      await carregarTudo(); aviso("Importados "+linhas.length+" registros.");
    }).catch(function(e){ aviso("Não foi possível importar: "+(e&&e.message?e.message:"arquivo inválido")); });
  };
  i.click();
}

/* sessão */
async function iniciarSessao(){
  var s=await sb.auth.getSession(); var sess=s&&s.data&&s.data.session;
  if(recuperando && sess){ telaNovaSenha(); return; }
  if(!sess){ telaLogin(/error_code=|error=/.test(location.hash||"")?"O link expirou ou já foi usado. Use Esqueci minha senha para pedir outro.":""); return; }
  usuario=sess.user;
  var r=await sb.from("usuarios_estoque").select("papel").eq("user_id",usuario.id).maybeSingle();
  if(r.error){ telaErro("Não foi possível verificar o seu acesso. Confira a internet."); return; }
  if(!r.data){ telaSemAcesso(usuario.email); return; }
  papel=r.data.papel;
  try{ await carregarTudo(); }catch(e){ console.error(e); telaErro("Não foi possível carregar o estoque. Confira a internet."); return; }
  ouvir(); pronto0=true;
  if(overlay){ overlay.remove(); overlay=null; }
  criarBarra(); atualizarBarra(); resolverPronto();
}
sb.auth.onAuthStateChange(function(ev){ if(ev==="PASSWORD_RECOVERY") recuperando=true; if(ev==="SIGNED_OUT" && pronto0) location.reload(); });

window.claude={use:async function(n){
  if(n==="db"){ await pronto; return dbApi; }
  if(n==="user") return {can:async function(){ return papel==="editor"; }, papel:papel, pedirCancelamento:async function(col,id,motivo){ var r=await sb.rpc("solicitar_cancelamento",{p_colecao:col,p_id:id,p_motivo:motivo}); if(r.error){ var m=r.error.message||""; throw new Error(/ja_solicitado/.test(m)?"O cancelamento deste pedido já foi solicitado.":/status_nao_permite/.test(m)?"Este pedido não pode mais ser cancelado por aqui. Fale com as responsáveis.":/motivo_curto/.test(m)?"Explique o motivo do cancelamento.":"Não foi possível enviar. Confira a internet e tente de novo."); } await carregarTudo(); }, enviarFoto:async function(blob,produtoId){ var nome="p/"+String(produtoId).replace(/[^a-zA-Z0-9_-]/g,"")+"-"+Date.now()+".jpg"; var r=await sb.storage.from("produtos").upload(nome,blob,{contentType:"image/jpeg",upsert:true}); if(r.error) throw r.error; return sb.storage.from("produtos").getPublicUrl(nome).data.publicUrl; }, id:usuario&&usuario.id, email:usuario&&usuario.email, nome:(usuario&&usuario.user_metadata&&usuario.user_metadata.nome)||""};
  if(n==="downloads") return {save:async function(o){ baixarBlob(o.filename,o.data); }};
  return null;
}};
iniciarSessao().catch(function(e){ console.error(e); telaErro("Não foi possível abrir o estoque. Confira a internet."); });
})();
</script>
