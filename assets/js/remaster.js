// Le Cours · lighting is cosmetic, driven by the existing scene clocks.
const Lumiere = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const hues = ['#8de1ff','#b5ed96','#ffc681','#ceb1ff','#ff8b43','#ffe29c'];
  const tau = Math.PI*2;
  function halo(c,x,y,r,color,opacity) {
    c.save();
    c.globalAlpha *= opacity;
    const glow=c.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,color);glow.addColorStop(1,color+'00');
    c.fillStyle=glow;c.fillRect(x-r,y-r,r*2,r*2);
    c.restore();
  }
  function glint(c,x,y,r) {
    c.beginPath(); c.moveTo(x-r,y); c.lineTo(x-r*.16,y-r*.16);
    c.lineTo(x,y-r*1.4);c.lineTo(x+r*.16,y-r*.16);c.lineTo(x+r,y);
    c.lineTo(x+r*.16,y+r*.16);c.lineTo(x,y+r*1.4);c.lineTo(x-r*.16,y+r*.16);c.fill();
  }
  function atlas(c,t) {
    c.save(); c.globalCompositeOperation='screen';
    // Open water, away from the pins and their labels.
    for(let i=0;i<36;i++){
      const x=i%2?439+(i*17)%54:3+i*19%44;
      const y=127+(i*67)%578;
      const f=(t*.32+i*.387)%1;
      c.globalAlpha=.55*Math.sin(f*Math.PI)**2;c.strokeStyle='#c3f9ff';c.lineWidth=1.25;
      c.beginPath();c.ellipse(x,y,3+13*f,1+f*2,0,.18,2.72);c.stroke();
    }
    for(const [x,y,r,id] of [[143,142,44,0],[359,122,60,1],[364,315,47,2],[138,428,54,3],[105,545,61,4],[355,587,50,5]]){
      c.globalAlpha=1;halo(c,x,y,r,hues[id],.12+.08*Math.sin(t*1.8+id));
      c.fillStyle=hues[id];
      for(let i=0;i<7;i++){
        const a=(t*(id===4?.44:.23)+i*.378)%1;
        c.globalAlpha=Math.sin(a*Math.PI)*.84;
        const px=x+Math.sin(14*i+a*3)*r*.58,py=y-a*r*.81;
        if(id===1){c.beginPath();c.ellipse(px,py,3.6,1.5,i+a*4,0,tau);c.fill()}
        else glint(c,px,py,1.4+i%3);
      }
    }
    c.restore();
  }
  function cooking(c,id,sec,x,y) {
    if(reduce.matches)return;
    c.save();
    const hot=/boil|[Ss]immer|[Ss]tir|heat|ladle|grill|sear|baste|rest|bake|twirl|addPasta|skim|[Tt]ransfer/.test(id);
    if(hot){
      c.globalCompositeOperation='screen';
      halo(c,x,y,44,'#ffae50',.16+.035*Math.sin(sec*10));
      for(let i=0;i<4;i++){
        const phase=(sec*.44+i*.25)%1;
        c.lineWidth=1+phase*3;c.lineCap='round';c.globalAlpha=.37*Math.sin(phase*Math.PI);
        c.strokeStyle='#ffefd8';
        const px=x-18+i*12+Math.sin(sec*2.1+i)*5,py=y-5-phase*48;
        c.beginPath();c.moveTo(px,py);c.bezierCurveTo(px-9,py-10,px+11,py-14,px+1,py-24);c.stroke();
      }
    }
    c.restore();
  }
  function companion(button,id,stage){
    button.dataset.rank=stage;
    const frame=button.querySelector('.familiar');
    const sprite=SPIRIT_SHEETS[id];
    const sheet=stage ? '' : sprite.src;
    if(button.dataset.sheet===sheet)return;
    button.dataset.sheet=sheet;
    frame.classList.remove('loaded');
    frame.style.backgroundImage='none';
    if(stage)return;
    const image=new Image();
    image.onload=()=>{
      if(button.dataset.sheet!==sprite.src)return;
      frame.style.backgroundImage='url("'+sprite.src+'")';
      frame.style.setProperty('--period',sprite.period+'s');
      frame.classList.add('loaded');
    };
    image.src=sprite.src;
  }
  function decorate(){
    for(const [id,count] of [['view-title',22],['result-plating',8]]){
      const root=document.getElementById(id);
      const layer=document.createElement('div');
      layer.className='light-dust';layer.setAttribute('aria-hidden','true');
      for(let i=0;i<count;i++){
        const mote=document.createElement('i');
        mote.style.cssText='left:'+(3+i*37%94)+'%;top:'+(6+i*19%89)+'%;animation-delay:-'+(i*1.73%9)+'s;animation-duration:'+(5+i%6)+'s';
        layer.append(mote);
      }
      root.append(layer);
    }
  }
  return {atlas,cooking,companion,decorate};
})();
