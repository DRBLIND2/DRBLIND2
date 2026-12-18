(() => {
  const canvas = document.getElementById('portrait');
  const ctx = canvas.getContext('2d', { alpha: false });
  const img = new Image();
  img.src = './photo.jpg';

  // Dark pixels use denser glyphs. Glyph colour is sampled from the original image.
  const ramp = '  .,:;irsXA253hMHGS#9B&@';
  let width=0,height=0,dpr=1,cols=0,rows=0,cellW=6,cellH=9;
  let pixels=null, buffer=null, bufferCtx=null, frame=0;
  const pointer={x:-10,y:-10,until:0};

  function resize(){
    dpr=Math.min(window.devicePixelRatio||1,1.35);
    width=Math.round(innerWidth*dpr);
    height=Math.round(innerHeight*dpr);
    canvas.width=width; canvas.height=height;
    if(img.complete && img.naturalWidth) prepare();
  }

  function prepare(){
    const mobile=innerWidth<700;
    cellW=(mobile?5.0:6.3)*dpr;
    cellH=(mobile?7.4:9.2)*dpr;
    cols=Math.max(1,Math.floor(width/cellW));
    rows=Math.max(1,Math.floor(height/cellH));

    buffer=document.createElement('canvas');
    buffer.width=cols; buffer.height=rows;
    bufferCtx=buffer.getContext('2d',{willReadFrequently:true});
    bufferCtx.fillStyle='#000';
    bufferCtx.fillRect(0,0,cols,rows);

    // Keep the full photo and enlarge it to use the available portrait area.
    // This trims some empty sky/outer garden while keeping both people together.
    const sx=img.naturalWidth*0.08;
    const sy=img.naturalHeight*0.12;
    const sw=img.naturalWidth*0.84;
    const sh=img.naturalHeight*0.82;
    const scale=Math.max(cols/sw,rows/sh);
    const dw=sw*scale, dh=sh*scale;
    const dx=(cols-dw)/2, dy=(rows-dh)/2;
    bufferCtx.drawImage(img,sx,sy,sw,sh,dx,dy,dw,dh);
    pixels=bufferCtx.getImageData(0,0,cols,rows).data;
  }

  // Lift shadow values without applying a colour tint: RGB hue relationships remain.
  function lift(c){
    return Math.min(255,Math.round(255*Math.pow(c/255,0.72)*1.06));
  }

  function render(){
    if(!pixels){ requestAnimationFrame(render); return; }
    ctx.fillStyle='#000';
    ctx.fillRect(0,0,width,height);
    ctx.font=`${Math.max(7,cellH*.94)}px "Courier New",monospace`;
    ctx.textBaseline='top';

    const active=performance.now()<pointer.until;
    for(let y=0;y<rows;y++){
      for(let x=0;x<cols;x++){
        const i=(y*cols+x)*4;
        const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
        const lum=(0.2126*r+0.7152*g+0.0722*b)/255;

        // A broad tonal range makes faces and clothing readable.
        const tone=Math.max(0,Math.min(1,(lum-0.035)/0.92));
        const idx=Math.max(0,Math.min(ramp.length-1,
          Math.round((1-tone)*(ramp.length-1))));
        const glyph=ramp[idx];
        if(glyph===' ') continue;

        let rr=lift(r),gg=lift(g),bb=lift(b);
        const px=x/cols,py=y/rows;
        const distance=Math.hypot(px-pointer.x,py-pointer.y);
        const ripple=active?Math.max(0,1-distance/0.22):0;
        const offset=Math.sin(distance*65-frame*.12)*ripple*1.1*dpr;
        const sway=Math.sin(frame*.018+y*.07)*.10*dpr;

        ctx.fillStyle=`rgb(${rr},${gg},${bb})`;
        ctx.globalAlpha=0.98;
        ctx.fillText(glyph,x*cellW+sway+offset,y*cellH);
      }
    }
    ctx.globalAlpha=1;
    frame++;
    requestAnimationFrame(render);
  }

  function move(e){
    const rect=canvas.getBoundingClientRect();
    pointer.x=(e.clientX-rect.left)/rect.width;
    pointer.y=(e.clientY-rect.top)/rect.height;
    pointer.until=performance.now()+1100;
  }

  img.onload=()=>{resize();};
  img.onerror=()=>{ctx.fillStyle='#fff';ctx.font='16px sans-serif';ctx.fillText('Photo not found: check photo.jpg',20,40);};
  window.addEventListener('resize',resize,{passive:true});
  canvas.addEventListener('pointermove',move,{passive:true});
  canvas.addEventListener('pointerdown',move,{passive:true});
  resize();
  requestAnimationFrame(render);
})();
