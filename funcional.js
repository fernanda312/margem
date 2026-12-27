/* Fecho funcional MARGEM (design aprovado intacto): conta real Supabase com
   fallback local, pedido ligado a site_orders, chat só após login e admin
   protegido só para a conta da proprietária. */
(function(){
var _openAccount=openAccount,_logout=logout;
login=async function(){
  var name=$('aName').value.trim(),email=$('aEmail').value.trim().toLowerCase(),pass=$('aPass').value;
  if(name.length<2||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||pass.length<6)return toast('Preencha nome, e-mail válido e palavra-passe (mín. 6).');
  await sbAuth(name,email,pass);
  user={name:name,email:email};localStorage.setItem('margem_user',JSON.stringify(user));refreshAcc();closeSheet();
  toast('Bem-vindo, '+name.split(' ')[0]+'.');
  if(pending){var f=pending;pending=null;f();}
};
logout=function(){sbSair();_logout();};
openAccount=function(msg){_openAccount(msg);
  if(user){var b=document.createElement('button');b.className='btn ghost';b.textContent='Chat com o atelier';b.onclick=function(){openChat()};
    var card=$('card');card.appendChild(b);}};
window.openChat=async function(){
  if(!user){pending=function(){openChat()};openAccount('Entre ou crie conta para falar no chat.');return;}
  openSheet('<button class="x2" onclick="closeSheet()">×</button><h3>Chat</h3><p class="mut">Fale com o atelier. Respondemos em horário de trabalho.</p>'
    +'<div id="chatHist" style="margin:16px 0"></div>'
    +'<label>Mensagem</label><textarea id="chatTexto" rows="3" placeholder="Escreva a sua mensagem"></textarea>'
    +'<button class="btn" onclick="sendChat()">Enviar<span class="arr">→</span></button>');
  var rows=await sbChatLoad(),h=$('chatHist');
  if(h)h.innerHTML=rows.length?rows.map(function(r){return '<div class="rec"><b>'+(r.sender==='admin'?'MARGEM':'Você')+'</b><br>'+String(r.message).replace(/</g,'&lt;')+'</div>'}).join(''):'<p class="mut">Sem mensagens ainda.</p>';
};
window.sendChat=async function(){
  var t=$('chatTexto').value.trim();if(!t)return toast('Escreva a mensagem.');
  await sbChatSend(t,user.email);toast('Mensagem enviada.');openChat();
};
submitOrder=async function(id){
  if(!user){pending=function(){orderForm(id)};openAccount('Entre ou crie conta para fazer o pedido.');return;}
  var s=services.find(function(x){return x.id===id}),place=$('oPlace').value.trim(),phone=$('oPhone').value.trim(),note=$('oNote').value.trim();
  if(place.length<3||phone.replace(/\D/g,'').length<9)return toast('Indique o local e um telefone válido.');
  var r=await sbOrder({prefix:'MAR',name:user.name,email:user.email,phone:phone,address:place,pay:'M-Pesa',
    items:[{id:s.id,name:s.name,price:s.price,unit:s.unit}],total:s.price,notes:place+(note?' — '+note:'')});
  pushRecord({code:r.code,service:s.name,price:s.price,name:user.name,email:user.email,phone:phone,note:place+' — '+note,date:new Date().toLocaleDateString('pt-MZ'),status:'Recebido'});
  openSheet('<h3>Pedido recebido</h3><p class="mut">Obrigado, '+user.name.split(' ')[0]+'. O atelier entra em contacto em 1 dia útil.</p>'
    +'<div class="rec"><b>'+s.name+'</b> — '+fmt(s.price)+'<br><span>'+r.code+' · Recebido</span></div>'
    +'<button class="btn" onclick="openAccount()">Ver a minha conta<span class="arr">→</span></button>'
    +'<button class="btn ghost" onclick="openChat()">Chat com o atelier</button>');
};
openAdmin=function(){
  openSheet('<button class="x2" onclick="closeSheet()">×</button><h3>Área da equipa</h3><p class="mut">Acesso protegido da proprietária.</p>'
    +'<label>E-mail</label><input id="admEmail" type="email" autocomplete="email" placeholder="E-mail da proprietária">'
    +'<label>Palavra-passe</label><input id="admCode" type="password" autocomplete="current-password" placeholder="••••••••">'
    +'<button class="btn" onclick="adminIn()">Entrar<span class="arr">→</span></button>');
};
adminIn=async function(){
  var email=$('admEmail').value.trim().toLowerCase(),pass=$('admCode').value;
  if(email!==ADMIN_EMAIL)return toast('Acesso só para a proprietária.');
  var ok=await sbAuth('Admin',email,pass);
  if(!ok||!sbLogado())return toast('Não foi possível entrar. Confirme a palavra-passe.');
  var a=records(),remotos=[];
  try{remotos=await api('/rest/v1/site_orders?site=eq.'+SITE+'&select=order_number,customer_name,email,phone,total,status,notes,created_at&order=created_at.desc&limit=50','GET',null,sbToken())||[];}catch(e){}
  openSheet('<button class="x2" onclick="closeSheet()">×</button><h3>Pedidos recebidos</h3>'
    +'<p class="mut">'+remotos.length+' no Supabase · '+a.length+' neste aparelho · '+sbFila().length+' por sincronizar.</p>'
    +(remotos.length?remotos.map(function(r){return '<div class="rec"><b>'+r.order_number+'</b> — '+fmt(r.total||0)+'<br>'+(r.customer_name||'')+' · '+(r.email||'')+' · '+(r.phone||'')+'<br><span>'+r.status+'</span><br>'+String(r.notes||'').replace(/</g,'&lt;')+'</div>'}).join(''):'')
    +(a.length?a.map(function(r){return '<div class="rec"><b>'+r.service+'</b> — '+fmt(r.price)+'<br>'+r.name+' · '+r.email+' · '+r.phone+'<br><span>'+r.code+' · '+r.date+' · '+r.status+'</span><br>'+String(r.note||'').replace(/</g,'&lt;')+'</div>'}).join(''):'<p class="mut">Sem pedidos neste aparelho.</p>')
    +'<button class="btn ghost" onclick="sbSair();closeSheet()">Sair da área da equipa</button>');
};
})();
