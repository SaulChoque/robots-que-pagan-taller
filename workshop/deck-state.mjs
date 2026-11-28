export class DeckController {
 constructor(slides,now=Date.now){this.slides=slides;this.now=now;this.state={index:0,playing:false,auto:false,elapsedMs:0,slideElapsedMs:0,startedAt:null,revision:0};this.last=now();}
 tick(){const now=this.now(),dt=Math.max(0,now-this.last);this.last=now;
 if(this.state.playing){this.state.elapsedMs+=dt;this.state.slideElapsedMs+=dt;
 if(this.state.auto){while(this.state.slideElapsedMs>=this.duration()){
 if(this.state.index===this.slides.length-1){this.state.elapsedMs-=this.state.slideElapsedMs-this.duration();this.state.slideElapsedMs=this.duration();this.state.playing=false;break;}
 this.state.slideElapsedMs-=this.duration();this.state.index++;this.state.revision++;}}}
 return this.snapshot();}
 duration(){return this.slides[this.state.index].seconds*1000;}
 snapshot(){return {...this.state,serverNow:this.last,slideAt:this.last-this.state.slideElapsedMs,totalSlides:this.slides.length,totalPlannedMs:this.slides.reduce((n,s)=>n+s.seconds*1000,0)};}
 command(b){this.tick();let s=this.state;
 if(b.action==='reset'){s.index=0;s.elapsedMs=0;s.slideElapsedMs=0;s.playing=false;s.auto=false;s.startedAt=null;}
 if(b.action==='play'||b.action==='pause'||b.action==='togglePlay'){s.playing=b.action==='play'?true:b.action==='pause'?false:!s.playing;if(s.playing&&!s.startedAt)s.startedAt=this.last;}
 if(typeof b.auto==='boolean')s.auto=b.auto;
 if(b.action==='toggleAuto')s.auto=!s.auto;
 if(Number.isInteger(b.index)){s.index=Math.max(0,Math.min(this.slides.length-1,b.index));s.slideElapsedMs=0;}
 if(Number.isFinite(b.seekMs))s.slideElapsedMs=Math.max(0,Math.min(this.duration(),b.seekMs));
 if(b.start){s.startedAt=this.last;s.elapsedMs=0;s.slideElapsedMs=0;s.playing=true;}
 s.revision++;return this.snapshot();}
}
