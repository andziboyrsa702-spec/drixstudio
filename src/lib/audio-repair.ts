// Square-root Hann analysis/synthesis, 75% overlap. Negative starts pad the
// selection boundary so that even a single short frame can be reconstructed.
const N = 2048;
const windowFn = Float64Array.from({length:N},(_,i)=>Math.sin(Math.PI*i/N));
const cos = Float64Array.from({length:N},(_,i)=>Math.cos(2*Math.PI*i/N));
const sin = Float64Array.from({length:N},(_,i)=>Math.sin(2*Math.PI*i/N));

function fft(re:Float64Array, im:Float64Array, inverse=false) {
  for (let i=1,j=0;i<N;i++) {
    let bit=N>>1;
    while(j&bit) {j^=bit; bit>>=1;}
    j^=bit;
    if(i<j) {
      [re[i],re[j]]=[re[j],re[i]];
      [im[i],im[j]]=[im[j],im[i]];
    }
  }
  for(let size=2;size<=N;size*=2) {
    const half=size/2;
    for(let i=0;i<N;i+=size) for(let j=0;j<half;j++) {
      const a=i+j,b=a+half,k=j*N/size;
      const c=cos[k],s=inverse?sin[k]:-sin[k];
      const r=c*re[b]-s*im[b],v=c*im[b]+s*re[b];
      re[b]=re[a]-r; im[b]=im[a]-v;
      re[a]+=r; im[a]+=v;
    }
  }
}

export type Band = {low:number; high:number; db:number};
export function attenuate(input:Float32Array,rate:number,band:Band) {
  if (!(rate>0 && band.low>=0 && band.high>band.low && band.high<=rate/2 && band.db<=0 && band.db>=-96)) throw Error("Invalid frequency selection");
  const output=new Float32Array(input.length);
  const re=new Float64Array(N),im=new Float64Array(N);
  const gain=10**(band.db/20);
  const first=Math.round(band.low*N/rate),last=Math.round(band.high*N/rate);
  for(let start=-3*N/4;start<input.length;start+=N/4) {
    im.fill(0);
    for(let i=0;i<N;i++) re[i]=(input[start+i]??0)*windowFn[i];
    fft(re,im);
    for(let k=first;k<=last;k++) {
      re[k]*=gain; im[k]*=gain;
      if(k && k<N/2) {re[N-k]*=gain; im[N-k]*=gain;}
    }
    fft(re,im,true);
    for(let i=Math.max(0,-start);i<Math.min(N,input.length-start);i++)
      output[start+i]+=re[i]*windowFn[i]/(2*N);
  }
  const edge=Math.min(Math.round(rate*.005),Math.floor(input.length/4));
  for(let i=0;i<edge;i++) {
    for(const k of [i,input.length-1-i]) output[k]=input[k]+(output[k]-input[k])*i/edge;
  }
  return output;
}

export function spectrogram(channels:Float32Array[],width=480,height=160) {
  const pixels=new Uint8Array(width*height);
  const re=new Float64Array(N),im=new Float64Array(N);
  for(let x=0;x<width;x++) {
    const start=Math.floor(channels[0].length*x/width)-N/2;
    for(const channel of channels) {
      im.fill(0);
      for(let i=0;i<N;i++) re[i]=(channel[start+i]??0)*windowFn[i];
      fft(re,im);
      for(let k=0;k<=N/2;k++) {
        const y=Math.min(height-1,Math.floor(Math.sqrt(k*2/N)*height));
        const index=(height-1-y)*width+x;
        const level=20*Math.log10(Math.hypot(re[k],im[k])*4/N+1e-8);
        pixels[index]=Math.max(pixels[index],Math.min(255,Math.round(255*(1+level/90))));
      }
    }
  }
  return pixels;
}

export function repairOverloads(input:Float32Array,rate:number) {
  const out=input.slice();
  for(let i=0;i<input.length;) {
    if(Math.abs(input[i])<.999) {i++;continue;}
    const a=i-1;
    while(i<input.length && Math.abs(input[i])>=.999) i++;
    if(a<1 || i>=input.length-1 || i-a>rate*.002) continue;
    const slopeA=(input[a]-input[a-1])*(i-a),slopeB=(input[i+1]-input[i])*(i-a);
    for(let j=a+1;j<i;j++) {
      const t=(j-a)/(i-a),u=1-t;
      out[j]=Math.max(-1.5,Math.min(1.5,u*u*((1+2*t)*input[a]+t*slopeA)+t*t*((1+2*u)*input[i]-u*slopeB)));
    }
  }
  return out;
}

export function onsets(channels:Float32Array[],rate:number) {
  const hop=Math.max(1,Math.round(rate*.01)), times:number[]=[];
  let baseline=0;
  for(let i=0;i<channels[0].length;i+=hop) {
    let energy=0;
    for(const channel of channels)
      for(let j=i;j<Math.min(i+hop,channel.length);j++) energy+=channel[j]**2;
    const rms=Math.sqrt(energy/(hop*channels.length));
    if(rms>Math.max(.02,baseline*2.5) && i/rate-(times.at(-1)??-1)>.08) times.push(i/rate);
    baseline=.75*baseline+.25*rms;
  }
  return times;
}

// Waveform-similarity overlap-add. One offset per grain keeps the stereo
// image coherent. Search around the absolute time map to avoid drift.
export function stretchRegion(channels:Float32Array[],rate:number,ratio:number) {
  if(!(ratio>=.5 && ratio<=2)) throw Error("Stretch must be between 50% and 200%.");
  const n=channels[0].length, size=Math.round(n*ratio);
  const hop=Math.round(.02*rate),search=Math.round(rate*.007);
  if(Math.min(n,size)<hop*3) throw Error("Select a longer region for stretching.");
  if(ratio===1) return channels.map(c=>c.slice());
  const output=channels.map(c=>{
    const result=new Float32Array(size);
    result.set(c.subarray(0,hop*2));
    return result;
  });
  const stride=Math.max(1,Math.floor(rate/8000));
  for(let dest=hop;dest<size-hop;dest+=hop) {
    const length=Math.min(hop*2,size-dest);
    const center=Math.min(n-length,Math.round(dest/ratio));
    let best=center,score=-Infinity;
    const last=dest+length===size;
    if(last) best=n-length;
    else for(let src=Math.max(0,center-search);src<=Math.min(n-length,center+search);src+=stride) {
      let dot=0,power=1e-12;
      for(let ch=0;ch<channels.length;ch++) {
        const a=channels[ch],b=output[ch];
        for(let i=0;i<hop;i+=stride) {
          const x=a[src+i],y=b[dest+i];
          dot+=x*y;power+=x*x+y*y;
        }
      }
      const match=2*dot/power-.02*Math.abs(src-center)/search;
      if(match>score) {score=match;best=src;}
    }
    for(let i=0;i<length;i++) {
      const w=i<hop ? .5-.5*Math.cos(Math.PI*i/hop) : 1;
      for(let ch=0;ch<channels.length;ch++) {
        const result=output[ch];
        result[dest+i]=result[dest+i]*(1-w)+channels[ch][best+i]*w;
      }
    }
  }
  return output;
}

// Normalized autocorrelation on short windows. Report only confident
// monophonic estimates, not a pitch judgement on a complete mix.
export function voiceContour(input:Float32Array,rate:number) {
  const step=Math.max(1,Math.floor(rate/8000)),sr=rate/step;
  const window=Math.round(.04*sr),stride=Math.max(Math.round(.05*rate),Math.ceil(input.length/400));
  const result:Array<{time:number;hz:number}>=[];
  for(let start=0;start+step*window<=input.length;start+=stride) {
    let best=.7,lag=0;
    for(let k=Math.ceil(sr/600);k<=Math.floor(sr/70);k++) {
      let dot=0,power=0;
      for(let i=0;i<window-k;i++) {
        const a=input[start+i*step],b=input[start+(i+k)*step];
        dot+=a*b;power+=a*a+b*b;
      }
      const score=power>.001?2*dot/power-.025*k/sr*70:0;
      if(score>best){best=score;lag=k;}
    }
    if(lag)result.push({time:start/rate,hz:sr/lag});
  }
  return result;
}

// Independent four-phase windowed-sinc peak screen for offline QC. Include
// original samples and use zero padding at the edges of the programme.
export function interpolatedPeak(channels:Float32Array[]) {
  const radius=16;
  const kernels=[.25,.5,.75].map(phase=>{
    const taps=Float64Array.from({length:radius*2},(_,i)=>{
      const x=i-radius+1-phase;
      return Math.sin(Math.PI*x)/(Math.PI*x)*(.42+.5*Math.cos(Math.PI*x/radius)+.08*Math.cos(2*Math.PI*x/radius));
    });
    const sum=taps.reduce((a,b)=>a+b,0);
    return taps.map(t=>t/sum);
  });
  let peak=0;
  for(const data of channels) {
    for(let i=0;i<data.length;i++) peak=Math.max(peak,Math.abs(data[i]));
    for(let i=-1;i<data.length;i++) {
      const start=i-radius+1;
      const first=Math.max(0,-start),end=Math.min(2*radius,data.length-start);
      let a=0,b=0,c=0;
      for(let j=first;j<end;j++) {
        const v=data[start+j];
        a+=v*kernels[0][j];b+=v*kernels[1][j];c+=v*kernels[2][j];
      }
      peak=Math.max(peak,Math.abs(a),Math.abs(b),Math.abs(c));
    }
  }
  return Math.max(-120,20*Math.log10(peak));
}
