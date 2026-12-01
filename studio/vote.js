/* InThisWorld studio settings vote. itwVote('vote', 'Structures', [[group,[settings...]],...]) */
function itwVote(boxId, studio, groups){
  var FORM='https://docs.google.com/forms/d/e/1FAIpQLSeQUi49AdTBRjetz5MDFQgMIkm9-vOMb_ARKwYEz41j_Nfiwg/formResponse';
  var E={email:'entry.904300305',source:'entry.2053726945',message:'entry.1759393763'};
  var box=document.getElementById(boxId), h='<form class="pform" id="'+boxId+'_f">';
  h+='<p class="hint">Mark the settings you want kept or dropped, and add any you would want. You don\'t have to answer every one.</p>';
  groups.forEach(function(g,gi){
    h+='<details class="pgrp"'+(gi<2?' open':'')+'><summary>'+g[0]+' <span class="cnt">('+g[1].length+')</span></summary><table class="ptab">';
    g[1].forEach(function(n,i){var id=boxId+'_'+gi+'_'+i;
      h+='<tr><td>'+n+'</td><td><label><input type="radio" name="'+id+'" value="keep" data-n="'+n+'"> Keep</label></td><td><label><input type="radio" name="'+id+'" value="drop" data-n="'+n+'"> Drop</label></td></tr>';});
    h+='</table><input type="text" class="addp" data-g="'+g[0]+'" placeholder="Add a setting to '+g[0]+'"></details>';
  });
  h+='<textarea class="vcom" rows="3" placeholder="Anything else about this studio?"></textarea>';
  h+='<input type="email" class="vmail" placeholder="Your email (optional, only to tell you when the studio opens)">';
  h+='<button type="submit" class="vsend">Send</button><p class="msg"></p></form>';
  box.innerHTML=h;
  var f=document.getElementById(boxId+'_f'), msg=f.querySelector('.msg'), btn=f.querySelector('.vsend');
  function c(s){return (s||'').replace(/\|/g,'/').replace(/\s+/g,' ').trim();}
  f.addEventListener('submit',function(ev){
    ev.preventDefault();
    var k=[],d=[],a=[];
    f.querySelectorAll('input[type=radio]:checked').forEach(function(r){(r.value==='keep'?k:d).push(r.dataset.n);});
    f.querySelectorAll('.addp').forEach(function(t){if(c(t.value))a.push(t.dataset.g+': '+c(t.value));});
    var com=c(f.querySelector('.vcom').value), mail=c(f.querySelector('.vmail').value);
    if(!k.length&&!d.length&&!a.length&&!com){msg.textContent='Mark or type something first.';return;}
    var packed='VOTE|studio:'+studio+'|keep:'+k.join(', ')+'|drop:'+d.join(', ')+'|add:'+a.join('; ')+'|comment:'+com+'|'+new Date().toISOString();
    var fd=new FormData(); fd.append(E.email,mail); fd.append(E.source,'InThisWorld'); fd.append(E.message,packed);
    btn.disabled=true; msg.textContent='Sending...';
    fetch(FORM,{method:'POST',mode:'no-cors',body:fd}).then(function(){msg.textContent='Thanks! Your answers were sent.';f.reset();})
      .catch(function(){msg.textContent='Sorry, that did not send. Please try again.';}).then(function(){btn.disabled=false;});
  });
}
