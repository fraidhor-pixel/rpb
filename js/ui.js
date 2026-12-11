export class UI{
  constructor(app){this.app=app;}
  screen(id){document.querySelectorAll('.screen').forEach(x=>x.classList.remove('active'));document.getElementById(id).classList.add('active');}
  button(label,action,cls='btn'){return `<button class="${cls}" data-action="${action}">${label}</button>`;}
  esc(s){return String(s).replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
  bind(root=this.app){root.querySelectorAll('[data-action]').forEach(b=>b.onclick=e=>this.handle(e.currentTarget.dataset.action,e));}
  handle(action,e){this.app.handlers?.[action]?.(e);}
}
