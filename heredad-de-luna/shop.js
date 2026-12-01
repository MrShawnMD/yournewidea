/* Heredad de Luna: age gate + cart, shared by the home page and both product pages.
   PLACEHOLDER prices: replace with the client's real ones. */
(function(){
  const P={blanco:{name:'Blanco',price:65,img:'img/blanco-bottle.webp',url:'blanco.html'},
           anejo:{name:'Añejo',price:95,img:'img/anejo-bottle.webp',url:'anejo.html'}};
  const SHIP_FREE_AT=150, SHIP=15;
  const STATES="Alabama,Alaska,Arizona,Arkansas,California,Colorado,Connecticut,Delaware,District of Columbia,Florida,Georgia,Hawaii,Idaho,Illinois,Indiana,Iowa,Kansas,Kentucky,Louisiana,Maine,Maryland,Massachusetts,Michigan,Minnesota,Mississippi,Missouri,Montana,Nebraska,Nevada,New Hampshire,New Jersey,New Mexico,New York,North Carolina,North Dakota,Ohio,Oklahoma,Oregon,Pennsylvania,Rhode Island,South Carolina,South Dakota,Tennessee,Texas,Utah,Vermont,Virginia,Washington,West Virginia,Wisconsin,Wyoming".split(',');
  const $=id=>document.getElementById(id), money=n=>'$'+n.toFixed(2);
  window.HDL={P,money};

  /* age gate */
  const g=$('gate');
  if(g){let ok=false;try{ok=localStorage.getItem('hdl21')==='1'}catch(e){}
    if(ok)g.hidden=true;else $('yes').focus();
    $('yes').onclick=()=>{try{localStorage.setItem('hdl21','1')}catch(e){}g.hidden=true};
    $('nope').onclick=()=>{$('gmsg').textContent="Sorry, you need to be 21 or older to enter."};}

  /* cart drawer markup */
  document.body.insertAdjacentHTML('beforeend',`
<button class="cartbtn" id="cartbtn" type="button" hidden>Cart <b id="count">0</b></button>
<div class="scrim" id="scrim" hidden></div>
<aside class="drawer" id="drawer" hidden role="dialog" aria-modal="true" aria-labelledby="carttitle">
  <header><h2 id="carttitle">Your cart</h2><button class="x" id="close" type="button" aria-label="Close cart">×</button></header>
  <div class="items" id="items"></div>
  <div class="foot" id="cartfoot">
    <div class="row"><span>Subtotal</span><span id="sub"></span></div>
    <div class="row"><span>Shipping</span><span id="ship"></span></div>
    <div class="row tot"><span>Total</span><span id="tot"></span></div>
    <label for="state">Ship to</label>
    <select id="state"><option value="">Choose your state</option>${STATES.map(s=>`<option>${s}</option>`).join('')}</select>
    <label class="ok21"><input type="checkbox" id="is21"> I'm 21 or older and understand an adult must sign for this delivery.</label>
    <button class="checkout" id="checkout" type="button" disabled>Check out</button>
    <p class="status" id="status" aria-live="polite"></p>
    <p class="fine">Tax is added at checkout. Some states don't allow spirits to be shipped to a home. If yours is one, we'll tell you before you pay.</p>
  </div>
</aside>`);

  let cart={};try{cart=JSON.parse(localStorage.getItem('hdlcart')||'{}')}catch(e){}
  const save=()=>{try{localStorage.setItem('hdlcart',JSON.stringify(cart))}catch(e){}};

  /* any [data-id] block with an output, +/- buttons and .add button becomes a buy box */
  document.querySelectorAll('[data-id]').forEach(box=>{
    const id=box.dataset.id; if(!P[id])return;
    const out=box.querySelector('output'),msg=box.querySelector('.added');
    box.querySelectorAll('[data-price]').forEach(el=>el.textContent=money(P[id].price));
    box.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{out.value=out.textContent=Math.max(1,Math.min(12,+out.textContent+ +b.dataset.step))});
    const add=box.querySelector('.add'); if(add)add.onclick=()=>{const q=+(out?out.textContent:1);cart[id]=(cart[id]||0)+q;save();render();
      if(msg){msg.textContent=`Added ${q} ${P[id].name} to your cart.`;setTimeout(()=>msg.textContent='',3500)}};
  });

  function totals(){let sub=0,n=0;for(const k in cart){if(!P[k])continue;sub+=P[k].price*cart[k];n+=cart[k]}return{sub,ship:sub===0||sub>=SHIP_FREE_AT?0:SHIP,n}}
  function render(){const t=totals();$('count').textContent=t.n;$('cartbtn').hidden=t.n===0;
    const ids=Object.keys(cart).filter(k=>P[k]&&cart[k]>0);
    $('items').innerHTML=ids.length?ids.map(k=>`<div class="line"><img src="${P[k].img}" alt=""><div><div class="n"><a href="${P[k].url}" style="text-decoration:none">${P[k].name}</a></div><div class="q"><button type="button" data-k="${k}" data-d="-1" aria-label="One fewer ${P[k].name}">−</button>${cart[k]}<button type="button" data-k="${k}" data-d="1" aria-label="One more ${P[k].name}">+</button><button class="rm" type="button" data-rm="${k}">Remove</button></div></div><div>${money(P[k].price*cart[k])}</div></div>`).join(''):'<p class="empty">Your cart is empty.</p>';
    $('cartfoot').style.display=ids.length?'':'none';
    $('sub').textContent=money(t.sub);$('ship').textContent=t.ship?money(t.ship):'Free';$('tot').textContent=money(t.sub+t.ship);
    $('items').querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{const k=b.dataset.k;cart[k]=Math.max(0,cart[k]+ +b.dataset.d);if(!cart[k])delete cart[k];save();render()});
    $('items').querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{delete cart[b.dataset.rm];save();render()});
    check()}
  function check(){$('checkout').disabled=!($('state').value&&$('is21').checked)}
  $('state').onchange=check;$('is21').onchange=check;
  let lastFocus;
  window.HDL.openCart=()=>{lastFocus=document.activeElement;$('drawer').hidden=$('scrim').hidden=false;$('close').focus()};
  const close=()=>{$('drawer').hidden=$('scrim').hidden=true;lastFocus&&lastFocus.focus()};
  $('cartbtn').onclick=window.HDL.openCart;$('close').onclick=close;$('scrim').onclick=close;
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('drawer').hidden)close()});
  $('checkout').onclick=()=>{$('status').textContent="Checkout isn't connected yet. Once the licensed retailer is set up, this button takes you to secure payment."};
  render();
})();
